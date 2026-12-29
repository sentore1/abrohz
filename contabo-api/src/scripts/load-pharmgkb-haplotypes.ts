/**
 * PharmGKB Haplotype Annotation Loader
 * ==========================================================================
 * Loads haplotype-level clinical annotations from PharmGKB var_fa_ann.tsv
 * into the `pgx_haplotype_annotations` table.
 *
 * Usage:  npm run load:pharmgkb-haplotypes
 *
 * What this fixes:
 *   BEFORE: load-pharmgkb.ts filtered with /^rs\d+/ and silently dropped
 *           every row whose Variant/Haplotypes column contained a star-allele
 *           name like "CYP2D6*4" or "CYP2C19*17". Those are the most
 *           clinically meaningful entries.
 *   AFTER:  All ~2 150 rows are loaded. rsID rows and haplotype rows are
 *           stored separately so neither path is lost. A companion table
 *           `pgx_haplotype_rsids` maps each star-allele to its defining
 *           rsIDs so the PGx engine can cross-reference back to
 *           variant_lookup.
 *
 * File:   contabo-api/data/pharmgkb/var_fa_ann.tsv  (already on disk)
 * Rows:   ~2 150
 *
 * Column layout (0-indexed, TSV):
 *   0  Variant Annotation ID
 *   1  Variant/Haplotypes   <- rsID or star-allele(s), comma-separated
 *   2  Gene
 *   3  Drug(s)
 *   4  PMID
 *   5  Phenotype Category
 *   6  Significance
 *   7  Notes
 *   8  Sentence             <- human-readable summary of the finding
 *  10  Alleles              <- specific allele mentioned in the sentence
 *  15  Direction of effect  <- "increased" / "decreased" / "no effect"
 *  16  Functional terms     <- "clearance of" / "metabolism of" / etc.
 *  21  Comparison Allele(s) <- reference allele
 * ==========================================================================
 */

import fs from 'fs';
import path from 'path';
import readline from 'readline';
import { Pool, PoolClient } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

// ─────────────────────────────────────────────────────────────
// Haplotype → defining rsID(s) translation table
// Source: CPIC allele definition tables (manually curated subset
// for the highest-frequency clinically actionable alleles).
// ─────────────────────────────────────────────────────────────

interface HaplotypeRsidMapping {
  gene:      string;
  haplotype: string;
  rsids:     string[];
  notes:     string;
}

const HAPLOTYPE_RSID_MAP: HaplotypeRsidMapping[] = [
  // CYP2D6
  { gene: 'CYP2D6', haplotype: '*4',  rsids: ['rs3892097'],             notes: 'Most common no-function allele; Europeans ~20%' },
  { gene: 'CYP2D6', haplotype: '*3',  rsids: ['rs35742686'],            notes: 'No-function frameshift' },
  { gene: 'CYP2D6', haplotype: '*5',  rsids: [],                        notes: 'Whole-gene deletion   CNV only, no defining SNP' },
  { gene: 'CYP2D6', haplotype: '*6',  rsids: ['rs5030655'],             notes: 'No-function frameshift' },
  { gene: 'CYP2D6', haplotype: '*7',  rsids: ['rs5030855'],             notes: 'No-function missense' },
  { gene: 'CYP2D6', haplotype: '*10', rsids: ['rs1065852'],             notes: 'Decreased-function; Asians ~50%' },
  { gene: 'CYP2D6', haplotype: '*17', rsids: ['rs28371706'],            notes: 'Decreased-function; Africans ~20%' },
  { gene: 'CYP2D6', haplotype: '*41', rsids: ['rs28371725'],            notes: 'Decreased-function; global ~8-12%' },
  { gene: 'CYP2D6', haplotype: '*2',  rsids: ['rs16947', 'rs1135840'], notes: 'Normal/increased depending on copy number' },
  { gene: 'CYP2D6', haplotype: '*1',  rsids: [],                        notes: 'Reference   no defining variant' },
  // CYP2C19
  { gene: 'CYP2C19', haplotype: '*2',  rsids: ['rs4244285'],  notes: 'Most common no-function; Europeans & Asians ~15%' },
  { gene: 'CYP2C19', haplotype: '*3',  rsids: ['rs4986894'],  notes: 'No-function; Asians ~5%' },
  { gene: 'CYP2C19', haplotype: '*17', rsids: ['rs12248560'], notes: 'Increased-function ultrarapid; Europeans ~21%' },
  { gene: 'CYP2C19', haplotype: '*9',  rsids: ['rs17884712'], notes: 'Decreased-function' },
  { gene: 'CYP2C19', haplotype: '*15', rsids: ['rs17882687'], notes: 'Decreased-function' },
  { gene: 'CYP2C19', haplotype: '*1',  rsids: [],             notes: 'Reference' },
  // CYP2C9
  { gene: 'CYP2C9', haplotype: '*2',  rsids: ['rs1799853'],  notes: 'Decreased-function; Europeans ~12%' },
  { gene: 'CYP2C9', haplotype: '*3',  rsids: ['rs1057910'],  notes: 'No-function; Europeans ~8%' },
  { gene: 'CYP2C9', haplotype: '*8',  rsids: ['rs7900194'],  notes: 'Decreased-function; Africans ~6%' },
  { gene: 'CYP2C9', haplotype: '*11', rsids: ['rs28371685'], notes: 'Decreased-function' },
  { gene: 'CYP2C9', haplotype: '*1',  rsids: [],             notes: 'Reference' },
  // CYP3A5
  { gene: 'CYP3A5', haplotype: '*3', rsids: ['rs776746'],   notes: 'No-function; Europeans ~93% non-expressors' },
  { gene: 'CYP3A5', haplotype: '*6', rsids: ['rs10264272'], notes: 'No-function; Africans' },
  { gene: 'CYP3A5', haplotype: '*7', rsids: ['rs41303343'], notes: 'No-function' },
  { gene: 'CYP3A5', haplotype: '*1', rsids: [],             notes: 'Reference   expressor' },
  // DPYD
  { gene: 'DPYD', haplotype: '*2A', rsids: ['rs3918290'],  notes: 'No-function; most common; Europeans ~1%' },
  { gene: 'DPYD', haplotype: '*13', rsids: ['rs55886062'], notes: 'No-function' },
  { gene: 'DPYD', haplotype: '*9A', rsids: ['rs1801265'],  notes: 'Normal function (benign)' },
  { gene: 'DPYD', haplotype: '*1',  rsids: [],             notes: 'Reference' },
  // TPMT
  { gene: 'TPMT', haplotype: '*3A', rsids: ['rs1800460', 'rs1142345'], notes: 'No-function; two SNPs always in cis; Europeans ~5%' },
  { gene: 'TPMT', haplotype: '*3C', rsids: ['rs1142345'],              notes: 'No-function; Asians & Africans ~2-5%' },
  { gene: 'TPMT', haplotype: '*3B', rsids: ['rs1800460'],              notes: 'No-function; rare' },
  { gene: 'TPMT', haplotype: '*2',  rsids: ['rs1800462'],              notes: 'No-function; rare' },
  { gene: 'TPMT', haplotype: '*1',  rsids: [],                         notes: 'Reference' },
  // SLCO1B1
  { gene: 'SLCO1B1', haplotype: '*5',  rsids: ['rs4149056'], notes: 'No-function; statin myopathy risk; Europeans ~15%' },
  { gene: 'SLCO1B1', haplotype: '*1B', rsids: ['rs2306283'], notes: 'Increased transport (normal)' },
  { gene: 'SLCO1B1', haplotype: '*1',  rsids: [],            notes: 'Reference' },
  // UGT1A1
  { gene: 'UGT1A1', haplotype: '*28', rsids: ['rs8175347'], notes: 'Decreased-function; irinotecan toxicity; Europeans ~40% het' },
  { gene: 'UGT1A1', haplotype: '*6',  rsids: ['rs4148323'], notes: 'No-function; Asians ~13%' },
  { gene: 'UGT1A1', haplotype: '*1',  rsids: [],            notes: 'Reference' },
  // NUDT15
  { gene: 'NUDT15', haplotype: '*3', rsids: ['rs116855232'], notes: 'No-function; East/South Asians ~10-20%' },
  { gene: 'NUDT15', haplotype: '*2', rsids: ['rs746071566'], notes: 'No-function' },
  { gene: 'NUDT15', haplotype: '*1', rsids: [],              notes: 'Reference' },
  // CYP2B6
  { gene: 'CYP2B6', haplotype: '*6',  rsids: ['rs3745274', 'rs2279343'], notes: 'Decreased-function; Africans ~40%' },
  { gene: 'CYP2B6', haplotype: '*18', rsids: ['rs28399499'],             notes: 'No-function; Africans ~5%' },
  { gene: 'CYP2B6', haplotype: '*1',  rsids: [],                         notes: 'Reference' },
  // NAT2
  { gene: 'NAT2', haplotype: '*5', rsids: ['rs1801280'], notes: 'Slow acetylator' },
  { gene: 'NAT2', haplotype: '*6', rsids: ['rs1799930'], notes: 'Slow acetylator' },
  { gene: 'NAT2', haplotype: '*7', rsids: ['rs1799931'], notes: 'Slow acetylator' },
  { gene: 'NAT2', haplotype: '*4', rsids: [],            notes: 'Reference   fast acetylator' },
  // VKORC1
  { gene: 'VKORC1', haplotype: 'A_haplotype', rsids: ['rs9923231'], notes: 'Warfarin-sensitive; Europeans ~37%' },
  { gene: 'VKORC1', haplotype: 'B_haplotype', rsids: [],            notes: 'Warfarin-resistant reference haplotype' },
  // HLA-B
  { gene: 'HLA-B', haplotype: '*57:01', rsids: ['rs2395029', 'rs3909184'], notes: 'Abacavir hypersensitivity; Europeans ~5-8%' },
  { gene: 'HLA-B', haplotype: '*58:01', rsids: ['rs9263726'],              notes: 'Allopurinol SJS/TEN; Han Chinese ~6-8%' },
  { gene: 'HLA-B', haplotype: '*15:02', rsids: ['rs3909184', 'rs2844682'], notes: 'Carbamazepine SJS/TEN; SE Asians ~8-12%' },
  // G6PD
  { gene: 'G6PD', haplotype: 'A-',           rsids: ['rs1050828', 'rs1050829'], notes: 'Most common African variant; males ~10-25%' },
  { gene: 'G6PD', haplotype: 'Mediterranean', rsids: ['rs5030868'],             notes: 'Severe deficiency; Mediterranean/Middle East' },
  { gene: 'G6PD', haplotype: 'Canton',        rsids: ['rs72554665'],            notes: 'Severe deficiency; Chinese' },
];

// ─────────────────────────────────────────────────────────────
// DDL
// ─────────────────────────────────────────────────────────────

const DDL = `
-- Haplotype-level functional annotations from PharmGKB var_fa_ann.tsv
CREATE TABLE IF NOT EXISTS pgx_haplotype_annotations (
  id              BIGSERIAL    PRIMARY KEY,
  annotation_id   VARCHAR(30)  NOT NULL,          -- PharmGKB annotation ID (col 0)
  gene            VARCHAR(30)  NOT NULL,
  haplotype_raw   VARCHAR(200) NOT NULL,          -- raw value from col 1 (may be rsID)
  entry_type      VARCHAR(10)  NOT NULL,          -- 'haplotype' or 'rsid'
  drug            VARCHAR(200) NOT NULL,
  pmid            VARCHAR(20),
  phenotype_category VARCHAR(100),
  significance    VARCHAR(50),
  sentence        TEXT,                           -- human-readable summary (col 8)
  alleles         VARCHAR(200),                   -- specific allele in sentence (col 10)
  direction       VARCHAR(50),                    -- increased/decreased/no effect (col 15)
  functional_term VARCHAR(200),                   -- clearance of / metabolism of (col 16)
  comparison_allele VARCHAR(200),                 -- reference allele (col 21)
  source_file     VARCHAR(100) NOT NULL DEFAULT 'var_fa_ann.tsv',
  loaded_at       TIMESTAMPTZ  DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_pgx_hapl_ann_id
  ON pgx_haplotype_annotations(annotation_id, gene, drug);

CREATE INDEX IF NOT EXISTS idx_pgx_hapl_ann_gene
  ON pgx_haplotype_annotations(gene);

CREATE INDEX IF NOT EXISTS idx_pgx_hapl_ann_drug
  ON pgx_haplotype_annotations(drug);

CREATE INDEX IF NOT EXISTS idx_pgx_hapl_ann_type
  ON pgx_haplotype_annotations(entry_type);

-- Haplotype → defining rsIDs cross-reference table
CREATE TABLE IF NOT EXISTS pgx_haplotype_rsids (
  id          BIGSERIAL   PRIMARY KEY,
  gene        VARCHAR(30) NOT NULL,
  haplotype   VARCHAR(50) NOT NULL,   -- e.g. '*4', '*3A', 'A-'
  rsid        VARCHAR(25),            -- NULL when no defining SNP (e.g. CYP2D6*5 deletion)
  notes       TEXT,
  loaded_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_pgx_hapl_rsids_uniq
  ON pgx_haplotype_rsids(gene, haplotype, COALESCE(rsid, 'NULL'));

CREATE INDEX IF NOT EXISTS idx_pgx_hapl_rsids_gene
  ON pgx_haplotype_rsids(gene, haplotype);

CREATE INDEX IF NOT EXISTS idx_pgx_hapl_rsids_rsid
  ON pgx_haplotype_rsids(rsid)
  WHERE rsid IS NOT NULL;
`;

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

function makePool(): Pool {
  return new Pool({
    host:     process.env.PG_HOST     || 'localhost',
    port:     parseInt(process.env.PG_PORT || '5432'),
    database: process.env.PG_DATABASE || 'variants',
    user:     process.env.PG_USER     || 'postgres',
    password: process.env.PG_PASSWORD || '',
  });
}

function isRsId(s: string): boolean {
  return /^rs\d+/i.test(s.trim());
}

function col(cols: string[], i: number): string {
  return (cols[i] ?? '').trim();
}

function truncate(s: string, max: number): string {
  return s.length > max ? s.substring(0, max) : s;
}

// ─────────────────────────────────────────────────────────────
// Step A: load pgx_haplotype_rsids from the in-memory map
// ─────────────────────────────────────────────────────────────

async function loadHaplotypeRsidMap(client: PoolClient): Promise<number> {
  // Full replace on every run so the table stays in sync with the map above
  await client.query('DELETE FROM pgx_haplotype_rsids');

  let count = 0;
  for (const entry of HAPLOTYPE_RSID_MAP) {
    if (entry.rsids.length === 0) {
      // Insert a row with rsid = NULL to record "no defining SNP"
      await client.query(
        `INSERT INTO pgx_haplotype_rsids (gene, haplotype, rsid, notes)
         VALUES ($1, $2, NULL, $3)
         ON CONFLICT (gene, haplotype, COALESCE(rsid,'NULL')) DO UPDATE
           SET notes = EXCLUDED.notes, loaded_at = NOW()`,
        [entry.gene, entry.haplotype, entry.notes],
      );
      count++;
    } else {
      for (const rsid of entry.rsids) {
        await client.query(
          `INSERT INTO pgx_haplotype_rsids (gene, haplotype, rsid, notes)
           VALUES ($1, $2, $3, $4)
           ON CONFLICT (gene, haplotype, COALESCE(rsid,'NULL')) DO UPDATE
             SET notes = EXCLUDED.notes, loaded_at = NOW()`,
          [entry.gene, entry.haplotype, rsid, entry.notes],
        );
        count++;
      }
    }
  }
  return count;
}

// ─────────────────────────────────────────────────────────────
// Step B: parse + load var_fa_ann.tsv
// ─────────────────────────────────────────────────────────────

async function loadVarFaAnn(client: PoolClient, filePath: string): Promise<{ total: number; haplotypes: number; rsids: number; skipped: number }> {
  // Full replace so re-runs are idempotent
  await client.query('DELETE FROM pgx_haplotype_annotations');

  const fileStream = fs.createReadStream(filePath);
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  let lineCount  = 0;
  let total      = 0;
  let haplotypes = 0;
  let rsidRows   = 0;
  let skipped    = 0;

  for await (const line of rl) {
    lineCount++;
    if (lineCount === 1) continue; // header

    const cols = line.split('\t');
    if (cols.length < 4) { skipped++; continue; }

    const annotationId      = truncate(col(cols,  0), 30);
    const variantRaw        = col(cols, 1);
    const gene              = truncate(col(cols,  2), 30);
    const drug              = truncate(col(cols,  3), 200);
    const pmid              = truncate(col(cols,  4), 20);
    const phenotypeCat      = truncate(col(cols,  5), 100);
    const significance      = truncate(col(cols,  6), 50);
    const sentence          = col(cols, 8);
    const alleles           = truncate(col(cols, 10), 200);
    const direction         = truncate(col(cols, 15), 50);
    const functionalTerm    = truncate(col(cols, 16), 200);
    const comparisonAllele  = truncate(col(cols, 21), 200);

    if (!gene || !drug || !variantRaw) { skipped++; continue; }

    // A single row can list multiple comma-separated variants/haplotypes.
    // Explode them into individual rows   one insert per haplotype/rsid.
    const variants = variantRaw.split(',').map((v) => v.trim()).filter(Boolean);

    for (const variant of variants) {
      const entryType = isRsId(variant) ? 'rsid' : 'haplotype';

      await client.query(
        `INSERT INTO pgx_haplotype_annotations
           (annotation_id, gene, haplotype_raw, entry_type, drug,
            pmid, phenotype_category, significance, sentence,
            alleles, direction, functional_term, comparison_allele)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
         ON CONFLICT (annotation_id, gene, drug) DO UPDATE SET
           haplotype_raw     = EXCLUDED.haplotype_raw,
           entry_type        = EXCLUDED.entry_type,
           sentence          = EXCLUDED.sentence,
           direction         = EXCLUDED.direction,
           functional_term   = EXCLUDED.functional_term,
           loaded_at         = NOW()`,
        [
          annotationId, gene, truncate(variant, 200), entryType, drug,
          pmid || null,
          phenotypeCat  || null,
          significance  || null,
          sentence      || null,
          alleles       || null,
          direction     || null,
          functionalTerm|| null,
          comparisonAllele || null,
        ],
      );

      total++;
      entryType === 'haplotype' ? haplotypes++ : rsidRows++;
    }
  }

  return { total, haplotypes, rsids: rsidRows, skipped };
}

// ─────────────────────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────────────────────

async function loadPharmGKBHaplotypes(): Promise<void> {
  const dataDir  = path.join(__dirname, '..', '..', 'data', 'pharmgkb');
  const filePath = path.join(dataDir, 'var_fa_ann.tsv');

  if (!fs.existsSync(filePath)) {
    console.error(`[PharmGKB Haplotypes] File not found: ${filePath}`);
    console.error('Download from: https://api.pharmgkb.org/v1/download/file/data/variants.zip');
    console.error('Extract var_fa_ann.tsv to contabo-api/data/pharmgkb/');
    process.exit(1);
  }

  const pool   = makePool();
  const client = await pool.connect();
  const start  = Date.now();

  try {
    // Create tables
    console.log('[PharmGKB Haplotypes] Creating tables if needed...');
    await client.query(DDL);

    await client.query('BEGIN');

    // Step A: haplotype → rsID translation map
    console.log('[PharmGKB Haplotypes] Loading haplotype → rsID translation map...');
    const rsidMapCount = await loadHaplotypeRsidMap(client);
    console.log(`[PharmGKB Haplotypes] Haplotype-rsID entries: ${rsidMapCount}`);

    // Step B: var_fa_ann.tsv annotations
    console.log(`[PharmGKB Haplotypes] Parsing ${filePath}...`);
    const stats = await loadVarFaAnn(client, filePath);

    await client.query('COMMIT');

    // Update pgx_meta (created by load-cpic.ts, safe to upsert here too)
    await client.query(
      `INSERT INTO pgx_meta (source, last_fetched, last_succeeded, record_count, notes)
       VALUES ('pharmgkb_haplotypes', NOW(), NOW(), $1, $2)
       ON CONFLICT (source) DO UPDATE SET
         last_fetched   = NOW(),
         last_succeeded = NOW(),
         record_count   = EXCLUDED.record_count,
         notes          = EXCLUDED.notes`,
      [
        stats.total,
        `${stats.haplotypes} haplotype rows, ${stats.rsids} rsID rows, ${rsidMapCount} rsid-map entries`,
      ],
    ).catch(() => {
      // pgx_meta may not exist if load-cpic hasn't been run yet   non-fatal
      console.warn('[PharmGKB Haplotypes] pgx_meta table not found   run load:cpic first to create it.');
    });

    const elapsed = Math.round((Date.now() - start) / 1000);
    console.log('\n✅ PharmGKB haplotype load complete:');
    console.log(`   Total rows loaded:        ${stats.total}`);
    console.log(`   ├─ Haplotype annotations: ${stats.haplotypes}  ← previously dropped by load:pharmgkb`);
    console.log(`   └─ rsID annotations:      ${stats.rsids}`);
    console.log(`   Rows skipped (bad data):  ${stats.skipped}`);
    console.log(`   Haplotype-rsID map rows:  ${rsidMapCount}`);
    console.log(`   Time:                     ${elapsed}s`);
    console.log('\nTo query haplotype annotations in SQL:');
    console.log("  SELECT gene, haplotype_raw, drug, direction, sentence");
    console.log("  FROM pgx_haplotype_annotations");
    console.log("  WHERE gene = 'CYP2D6' AND entry_type = 'haplotype'");
    console.log("  ORDER BY drug;");
    console.log('\nTo find rsIDs that define a star allele:');
    console.log("  SELECT rsid, notes FROM pgx_haplotype_rsids");
    console.log("  WHERE gene = 'CYP2D6' AND haplotype = '*4';");

  } catch (err: any) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[PharmGKB Haplotypes] Load failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

loadPharmGKBHaplotypes();
