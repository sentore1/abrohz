/**
 * PGx Benchmark Harness
 * ====================================================================
 * Runs reference samples through the ACTUAL production pharmacogenomics
 * functions (buildGenotypeCalls + getPhenotype) and compares the calls
 * against a supplied truth set, computing per-gene concordance and a
 * no-call rate.
 *
 * This harness MEASURES; it does not fabricate. Feed it real CDC GeT-RM /
 * GIAB samples + their published consensus calls and it reports whatever
 * the real concordance is   high or low.
 *
 * Honest by design:
 *  - "No-call" = the gene was in the truth set but the engine produced no
 *    call for it (no defining rsID was present in the sample).
 *  - "Discordant" = the engine made a call that differs from the truth.
 *  - A gene that was covered but all-reference silently becomes *1/*1 in
 *    the engine; if the truth says otherwise (e.g. a *5 deletion), that
 *    shows up as a DISCORDANT call, not a no-call. This is intentional:
 *    it surfaces the structural-variant / phasing limitations honestly.
 * ====================================================================
 */

import { buildGenotypeCalls } from "../../src/lib/cdss/pgx-genotype-mapper";
import { getPhenotype, type GenotypeCall, type MetabolizerType } from "../../src/lib/cdss/cpic-engine";

// ─────────────────────────────────────────────────────────────
// Input types
// ─────────────────────────────────────────────────────────────

export interface SampleInput {
  /** Stable sample id, must match a key in the truth set. */
  id: string;
  /** rsID -> genotype. genotype is a 2-char string e.g. "AA", "AG", "TT". */
  variants: Record<string, { genotype: string }>;
}

export interface TruthEntry {
  /** CPIC diplotype e.g. "*1/*4". Order-insensitive in comparison. */
  diplotype: string;
  /** Expected CPIC phenotype, if known. Optional. */
  phenotype?: string;
}

export interface TruthSet {
  description?: string;
  /** sampleId -> gene -> { diplotype, phenotype } */
  samples: Record<string, Record<string, TruthEntry>>;
}

// ─────────────────────────────────────────────────────────────
// Output types
// ─────────────────────────────────────────────────────────────

export interface ComparisonRow {
  sample: string;
  gene: string;
  truthDiplotype: string;
  calledDiplotype: string | null; // null = no-call
  truthPhenotype: string | null;
  calledPhenotype: string | null;
  status: "concordant" | "discordant" | "no-call" | "unknown-call";
  note: string;
  reducedConfidence: boolean; // engine flagged the call (e.g. CNV not assessed)
  qcFlags: string[] | null;
}

export interface GeneResult {
  gene: string;
  total: number;
  diplotypeConcordant: number;
  phenotypeConcordant: number;
  noCalls: number;
  unknownCalls: number;
  reducedConfidence: number;
  discordant: Array<{ sample: string; truth: string; called: string }>;
}

export interface BenchmarkReport {
  totalSamples: number;
  totalComparisons: number;
  overallDiplotypeConcordancePct: number;
  overallPhenotypeConcordancePct: number;
  noCallRatePct: number;
  reducedConfidenceCalls: number;
  perGene: GeneResult[];
  rows: ComparisonRow[];
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

/** Normalize a diplotype so allele order doesn't matter: "*4/*1" -> "*1/*4". */
function normalizeDiplotype(dip: string): string {
  const parts = dip.split("/").map((p) => p.trim());
  if (parts.length !== 2) return dip;
  return [parts[0], parts[1]].sort().join("/");
}

// ─────────────────────────────────────────────────────────────
// Core
// ─────────────────────────────────────────────────────────────

export function runBenchmark(
  samples: SampleInput[],
  truthSet: TruthSet,
): BenchmarkReport {
  const rows: ComparisonRow[] = [];

  for (const sample of samples) {
    // Run the sample through the ACTUAL production genotyper.
    const calls: GenotypeCall[] = buildGenotypeCalls(sample.variants);
    const callByGene = new Map<string, GenotypeCall>();
    for (const c of calls) callByGene.set(c.gene, c);

    const truthGenes = truthSet.samples[sample.id];
    if (!truthGenes) {
      rows.push({
        sample: sample.id,
        gene: "(unknown)",
        truthDiplotype: "",
        calledDiplotype: null,
        truthPhenotype: null,
        calledPhenotype: null,
        status: "no-call",
        note: `Sample ${sample.id} not found in truth set`,
        reducedConfidence: false,
        qcFlags: null,
      });
      continue;
    }

    for (const [gene, truth] of Object.entries(truthGenes)) {
      const ourCall = callByGene.get(gene);
      const truthPheno = truth.phenotype ?? null;

      if (!ourCall) {
        // Gene was expected (in truth) but the engine produced no call.
        rows.push({
          sample: sample.id,
          gene,
          truthDiplotype: truth.diplotype,
          calledDiplotype: null,
          truthPhenotype: truthPheno,
          calledPhenotype: null,
          status: "no-call",
          note: "No defining rsID present in sample   engine emitted no call",
          reducedConfidence: false,
          qcFlags: null,
        });
        continue;
      }

      const reducedConfidence = ourCall.callConfidence === "reduced";
      const callQcFlags = ourCall.qcFlags ?? null;
      const calledDip = normalizeDiplotype(ourCall.diplotype);
      const truthDip = normalizeDiplotype(truth.diplotype);
      const calledPheno = getPhenotype(ourCall) as MetabolizerType;

      let status: ComparisonRow["status"];
      let note = "";

      if (calledPheno === "unknown") {
        status = "unknown-call";
        note = "Engine could not score this allele/gene combination";
      } else if (calledDip === truthDip) {
        // Diplotype matches. Phenotype may still differ if truth pheno was
        // provided and our scoring disagrees.
        status =
          truthPheno && calledPheno !== truthPheno ? "discordant" : "concordant";
        if (status === "discordant") {
          note = `Diplotype matches but phenotype differs (truth ${truthPheno}, called ${calledPheno})`;
        }
      } else {
        status = "discordant";
        note = `Called ${calledDip}, truth ${truthDip}`;
      }

      rows.push({
        sample: sample.id,
        gene,
        truthDiplotype: truth.diplotype,
        calledDiplotype: ourCall.diplotype,
        truthPhenotype: truthPheno,
        calledPhenotype: calledPheno,
        status,
        note,
        reducedConfidence,
        qcFlags: callQcFlags,
      });
    }
  }

  return summarize(rows, samples.length);
}

function summarize(rows: ComparisonRow[], totalSamples: number): BenchmarkReport {
  const geneMap = new Map<string, GeneResult>();
  let diplotypeConcordant = 0;
  let phenotypeConcordant = 0;
  let noCalls = 0;
  let unknownCalls = 0;
  let reducedConfidenceCalls = 0;
  let phenotypeComparable = 0;

  for (const r of rows) {
    if (!geneMap.has(r.gene)) {
      geneMap.set(r.gene, {
        gene: r.gene,
        total: 0,
        diplotypeConcordant: 0,
        phenotypeConcordant: 0,
        noCalls: 0,
        unknownCalls: 0,
        reducedConfidence: 0,
        discordant: [],
      });
    }
    const g = geneMap.get(r.gene)!;
    g.total++;

    if (r.status === "no-call") {
      g.noCalls++;
      noCalls++;
    } else if (r.status === "unknown-call") {
      g.unknownCalls++;
      unknownCalls++;
    } else {
      if (r.reducedConfidence) {
        g.reducedConfidence++;
        reducedConfidenceCalls++;
      }
      if (r.status === "concordant") {
        g.diplotypeConcordant++;
        diplotypeConcordant++;
      }
      // Phenotype concordance only counts where both have a phenotype
      if (r.truthPhenotype && r.calledPhenotype) {
        phenotypeComparable++;
        if (r.truthPhenotype === r.calledPhenotype) {
          g.phenotypeConcordant++;
          phenotypeConcordant++;
        } else {
          g.discordant.push({
            sample: r.sample,
            truth: `${r.truthDiplotype} (${r.truthPhenotype})`,
            called: `${r.calledDiplotype} (${r.calledPhenotype})`,
          });
        }
      }
    }
  }

  const total = rows.length;
  return {
    totalSamples,
    totalComparisons: total,
    overallDiplotypeConcordancePct: total ? round((diplotypeConcordant / total) * 100) : 0,
    overallPhenotypeConcordancePct: phenotypeComparable
      ? round((phenotypeConcordant / phenotypeComparable) * 100)
      : 0,
    noCallRatePct: total ? round(((noCalls + unknownCalls) / total) * 100) : 0,
    reducedConfidenceCalls,
    perGene: Array.from(geneMap.values()).sort((a, b) => a.gene.localeCompare(b.gene)),
    rows,
  };
}

function round(n: number): number {
  return Math.round(n * 10) / 10;
}

// ─────────────────────────────────────────────────────────────
// Reporting
// ─────────────────────────────────────────────────────────────

export function formatMarkdownReport(report: BenchmarkReport): string {
  const lines: string[] = [];
  lines.push("# PGx Benchmark Report");
  lines.push("");
  lines.push(
    `Samples: ${report.totalSamples} · Comparisons: ${report.totalComparisons}`,
  );
  lines.push("");
  lines.push(
    `**Overall diplotype concordance: ${report.overallDiplotypeConcordancePct}%**`,
  );
  lines.push(
    `**Overall phenotype concordance: ${report.overallPhenotypeConcordancePct}%**`,
  );
  lines.push(`**No-call rate: ${report.noCallRatePct}%**`);
  lines.push(`**Reduced-confidence calls: ${report.reducedConfidenceCalls}**`);
  lines.push("");
  lines.push("## Per-gene concordance");
  lines.push("");
  lines.push("| Gene | n | Diplotype concordance | Phenotype concordance | No-calls | Reduced-conf. |");
  lines.push("|------|---|-----------------------|-----------------------|----------|---------------|");
  for (const g of report.perGene) {
    const dipPct = g.total ? round((g.diplotypeConcordant / g.total) * 100) : 0;
    const phenoPct = g.total ? round((g.phenotypeConcordant / g.total) * 100) : 0;
    lines.push(
      `| ${g.gene} | ${g.total} | ${g.diplotypeConcordant}/${g.total} (${dipPct}%) | ${g.phenotypeConcordant}/${g.total} (${phenoPct}%) | ${g.noCalls} | ${g.reducedConfidence} |`,
    );
  }
  lines.push("");
  lines.push("## Discordant / no-call detail");
  lines.push("");
  lines.push("| Sample | Gene | Truth | Called | Status | Note |");
  lines.push("|--------|------|-------|--------|--------|------|");
  for (const r of report.rows) {
    if (r.status === "concordant") continue;
    lines.push(
      `| ${r.sample} | ${r.gene} | ${r.truthDiplotype}${r.truthPhenotype ? ` (${r.truthPhenotype})` : ""} | ${r.calledDiplotype ?? " "}${r.calledPhenotype ? ` (${r.calledPhenotype})` : ""} | ${r.status} | ${r.note} |`,
    );
  }
  lines.push("");
  return lines.join("\n");
}
