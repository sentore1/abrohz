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
