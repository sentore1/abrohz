-- ClickHouse Schema for Variant Lookup
-- Run this after installing ClickHouse

-- Create database
CREATE DATABASE IF NOT EXISTS variant_db;

USE variant_db;

-- Main variant lookup table (optimized for billion-row queries)
CREATE TABLE IF NOT EXISTS variant_lookup (
    rsid_num UInt64,
    rsid_prefix LowCardinality(String) DEFAULT 'rs',
    chromosome LowCardinality(String),
    position UInt64,
    ref_allele LowCardinality(String),
    alt_allele LowCardinality(String),
    gene_symbol LowCardinality(String),
    clinical_significance LowCardinality(String),
    risk_level LowCardinality(String),
    primary_condition String,
    allele_frequency Float32,
    drug_response String,
    ai_summary String,
    ai_categories Array(String),
    source LowCardinality(String) DEFAULT 'database',
    created_at DateTime DEFAULT now()
)
ENGINE = MergeTree()
PRIMARY KEY (rsid_num)
ORDER BY (rsid_num, chromosome, position)
SETTINGS index_granularity = 8192;

-- Create index for faster gene lookups
ALTER TABLE variant_lookup ADD INDEX idx_gene gene_symbol TYPE bloom_filter GRANULARITY 4;

-- Create index for chromosome lookups
ALTER TABLE variant_lookup ADD INDEX idx_chr chromosome TYPE set(0) GRANULARITY 4;

-- Lookup tables (kept in memory for speed)
CREATE TABLE IF NOT EXISTS significance_types (
    id UInt8,
    label String
) ENGINE = Memory;

CREATE TABLE IF NOT EXISTS risk_levels (
    id UInt8,
    label String
) ENGINE = Memory;

-- Insert reference data
INSERT INTO significance_types VALUES
    (1, 'Pathogenic'),
    (2, 'Likely pathogenic'),
    (3, 'Uncertain significance'),
    (4, 'Likely benign'),
    (5, 'Benign'),
    (6, 'Drug response'),
    (7, 'Other');

INSERT INTO risk_levels VALUES
    (1, 'High'),
    (2, 'Medium'),
    (3, 'Low'),
    (4, 'Unknown');

-- Verify tables created
SHOW TABLES;

-- Check table structure
DESCRIBE TABLE variant_lookup;

-- ============================================================
-- RNA EXPRESSION DATA (ClickHouse)
-- Stores gene expression profiles at scale — billions of rows
-- across all users and multiple time snapshots.
-- ============================================================

-- RNA expression table — one row per gene per user per sample
CREATE TABLE IF NOT EXISTS rna_expression (
    user_id       UUID,
    sample_id     UUID,
    analysis_id   UUID,
    gene_id       LowCardinality(String),
    gene_name     LowCardinality(String),
    chromosome    LowCardinality(String),
    tpm           Float32,         -- Transcripts Per Million
    fpkm          Float32,         -- Fragments Per Kilobase Million
    raw_count     UInt32,
    fold_change   Float32,        -- vs reference (positive = up)
    expression_level LowCardinality(String),  -- high/normal/low/silenced/unknown
    tissue_type   LowCardinality(String),
    upload_date   DateTime DEFAULT now(),
    analysis_date DateTime DEFAULT now()
)
ENGINE = MergeTree()
PARTITION BY toYYYYMM(upload_date)
ORDER BY (user_id, gene_id, upload_date)
SETTINGS index_granularity = 8192;

-- Bloom filter index for fast gene_id lookups
ALTER TABLE rna_expression ADD INDEX IF NOT EXISTS idx_rna_gene gene_id TYPE bloom_filter GRANULARITY 4;

-- Index for expression level filtering
ALTER TABLE rna_expression ADD INDEX IF NOT EXISTS idx_rna_expr_level expression_level TYPE set(5) GRANULARITY 4;

-- ── Materialized view: per-user gene summary ──────────────
-- Pre-aggregates the count of up/down/silenced genes per user
CREATE MATERIALIZED VIEW IF NOT EXISTS rna_user_summary_mv
ENGINE = SummingMergeTree()
ORDER BY (user_id, expression_level)
AS
SELECT
    user_id,
    expression_level,
    count() AS gene_count
FROM rna_expression
GROUP BY user_id, expression_level;

-- ── Materialized view: top expressed genes across all users ──
-- Useful for population-level analytics
CREATE MATERIALIZED VIEW IF NOT EXISTS rna_population_genes_mv
ENGINE = SummingMergeTree()
ORDER BY (gene_id, expression_level)
AS
SELECT
    gene_id,
    gene_name,
    expression_level,
    count() AS user_count,
    avg(tpm) AS avg_tpm
FROM rna_expression
GROUP BY gene_id, gene_name, expression_level;

-- Verify
DESCRIBE TABLE rna_expression;
