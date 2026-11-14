# PGx Benchmark Harness

A benchmark that runs reference samples through the **actual production
pharmacogenomics functions** (`buildGenotypeCalls` + `getPhenotype`) and
compares the calls against a supplied truth set, reporting **per-gene
concordance** and a **no-call rate**.

> This harness MEASURES. It does not fabricate. The shipped data is
> **synthetic**. Any concordance figure it prints against the synthetic data
> is a demonstration of the harness and of known engine limitations — **not**
> a validation result. Replace the data with real CDC GeT-RM / GIAB samples
> and their published consensus calls before drawing any accuracy conclusion.

## Run it

**Vitest (no extra dependencies — recommended):**

```bash
npx vitest run scripts/pgx-benchmark
```

This loads `data/samples.json` + `data/truth-set.json`, runs them through the
production engine, prints a markdown breakdown, and writes `data/report.md`
and `data/report.json`.

**Standalone (requires `tsx`):**

```bash
npx tsx scripts/pgx-benchmark/run.ts
# or with your own data:
npx tsx scripts/pgx-benchmark/run.ts ./my-samples.json ./my-truth.json
```

## Data format

### `samples.json`

```jsonc
{
  "samples": [
    {
      "id": "SAMPLE-001",                       // must match a truth-set key
      "variants": {
        "rs4244285": { "genotype": "AA" }        // rsID -> { genotype }
        // genotype is a 2-char string: "AA", "AG", "TT", ...
      }
    }
  ]
}
```

### `truth-set.json`

```jsonc
{
  "samples": {
    "SAMPLE-001": {
      "CYP2C19": { "diplotype": "*2/*2", "phenotype": "poor" }
      // phenotype is optional; when present, phenotype concordance is scored
    }
  }
}
```

- `diplotype` is compared **order-insensitively** (`*4/*1` == `*1/*4`).
- A gene listed in the truth set but **absent** from the engine's output is
  scored as a **no-call** (no defining rsID was present in the sample).
- A gene that was covered but all-reference is called `*1/*1` by the engine;
  if the truth disagrees (e.g. a `*5` deletion), that shows as a **discordant**
  call — this is intentional, to surface structural-variant limitations.

## What the report contains

- Overall diplotype concordance (%), overall phenotype concordance (%), and
  no-call rate (%).
- A per-gene table: n, diplotype concordance, phenotype concordance, no-calls.
- A discordant / no-call detail table with the exact truth vs. called values.

## What this harness does and does NOT prove

**Does:** turn a belief about accuracy into a measured number — once fed real
reference data. It exercises the real code path, so the concordance it reports
is whatever the engine actually produces on those samples.

**Does not (yet):**
- It uses only the **standard gene set** (`buildGenotypeCalls`: CYP2D6,
  CYP2C19, CYP2C9, CYP3A5, DPYD, TPMT, SLCO1B1, UGT1A1, CYP1A2, VKORC1). The
  extended set (`buildExtendedGenotypeCalls`: HLA, G6PD, NUDT15, …) is out of
  scope for this version.
- It reflects the **current** engine's limitations. The engine does no
  phasing and does not detect CYP2D6 structural variants (`*5` deletion,
  duplications/CNV) in production, so concordance on CYP2D6 against a real
  truth set will likely be materially below 100% until a validated caller
  (PharmCAT / Aldy / Cyrius) is adopted. That is the honest, expected outcome.
- It does not itself fetch or format GeT-RM / GIAB data. You must obtain
  those reference samples and consensus calls (they require registration) and
  convert them into the JSON format above.

## Suggested next steps toward a defensible accuracy claim

1. **Adopt a validated caller** (PharmCAT is the CPIC-endorsed reference
   implementation; Aldy/Cyrius for CYP2D6 specifically) to handle phasing and
   structural variants.
2. **Wire CYP2D6 CNV** into the live path — a `cnv-parser.ts` with
   `isPharmacogenomicCnv()` already exists but feeds only the oncology therapy
   matcher, not the PGx genotyper.
3. **Obtain real CDC GeT-RM PGx consensus calls** + GIAB samples, convert to
   this JSON format, and run the harness. The numbers then become real.
4. **Add explicit no-call / QC** to the production engine so missing data is
   flagged "Inconclusive" instead of silently defaulting to `*1`.
5. **Record CPIC / PharmGKB release versions** per analysis so data freshness
   is auditable.
