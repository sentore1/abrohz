/**
 * CPIC Guideline Loader
 * ==========================================================================
 * Fetches the latest CPIC gene-drug pairs and phenotype-level recommendations
 * from the public CPIC REST API (api.cpicpgx.org) and stores them in the
 * local `pgx_guidelines` table so the PGx engine can serve up-to-date
 * clinical guidance instead of frozen hardcoded strings.
 *
 * Usage:  npm run load:cpic
 *
 * What this fixes:
 *   BEFORE: CPIC guideline text was hardcoded in cpic-engine.ts with frozen
 *           version strings like "CPIC 2014 (codeine)". Updating a guideline
 *           required editing TypeScript source and redeploying.
 *   AFTER:  Guidelines live in the DB. The cpic-engine still works from its
 *           hardcoded table (backward-compatible), but the PGx report
 *           generator can query pgx_guidelines for the freshest text and any
 *           new gene-drug pairs added since the last code deploy.
 *
 * API endpoints (PostgREST, public, no auth):
 *   GET https://api.cpicpgx.org/v1/pair
 *       Fields: pairid, genesymbol, drugid, cpiclevel, usedforrecommendation
 *   GET https://api.cpicpgx.org/v1/drug
 *       Fields: drugid, name, guidelineid, flowchart
 *   GET https://api.cpicpgx.org/v1/recommendation
 *       Fields: id, drugid, guidelineid, drugrecommendation, classification,
 *               implications (JSONB), lookupkey (JSONB), allelestatus (JSONB),
 *               population, comments
 *
 * Network unavailability is handled gracefully: the script prints a clear
 * offline message and exits 0 so a cron job does not keep crashing.
 *
 * Version stamping:
 *   After each successful run `pgx_meta` stores the ISO date of the fetch
 *   so callers can surface "guidelines as of <date>" to users.
 * ==========================================================================
 */

import { Pool } from 'pg';
import dotenv from 'dotenv';
import https from 'https';
import http from 'http';

dotenv.config();

// ─────────────────────────────────────────────────────────────
// Config
// ─────────────────────────────────────────────────────────────

const CPIC_API   = 'https://api.cpicpgx.org/v1';
const PAGE_SIZE  = 500;
const TIMEOUT_MS = 30_000;

// ─────────────────────────────────────────────────────────────
// DB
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

// ─────────────────────────────────────────────────────────────
// HTTP (no extra deps   native Node https)
// ─────────────────────────────────────────────────────────────

function fetchJson(url: string): Promise<any> {
  return new Promise((resolve, reject) => {
    const mod = url.startsWith('https') ? https : http;
    const req = mod.get(url, { timeout: TIMEOUT_MS }, (res) => {
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return fetchJson(res.headers.location).then(resolve).catch(reject);
      }
      if (res.statusCode && res.statusCode >= 400) {
        return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      }
      let body = '';
      res.on('data', (c) => { body += c; });
      res.on('end', () => {
        try { resolve(JSON.parse(body)); }
        catch { reject(new Error(`Invalid JSON from ${url}`)); }
      });
    });
    req.on('timeout', () => { req.destroy(); reject(new Error(`Timeout: ${url}`)); });
    req.on('error', reject);
  });
}

/** Paginate a PostgREST endpoint that returns plain JSON arrays. */
async function fetchAll(endpoint: string, params = ''): Promise<any[]> {
  const rows: any[] = [];
  let offset = 0;
  while (true) {
    const sep = params ? `${params}&` : '';
    const url = `${CPIC_API}/${endpoint}?${sep}limit=${PAGE_SIZE}&offset=${offset}`;
    const page: any[] = await fetchJson(url);
    if (!Array.isArray(page) || page.length === 0) break;
    rows.push(...page);
    if (page.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }
  return rows;
}

// ─────────────────────────────────────────────────────────────
// DDL   idempotent
// ─────────────────────────────────────────────────────────────

const DDL = `
CREATE TABLE IF NOT EXISTS pgx_guidelines (
  id                BIGSERIAL     PRIMARY KEY,
  gene              VARCHAR(30)   NOT NULL,
  drug              VARCHAR(100)  NOT NULL,
  drug_id           VARCHAR(50),
  cpic_level        VARCHAR(10),
  guideline_id      BIGINT,

  -- Phenotype-level recommendation (one row per lookup key / allele status)
  lookup_key        VARCHAR(200),
  allele_status     VARCHAR(200),
  phenotype         VARCHAR(200),
  drug_recommendation TEXT,
  implications      TEXT,
  classification    VARCHAR(30),
  population        VARCHAR(100),
  comments          TEXT,

  -- Version / freshness
  cpic_version      DATE        NOT NULL,
  source            VARCHAR(30) NOT NULL DEFAULT 'cpic_api',
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_pgx_guidelines_uniq
  ON pgx_guidelines(gene, drug, COALESCE(lookup_key,''), COALESCE(population,''));

CREATE INDEX IF NOT EXISTS idx_pgx_guidelines_gene  ON pgx_guidelines(gene);
CREATE INDEX IF NOT EXISTS idx_pgx_guidelines_drug  ON pgx_guidelines(drug);
CREATE INDEX IF NOT EXISTS idx_pgx_guidelines_ver   ON pgx_guidelines(cpic_version DESC);

CREATE TABLE IF NOT EXISTS pgx_meta (
  source          VARCHAR(50)   PRIMARY KEY,
  last_fetched    TIMESTAMPTZ,
  last_succeeded  TIMESTAMPTZ,
  record_count    INTEGER,
  notes           TEXT
);
`;

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

/** Extract the first string value from a JSONB {gene: value} object. */
function firstJsonValue(obj: any): string {
  if (!obj || typeof obj !== 'object') return '';
  const vals = Object.values(obj as Record<string, unknown>);
  return vals.length > 0 ? String(vals[0]) : '';
}

// ─────────────────────────────────────────────────────────────
// Main
// ─────────────────────────────────────────────────────────────

async function loadCpic(): Promise<void> {
  const pool   = makePool();
  const client = await pool.connect();
  const today  = new Date().toISOString().split('T')[0];

  try {
    console.log('[CPIC] Creating tables if needed...');
    await client.query(DDL);

    // ── 1. Fetch drugs (drugid → name + guidelineid) ───────
    console.log('[CPIC] Fetching drug list...');
    let drugs: any[];
    try {
      drugs = await fetchAll('drug');
      console.log(`[CPIC] Got ${drugs.length} drugs`);
    } catch (err: any) {
      console.error(`[CPIC] ⚠  Could not reach CPIC API: ${err.message}`);
      console.error('[CPIC] Guidelines table is unchanged. Re-run when network is available.');
      await client.query(
        `INSERT INTO pgx_meta (source, last_fetched, notes)
         VALUES ('cpic_api', NOW(), $1)
         ON CONFLICT (source) DO UPDATE SET last_fetched = NOW(), notes = EXCLUDED.notes`,
        [`Failed: ${err.message}`],
      ).catch(() => {});
      return;
    }

    // drugid → { name, guidelineid }
    const drugMap = new Map<string, { name: string; guidelineid: number }>();
    for (const d of drugs) {
      if (d.drugid) drugMap.set(String(d.drugid), { name: d.name || '', guidelineid: d.guidelineid });
    }

    // ── 2. Fetch gene-drug pairs ───────────────────────────
    console.log('[CPIC] Fetching gene-drug pairs...');
    let pairs: any[];
    try {
      pairs = await fetchAll('pair');
      console.log(`[CPIC] Got ${pairs.length} gene-drug pairs`);
    } catch (err: any) {
      console.error(`[CPIC] ⚠  Could not reach CPIC /pair: ${err.message}`);
      pairs = [];
    }

    // ── 3. Fetch recommendations ───────────────────────────
    console.log('[CPIC] Fetching recommendations...');
    let recs: any[];
    try {
      recs = await fetchAll('recommendation');
      console.log(`[CPIC] Got ${recs.length} recommendations`);
    } catch (err: any) {
      console.warn(`[CPIC] Could not fetch recommendations (non-fatal): ${err.message}`);
      recs = [];
    }

    // recMap: drugid → rec[]
    const recsByDrug = new Map<string, any[]>();
    for (const r of recs) {
      const key = String(r.drugid || '');
      if (!recsByDrug.has(key)) recsByDrug.set(key, []);
      recsByDrug.get(key)!.push(r);
    }

    // ── 4. Upsert ──────────────────────────────────────────
    console.log('[CPIC] Writing to pgx_guidelines...');
    await client.query('BEGIN');
    await client.query(`DELETE FROM pgx_guidelines WHERE source = 'cpic_api'`);

    let upsertCount = 0;

    for (const pair of pairs) {
      const gene    = (pair.genesymbol || '').trim();
      const drugId  = String(pair.drugid || '');
      const level   = (pair.cpiclevel  || '').trim().toUpperCase();
      if (!gene || !drugId) continue;

      const drugInfo    = drugMap.get(drugId);
      const drugName    = drugInfo?.name    || drugId;
      const guidelineId = drugInfo?.guidelineid ?? null;

      const pairRecs = recsByDrug.get(drugId) || [];

      if (pairRecs.length === 0) {
        // Header-only row   pair exists but no phenotype breakdown yet
        await client.query(
          `INSERT INTO pgx_guidelines
             (gene, drug, drug_id, cpic_level, guideline_id, cpic_version, source)
           VALUES ($1,$2,$3,$4,$5,$6,'cpic_api')
           ON CONFLICT (gene, drug, COALESCE(lookup_key,''), COALESCE(population,''))
           DO UPDATE SET
             cpic_level   = EXCLUDED.cpic_level,
             cpic_version = EXCLUDED.cpic_version,
             updated_at   = NOW()`,
          [gene, drugName, drugId, level, guidelineId, today],
        );
        upsertCount++;
        continue;
      }

      for (const rec of pairRecs) {
        const lookupKey   = firstJsonValue(rec.lookupkey)   || null;
        const alleleStatus= firstJsonValue(rec.allelestatus)|| null;
        const phenotype   = firstJsonValue(rec.phenotypes)  || null;
        const implications= firstJsonValue(rec.implications)|| null;
        const population  = (rec.population || 'general').toLowerCase();
        const recommendation = rec.drugrecommendation || null;
        const classification = rec.classification     || null;
        const comments       = rec.comments           || null;

        await client.query(
          `INSERT INTO pgx_guidelines
             (gene, drug, drug_id, cpic_level, guideline_id,
              lookup_key, allele_status, phenotype,
              drug_recommendation, implications,
              classification, population, comments,
              cpic_version, source)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'cpic_api')
           ON CONFLICT (gene, drug, COALESCE(lookup_key,''), COALESCE(population,''))
           DO UPDATE SET
             cpic_level          = EXCLUDED.cpic_level,
             allele_status       = EXCLUDED.allele_status,
             phenotype           = EXCLUDED.phenotype,
             drug_recommendation = EXCLUDED.drug_recommendation,
             implications        = EXCLUDED.implications,
             classification      = EXCLUDED.classification,
             comments            = EXCLUDED.comments,
             cpic_version        = EXCLUDED.cpic_version,
             updated_at          = NOW()`,
          [gene, drugName, drugId, level, guidelineId,
           lookupKey, alleleStatus, phenotype,
           recommendation, implications,
           classification, population, comments,
           today],
        );
        upsertCount++;
      }
    }

    await client.query('COMMIT');

    // ── 5. Update meta ─────────────────────────────────────
    await client.query(
      `INSERT INTO pgx_meta (source, last_fetched, last_succeeded, record_count, notes)
       VALUES ('cpic_api', NOW(), NOW(), $1, $2)
       ON CONFLICT (source) DO UPDATE SET
         last_fetched   = NOW(),
         last_succeeded = NOW(),
         record_count   = EXCLUDED.record_count,
         notes          = EXCLUDED.notes`,
      [upsertCount, `pairs:${pairs.length} drugs:${drugs.length} recs:${recs.length}`],
    );

    // ── 6. Summary ─────────────────────────────────────────
    console.log('\n✅ CPIC load complete:');
    console.log(`   Drugs:                  ${drugs.length}`);
    console.log(`   Gene-drug pairs:        ${pairs.length}`);
    console.log(`   Recommendations:        ${recs.length}`);
    console.log(`   Rows written:           ${upsertCount}`);
    console.log(`   CPIC version date:      ${today}`);
    console.log('\nSchedule monthly:  npm run load:cpic');
    console.log('\nTo query in SQL:');
    console.log("  SELECT gene, drug, lookup_key, drug_recommendation");
    console.log("  FROM pgx_guidelines WHERE gene = 'CYP2D6' ORDER BY lookup_key;");

  } catch (err: any) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('[CPIC] Load failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

loadCpic();
