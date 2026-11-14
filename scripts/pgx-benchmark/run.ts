/**
 * PGx Benchmark — standalone entry (requires `tsx`).
 * ====================================================================
 * If you have tsx installed, run:
 *   npx tsx scripts/pgx-benchmark/run.ts
 * or point it at real data:
 *   npx tsx scripts/pgx-benchmark/run.ts ./data/samples.json ./data/truth-set.json
 *
 * If tsx is not installed, use the vitest runner instead:
 *   npx vitest run scripts/pgx-benchmark
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { runBenchmark, formatMarkdownReport } from "./harness";
import type { SampleInput, TruthSet } from "./harness";

const here = __dirname;
const dataDir = path.resolve(here, "data");

const samplesPath = process.argv[2] || path.join(dataDir, "samples.json");
const truthPath = process.argv[3] || path.join(dataDir, "truth-set.json");

const samplesFile = JSON.parse(readFileSync(samplesPath, "utf8")) as {
  samples: SampleInput[];
};
const truth = JSON.parse(readFileSync(truthPath, "utf8")) as TruthSet;

const report = runBenchmark(samplesFile.samples, truth);
const md = formatMarkdownReport(report);

console.log("\n" + md + "\n");

writeFileSync(path.join(dataDir, "report.json"), JSON.stringify(report, null, 2), "utf8");
writeFileSync(path.join(dataDir, "report.md"), md, "utf8");

console.log(`Report written to ${path.join(dataDir, "report.md")}`);
