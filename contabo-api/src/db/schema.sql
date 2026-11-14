-- ============================================================
-- 4DNA Variant Database Schema (Compressed)
-- Designed for 28M+ variants on 75GB NVMe
-- ============================================================

-- ------------------------------------------------------------
-- LOOKUP TABLES (tiny, live in PostgreSQL shared_buffers RAM)
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS significance_types (
  id    SMALLSERIAL PRIMARY KEY,
  label VARCHAR(60) UNIQUE NOT NULL
);

INSERT INTO significance_types (label) VALUES
  ('Pathogenic'),
  ('Likely pathogenic'),
  ('Uncertain significance'),
  ('Likely benign'),
  ('Benign'),
  ('Risk factor'),
  ('Protective'),
  ('Association'),
  ('Conflicting interpretations'),
  ('Not provided'),
  ('Unknown')
ON CONFLICT (label) DO NOTHING;

CREATE TABLE IF NOT EXISTS risk_levels (
  id    SMALLSERIAL PRIMARY KEY,
  label VARCHAR(20) UNIQUE NOT NULL
);

INSERT INTO risk_levels (label) VALUES
  ('high'),
  ('medium'),
  ('low'),
  ('unknown')
ON CONFLICT (label) DO NOTHING;

CREATE TABLE IF NOT EXISTS data_sources (
  id    SMALLSERIAL PRIMARY KEY,
  label VARCHAR(30) UNIQUE NOT NULL
);

INSERT INTO data_sources (label) VALUES
  ('clinvar'),
  ('dbsnp'),
  ('gnomad'),
  ('pharmgkb'),
  ('gwas')
ON CONFLICT (label) DO NOTHING;

-- ------------------------------------------------------------
-- MAIN VARIANT LOOKUP TABLE (compressed for maximum capacity)
-- ------------------------------------------------------------
-- Storage estimate: ~50 bytes/row * 28M rows = ~1.4GB data
-- With indexes: ~8GB total
-- Fits comfortably in 75GB NVMe
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS variant_lookup (
  -- Primary identifier (store number only, not "rs" prefix)
  -- rs429358 stored as 429358 — saves 2 bytes per row = 56MB per 28M rows
  rsid_num        BIGINT        NOT NULL,
  
  -- Variant type prefix: 'rs', 'i', 'chr', etc.
  rsid_prefix     VARCHAR(5)    NOT NULL DEFAULT 'rs',
  
  -- Genomic position
  chromosome      VARCHAR(5)    NOT NULL,
  position        INTEGER,
  ref_allele      VARCHAR(10),
  alt_allele      VARCHAR(10),
  
  -- Gene information
  gene_symbol     VARCHAR(30),
  gene_id         INTEGER,        -- NCBI gene ID
  
  -- Clinical data (FK to lookup tables)
  significance_id SMALLINT REFERENCES significance_types(id),
  risk_id         SMALLINT REFERENCES risk_levels(id),
  
  -- Condition/disease (most variants have one primary condition)
  primary_condition VARCHAR(200),
  
  -- Population frequency (stored as integer: 0.1544 → 1544)
  -- Saves 14 bytes vs DECIMAL(10,8) per row = 392MB per 28M rows
  allele_freq_int INTEGER,        -- multiply by 0.0001 to get frequency
  
  -- Drug response (only PharmGKB variants have this, use JSONB for flexibility)
  drug_response   JSONB,
  
  -- Pre-computed AI summary (populated for top 500k variants)
  ai_summary      TEXT,
  ai_risk_level   VARCHAR(20),
  ai_categories   VARCHAR(200),   -- comma-separated: "health,drug_response"
  
  -- Source tracking
  source_id       SMALLINT REFERENCES data_sources(id),
  last_updated    DATE,
  
  -- Composite primary key
  PRIMARY KEY (rsid_num, rsid_prefix)
);

-- ------------------------------------------------------------
-- INDEXES (critical for query performance)
-- ------------------------------------------------------------

-- Primary lookup by rsID (most common query pattern)
CREATE INDEX IF NOT EXISTS idx_variant_rsid_num
  ON variant_lookup(rsid_num);

-- Gene-based queries
CREATE INDEX IF NOT EXISTS idx_variant_gene
  ON variant_lookup(gene_symbol)
  WHERE gene_symbol IS NOT NULL;

-- Risk level filtering
CREATE INDEX IF NOT EXISTS idx_variant_risk
  ON variant_lookup(risk_id)
  WHERE risk_id IS NOT NULL;

-- Clinical significance filtering (pathogenic variants)
CREATE INDEX IF NOT EXISTS idx_variant_significance
  ON variant_lookup(significance_id)
  WHERE significance_id IS NOT NULL;

-- Chromosome + position range queries
CREATE INDEX IF NOT EXISTS idx_variant_position
  ON variant_lookup(chromosome, position)
  WHERE position IS NOT NULL;

-- Source filtering
CREATE INDEX IF NOT EXISTS idx_variant_source
  ON variant_lookup(source_id);

-- ------------------------------------------------------------
-- AI RESULT CACHE TABLE
-- Stores Groq analysis for novel variants permanently
-- Grows over time → costs drop toward zero
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS ai_variant_cache (
  rsid          VARCHAR(25)   PRIMARY KEY,
  analysis      JSONB         NOT NULL,
  model_used    VARCHAR(50),
  groq_tokens   INTEGER,
  analyzed_at   TIMESTAMPTZ   DEFAULT NOW(),
  use_count     INTEGER       DEFAULT 1,
  last_used     TIMESTAMPTZ   DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_cache_analyzed
  ON ai_variant_cache(analyzed_at);

-- ------------------------------------------------------------
-- API USAGE TRACKING (optional, helps monitor costs)
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS api_stats (
  id              BIGSERIAL   PRIMARY KEY,
  request_time    TIMESTAMPTZ DEFAULT NOW(),
  variants_total  INTEGER,
  variants_found  INTEGER,    -- found in local DB
  variants_novel  INTEGER,    -- sent to AI
  processing_ms   INTEGER,
  groq_tokens     INTEGER,
  client_id       VARCHAR(50) -- hashed user ID from 4DNA
);

-- ------------------------------------------------------------
-- HELPER FUNCTION: full rsid from stored parts
-- ------------------------------------------------------------

CREATE OR REPLACE FUNCTION get_rsid(num BIGINT, prefix VARCHAR DEFAULT 'rs')
RETURNS VARCHAR AS $$
  SELECT prefix || num::text;
$$ LANGUAGE SQL IMMUTABLE;

-- ------------------------------------------------------------
-- HELPER VIEW: human-readable variant lookup
-- ------------------------------------------------------------

CREATE OR REPLACE VIEW variant_summary AS
SELECT
  get_rsid(v.rsid_num, v.rsid_prefix)  AS rsid,
  v.chromosome,
  v.position,
  v.ref_allele,
  v.alt_allele,
  v.gene_symbol,
  st.label                              AS clinical_significance,
  rl.label                              AS risk_level,
  v.primary_condition,
  ROUND(v.allele_freq_int * 0.0001, 6)  AS allele_frequency,
  v.drug_response,
  v.ai_summary,
  ds.label                              AS data_source,
  v.last_updated
FROM variant_lookup v
LEFT JOIN significance_types st ON st.id = v.significance_id
LEFT JOIN risk_levels rl        ON rl.id = v.risk_id
LEFT JOIN data_sources ds       ON ds.id = v.source_id;

-- Done
SELECT 'Schema created successfully' AS status;

-- ============================================================
-- USER ANALYSIS STORAGE
-- Stores DNA analysis results locally instead of Supabase.
-- This keeps large result sets (200KB-5MB per user) off the
-- Supabase free tier (500MB limit).
-- Auth/billing still handled by Supabase.
-- ============================================================

CREATE TABLE IF NOT EXISTS dna_analyses (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID          NOT NULL,           -- Supabase auth user ID
  status      VARCHAR(20)   NOT NULL DEFAULT 'processing',
  results     JSONB,                            -- 9-section analysis output
  created_at  TIMESTAMPTZ   DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   DEFAULT NOW()
);

-- Index for fast user lookups
CREATE INDEX IF NOT EXISTS idx_dna_analyses_user
  ON dna_analyses(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_dna_analyses_status
  ON dna_analyses(status);

-- ============================================================
-- RNA ANALYSES STORAGE
-- Stores RNA-Seq gene expression analysis results per user.
-- Mirrors dna_analyses but for transcriptomic data.
-- Auth still handled by Supabase — only results stored here.
-- ============================================================

CREATE TABLE IF NOT EXISTS rna_analyses (
  id          UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID          NOT NULL,           -- Supabase auth user ID
  status      VARCHAR(20)   NOT NULL DEFAULT 'processing'
                            CHECK (status IN ('processing', 'completed', 'error')),
  results     JSONB,                            -- expression profile + AI insights
  progress    JSONB,                            -- { phase, pct, message }
  created_at  TIMESTAMPTZ   DEFAULT NOW(),
  updated_at  TIMESTAMPTZ   DEFAULT NOW()
);

-- Fast user lookups, most recent first
CREATE INDEX IF NOT EXISTS idx_rna_analyses_user
  ON rna_analyses(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_rna_analyses_status
  ON rna_analyses(status);

-- Auto-update updated_at on every write
CREATE OR REPLACE FUNCTION update_rna_analyses_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_rna_analyses_updated_at ON rna_analyses;
CREATE TRIGGER trg_rna_analyses_updated_at
  BEFORE UPDATE ON rna_analyses
  FOR EACH ROW EXECUTE FUNCTION update_rna_analyses_updated_at();
