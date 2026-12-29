/**
 * POST /api/pharmcat
 * ==========================================================================
 * Accepts a VCF file (as plain text body or multipart form field),
 * runs it through the PharmCAT jar, and returns GenotypeCall[] JSON
 * that the Next.js analyze-dna route can feed directly into cpic-engine.
 *
 * Request formats accepted:
 *   Content-Type: text/plain            raw VCF text in body
 *   Content-Type: application/json      { vcf: "<vcf text>" }
 *
 * Response (success):
 *   { success: true, genotypeCalls: GenotypeCall[], elapsed: number,
 *     pharmcatVersion: string | null, genesFound: string[] }
 *
 * Response (PharmCAT unavailable   jar not installed):
 *   HTTP 503  { success: false, error: "...", fallback: true }
 *   The Next.js route checks for fallback:true and uses buildGenotypeCalls.
 *
 * Response (PharmCAT error):
 *   HTTP 500  { success: false, error: "..." }
 * ==========================================================================
 */

import { Router, Request, Response } from 'express';
import { runPharmCat, isAvailable }  from '../pharmcat/runner';
import { parsePharmCatReport }        from '../pharmcat/result-parser';

const router = Router();

// ─────────────────────────────────────────────────────────────
// GET /api/pharmcat/status
// Quick health check   tells the Next.js side whether PharmCAT
// is installed before it bothers sending a VCF.
// ─────────────────────────────────────────────────────────────

router.get('/status', async (_req: Request, res: Response): Promise<void> => {
  const available = await isAvailable();
  res.json({
    available,
    jarPath: process.env.PHARMCAT_JAR_PATH || '/opt/pharmcat/pharmcat.jar',
    java:    process.env.PHARMCAT_JAVA_PATH || 'java',
  });
});

// ─────────────────────────────────────────────────────────────
// POST /api/pharmcat
// ─────────────────────────────────────────────────────────────

router.post('/', async (req: Request, res: Response): Promise<void> => {
  // ── 1. Check availability first (fast path) ───────────────
  if (!(await isAvailable())) {
    res.status(503).json({
      success:  false,
      fallback: true,   // signal to Next.js: use SNP-counting fallback
      error:    'PharmCAT jar not installed on this server. ' +
                'Run: npm run pharmcat:setup  or see src/pharmcat/setup.md',
    });
    return;
  }

  // ── 2. Extract VCF content from request ───────────────────
  let vcfContent: string | null = null;

  const ct = (req.headers['content-type'] || '').toLowerCase();

  if (ct.includes('text/plain')) {
    vcfContent = typeof req.body === 'string' ? req.body : null;
  } else if (ct.includes('application/json')) {
    vcfContent = req.body?.vcf || null;
  }

  if (!vcfContent || !vcfContent.trim()) {
    res.status(400).json({
      success: false,
      error:   'No VCF content provided. Send raw VCF as text/plain body ' +
               'or as JSON { "vcf": "..." }',
    });
    return;
  }

  // Basic sanity check   must look like a VCF
  if (!vcfContent.includes('##fileformat=VCF') &&
      !vcfContent.includes('#CHROM')) {
    res.status(400).json({
      success: false,
      error:   'Content does not appear to be a valid VCF file ' +
               '(missing ##fileformat=VCF or #CHROM header).',
    });
    return;
  }

  // ── 3. Run PharmCAT ───────────────────────────────────────
  console.log(`[PharmCAT route] Running PharmCAT on ${vcfContent.length} byte VCF...`);
  const result = await runPharmCat(vcfContent);

  if (!result.success) {
    const status = result.error?.includes('timed out') ? 504 : 500;
    res.status(status).json({ success: false, error: result.error });
    return;
  }

  // ── 4. Parse report into GenotypeCall[] ───────────────────
  const genotypeCalls = parsePharmCatReport(result.report.rawReport);

  if (genotypeCalls.length === 0) {
    // PharmCAT ran but produced no callable genes   not an error,
    // just nothing actionable in this VCF.
    res.json({
      success:         true,
      genotypeCalls:   [],
      elapsed:         result.elapsed,
      pharmcatVersion: result.report.pharmcatVersion,
      genesFound:      [],
      warning:         'PharmCAT ran successfully but found no callable PGx genes.',
    });
    return;
  }

  const genesFound = genotypeCalls.map(c => c.gene);
  console.log(`[PharmCAT route] Done. ${genesFound.length} genes called in ${result.elapsed}ms`);

  res.json({
    success:         true,
    genotypeCalls,
    elapsed:         result.elapsed,
    pharmcatVersion: result.report.pharmcatVersion,
    genesFound,
  });
});

export default router;
