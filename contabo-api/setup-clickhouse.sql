-- ClickHouse Database Setup for 3B+ Variant Support
-- Run this file after installing ClickHouse

-- Create database
CREATE DATABASE IF NOT EXISTS variant_db;

USE variant_db;

-- Create high-performance variant lookup table (columnar storage)
CREATE TABLE IF NOT EXISTS variant_lookup_fast (
    rsid_num UInt64,
    chromosome String,
    position UInt64,
    ref_allele String,
    alt_allele String,
    gene_symbol String,
    clinical_significance String,
    risk_level String,
    primary_condition String,
    allele_frequency Float32,
    drug_response String,
    ai_summary String,
    ai_categories Array(String)
)
ENGINE = MergeTree()
PRIMARY KEY (rsid_num)
ORDER BY (rsid_num, chromosome)
SETTINGS index_granularity = 8192;

-- Verify table creation
SHOW TABLES;

-- Show table structure
DESCRIBE variant_lookup_fast;

SELECT 'ClickHouse setup complete! Ready for data migration.' AS status;
