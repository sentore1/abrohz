/**
 * PGx Benchmark — runnable harness (vitest entry, no extra deps required).
 * ====================================================================
 * Run:  npx vitest run scripts/pgx-benchmark
 *
 * This loads the synthetic data, runs it through the ACTUAL production PGx
 * functions via the harness, prints a markdown breakdown, and persists the
 * report. The assertions encode the KNOWN limitations we expect the
 * synthetic set to surface — they are deliberately NOT "everything is 100%".
 *
 * The shipped data is SYNTHETIC. To validate for real, drop real CDC GeT-RM
 * / GIAB samples + consensus calls into data/ and re-run; the numbers become
 * real at that point.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { runBenchmark, formatMarkdownReport } from "../harness";
import type { SampleInput, TruthSet } from "../harness";

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(here, "..", "data");

describe("PGx benchmark harness (synthetic data)", () => {
  it("runs samples through the production PGx engine and reports concordance", () => {
    const samplesFile = JSON.parse(
      readFileSync(path.join(dataDir, "samples.json"), "utf8"),
    ) as { samples: SampleInput[] };
    const truth = JSON.parse(
      readFileSync(path.join(dataDir, "truth-set.json"), "utf8"),
    ) as TruthSet;

    const report = runBenchmark(samplesFile.samples, truth);
    const md = formatMarkdownReport(report);

    // eslint-disable-next-line no-console
    console.log("\n" + md + "\n");

    // ── Sanity: all six synthetic samples were processed ──
    expect(report.totalSamples).toBe(6);

    // ── Honest expectations: the synthetic set is designed to surface gaps ──

    // CYP2D6: one clean hit (SYN-002 *1/*4) + one structural-variant miss
    // (SYN-003 *5, which the SNP-only engine cannot see → calls *1/*1).
    const cyp2d6 = report.perGene.find((g) => g.gene === "CYP2D6")!;
    expect(cyp2d6.total).toBe(2);
    expect(cyp2d6.diplotypeConcordant).toBe(1);

    // TPMT: phasing miss — unphased engine calls *3A/*3C, truth is *1/*3A.
    const tpmt = report.perGene.find((g) => g.gene === "TPMT")!;
    expect(tpmt.diplotypeConcordant).toBe(0);

    // DPYD: no defining rsID present → engine emits no call (true no-call).
    const dpyd = report.perGene.find((g) => g.gene === "DPYD")!;
    expect(dpyd.noCalls).toBe(1);

    // The two straightforward SNP samples must still concord.
    const cyp2c19 = report.perGene.find((g) => g.gene === "CYP2C19")!;
    expect(cyp2c19.diplotypeConcordant).toBe(1);

    // The engine must now flag CYP2D6 calls as reduced-confidence (CNV not
    // assessed in production) rather than asserting "Normal" silently.
    expect(report.reducedConfidenceCalls).toBe(2); // SYN-002 + SYN-003
    const syn003Cyp = report.rows.find(
      (r) => r.sample === "SYN-003" && r.gene === "CYP2D6",
    )!;
    expect(syn003Cyp.reducedConfidence).toBe(true);
    expect(syn003Cyp.qcFlags).toContain("structural_variants_not_assessed");

    // Persist the report for inspection.
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(path.join(dataDir, "report.json"), JSON.stringify(report, null, 2), "utf8");
    writeFileSync(path.join(dataDir, "report.md"), md, "utf8");
  });
});
