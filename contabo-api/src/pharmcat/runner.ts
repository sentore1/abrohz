/**
 * PharmCAT Runner
 * ==========================================================================
 * Spawns the PharmCAT jar as a child process, feeds it a VCF file, and
 * returns the parsed JSON report.
 *
 * PharmCAT pipeline (Phase 1   VCF only, no BAM/Cyrius):
 *   1. Write the VCF content to a temp file
 *   2. Run the PharmCAT preprocessor (normalises multi-allelic sites, etc.)
 *   3. Run the PharmCAT named-allele matcher
 *   4. Read the JSON report from the output directory
 *   5. Clean up temp files
 *   6. Return the raw report object
 *
 * Environment variables (set in .env or server environment):
 *   PHARMCAT_JAR_PATH     absolute path to pharmcat.jar
 *                         default: /opt/pharmcat/pharmcat.jar
 *   PHARMCAT_JAVA_PATH    path to java binary
 *                         default: java  (assumes java 17 on PATH)
 *   PHARMCAT_JAVA_OPTS    extra JVM flags, e.g. -Xmx4g
 *                         default: -Xmx2g
 *   PHARMCAT_TIMEOUT_MS   max ms to wait for PharmCAT to finish
 *                         default: 120000 (2 minutes)
 *
 * If PharmCAT is not installed (jar missing), isAvailable() returns false
 * and the caller falls back to the SNP-counting engine automatically.
 * ==========================================================================
 */

import { spawn }         from 'child_process';
import { promises as fs } from 'fs';
import path               from 'path';
import os                 from 'os';
import { randomUUID }     from 'crypto';

// ─────────────────────────────────────────────────────────────
// Config (from env, with safe defaults)
// ─────────────────────────────────────────────────────────────

const PHARMCAT_JAR   = process.env.PHARMCAT_JAR_PATH  || '/opt/pharmcat/pharmcat.jar';
const JAVA_BIN       = process.env.PHARMCAT_JAVA_PATH || 'java';
const JAVA_OPTS      = (process.env.PHARMCAT_JAVA_OPTS || '-Xmx2g').split(' ').filter(Boolean);
const TIMEOUT_MS     = parseInt(process.env.PHARMCAT_TIMEOUT_MS || '120000');

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface PharmCatDiplotype {
  gene:      string;
  diplotype: string;    // e.g. "*1/*4"
  allele1:   string;    // e.g. "*1"
  allele2:   string;    // e.g. "*4"
  phenotype: string;    // e.g. "Poor Metabolizer"
  activityScore: string | null;
  reportable: boolean;
}

export interface PharmCatReport {
  sampleId:    string;
  diplotypes:  PharmCatDiplotype[];
  rawReport:   any;     // full PharmCAT JSON for reference
  pharmcatVersion: string | null;
}

export interface PharmCatSuccess {
  success: true;
  report:  PharmCatReport;
  elapsed: number;
}

export interface PharmCatFailure {
  success: false;
  error:   string;
  stderr?: string;
}

export type PharmCatResult = PharmCatSuccess | PharmCatFailure;

// ─────────────────────────────────────────────────────────────
// Availability check
// ─────────────────────────────────────────────────────────────

/** Returns true if the PharmCAT jar exists on disk. */
export async function isAvailable(): Promise<boolean> {
  try {
    await fs.access(PHARMCAT_JAR);
    return true;
  } catch {
    return false;
  }
}

// ─────────────────────────────────────────────────────────────
// Child process helper
// ─────────────────────────────────────────────────────────────

function runProcess(
  bin:     string,
  args:    string[],
  timeoutMs: number,
): Promise<{ stdout: string; stderr: string; code: number }> {
  return new Promise((resolve, reject) => {
    const proc = spawn(bin, args, { stdio: ['ignore', 'pipe', 'pipe'] });

    let stdout = '';
    let stderr = '';

    proc.stdout.on('data', (d: Buffer) => { stdout += d.toString(); });
    proc.stderr.on('data', (d: Buffer) => { stderr += d.toString(); });

    const timer = setTimeout(() => {
      proc.kill('SIGTERM');
      reject(new Error(`PharmCAT process timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    proc.on('close', (code) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, code: code ?? 1 });
    });

    proc.on('error', (err) => {
      clearTimeout(timer);
      reject(err);
    });
  });
}

// ─────────────────────────────────────────────────────────────
// Main runner
// ─────────────────────────────────────────────────────────────

/**
 * Run PharmCAT on the given VCF content.
 * Writes a temp file, runs the jar, reads the output, cleans up.
 */
export async function runPharmCat(vcfContent: string): Promise<PharmCatResult> {
  const start = Date.now();

  // ── 1. Check availability ──────────────────────────────────
  if (!(await isAvailable())) {
    return {
      success: false,
      error:   `PharmCAT jar not found at ${PHARMCAT_JAR}. Run: npm run pharmcat:setup`,
    };
  }

  // ── 2. Write VCF to temp directory ────────────────────────
  const runId  = randomUUID();
  const tmpDir = path.join(os.tmpdir(), `pharmcat-${runId}`);
  const vcfPath    = path.join(tmpDir, 'input.vcf');
  const outputDir  = path.join(tmpDir, 'output');

  try {
    await fs.mkdir(tmpDir, { recursive: true });
    await fs.mkdir(outputDir, { recursive: true });
    await fs.writeFile(vcfPath, vcfContent, 'utf8');

    // ── 3. Run PharmCAT ──────────────────────────────────────
    // PharmCAT CLI flags:
    //   -vcf  <input.vcf>   VCF file to analyse
    //   -o    <outputDir>   output directory
    //   -bf               write report to JSON (batch / file output mode)
    //   -reporterJson     produce JSON report (not just HTML)
    const pharmcatArgs = [
      ...JAVA_OPTS,
      '-jar', PHARMCAT_JAR,
      '-vcf',  vcfPath,
      '-o',    outputDir,
      '-reporterJson',
    ];

    console.log(`[PharmCAT] Running: ${JAVA_BIN} ${pharmcatArgs.join(' ')}`);

    const { stdout, stderr, code } = await runProcess(
      JAVA_BIN,
      pharmcatArgs,
      TIMEOUT_MS,
    );

    if (code !== 0) {
      console.error('[PharmCAT] stderr:', stderr.substring(0, 2000));
      return {
        success: false,
        error:   `PharmCAT exited with code ${code}`,
        stderr:  stderr.substring(0, 2000),
      };
    }

    // ── 4. Find and read the JSON report ──────────────────────
    // PharmCAT writes: <outputDir>/<sampleId>.report.json
    // With a single input file and no sample ID specified, it uses
    // the VCF filename stem ("input") as the sample ID.
    const files = await fs.readdir(outputDir);
    const reportFile = files.find(f => f.endsWith('.report.json'));

    if (!reportFile) {
      // Fallback: look for any .json file
      const jsonFile = files.find(f => f.endsWith('.json'));
      if (!jsonFile) {
        return {
          success: false,
          error:   `PharmCAT produced no JSON report. stdout: ${stdout.substring(0, 500)}`,
          stderr:  stderr.substring(0, 500),
        };
      }
    }

    const reportPath = path.join(outputDir, reportFile ?? files.find(f => f.endsWith('.json'))!);
    const rawJson    = await fs.readFile(reportPath, 'utf8');
    const rawReport  = JSON.parse(rawJson);

    // Extract PharmCAT version from metadata if present
    const pharmcatVersion: string | null =
      rawReport?.metadata?.pharmcatVersion ||
      rawReport?.pharmcatVersion           ||
      null;

    const elapsed = Date.now() - start;
    console.log(`[PharmCAT] Completed in ${elapsed}ms. Report: ${reportFile}`);

    return {
      success: true,
      report: {
        sampleId:        rawReport?.metadata?.sampleId || 'unknown',
        diplotypes:      [],   // populated by result-parser
        rawReport,
        pharmcatVersion,
      },
      elapsed,
    };

  } catch (err: any) {
    return {
      success: false,
      error:   err.message || 'Unknown PharmCAT error',
    };
  } finally {
    // ── 5. Cleanup temp files ────────────────────────────────
    try {
      await fs.rm(tmpDir, { recursive: true, force: true });
    } catch {
      // non-fatal
    }
  }
}
