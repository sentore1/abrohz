-- =========================================================================
-- DATABASE PARTITIONING FOR 3B+ VARIANTS
-- Partitions variant_lookup table by chromosome for 5-10x faster queries
-- =========================================================================

\c variants

-- Step 1: Rename existing table (backup)
ALTER TABLE variant_lookup RENAME TO variant_lookup_old;

-- Step 2: Create partitioned table with same structure as old table
CREATE TABLE variant_lookup (
  rsid_num BIGINT NOT NULL,
  rsid_prefix VARCHAR(5) NOT NULL DEFAULT 'rs',
  chromosome VARCHAR(5) NOT NULL,
  position INTEGER,
  ref_allele VARCHAR(10),
  alt_allele VARCHAR(10),
  gene_symbol VARCHAR(30),
  gene_id INTEGER,
  significance_id SMALLINT,
  risk_id SMALLINT,
  primary_condition VARCHAR(200),
  allele_freq_int INTEGER,
  drug_response JSONB,
  ai_summary TEXT,
  ai_risk_level VARCHAR(20),
  ai_categories VARCHAR(200),
  source_id SMALLINT,
  last_updated DATE
) PARTITION BY LIST (chromosome);

-- Step 3: Create partitions for each chromosome (1-22, X, Y, MT)
CREATE TABLE variant_chr1  PARTITION OF variant_lookup FOR VALUES IN ('1');
CREATE TABLE variant_chr2  PARTITION OF variant_lookup FOR VALUES IN ('2');
CREATE TABLE variant_chr3  PARTITION OF variant_lookup FOR VALUES IN ('3');
CREATE TABLE variant_chr4  PARTITION OF variant_lookup FOR VALUES IN ('4');
CREATE TABLE variant_chr5  PARTITION OF variant_lookup FOR VALUES IN ('5');
CREATE TABLE variant_chr6  PARTITION OF variant_lookup FOR VALUES IN ('6');
CREATE TABLE variant_chr7  PARTITION OF variant_lookup FOR VALUES IN ('7');
CREATE TABLE variant_chr8  PARTITION OF variant_lookup FOR VALUES IN ('8');
CREATE TABLE variant_chr9  PARTITION OF variant_lookup FOR VALUES IN ('9');
CREATE TABLE variant_chr10 PARTITION OF variant_lookup FOR VALUES IN ('10');
CREATE TABLE variant_chr11 PARTITION OF variant_lookup FOR VALUES IN ('11');
CREATE TABLE variant_chr12 PARTITION OF variant_lookup FOR VALUES IN ('12');
CREATE TABLE variant_chr13 PARTITION OF variant_lookup FOR VALUES IN ('13');
CREATE TABLE variant_chr14 PARTITION OF variant_lookup FOR VALUES IN ('14');
CREATE TABLE variant_chr15 PARTITION OF variant_lookup FOR VALUES IN ('15');
CREATE TABLE variant_chr16 PARTITION OF variant_lookup FOR VALUES IN ('16');
CREATE TABLE variant_chr17 PARTITION OF variant_lookup FOR VALUES IN ('17');
CREATE TABLE variant_chr18 PARTITION OF variant_lookup FOR VALUES IN ('18');
CREATE TABLE variant_chr19 PARTITION OF variant_lookup FOR VALUES IN ('19');
CREATE TABLE variant_chr20 PARTITION OF variant_lookup FOR VALUES IN ('20');
CREATE TABLE variant_chr21 PARTITION OF variant_lookup FOR VALUES IN ('21');
CREATE TABLE variant_chr22 PARTITION OF variant_lookup FOR VALUES IN ('22');
CREATE TABLE variant_chrX  PARTITION OF variant_lookup FOR VALUES IN ('X', 'x');
CREATE TABLE variant_chrY  PARTITION OF variant_lookup FOR VALUES IN ('Y', 'y');
CREATE TABLE variant_chrMT PARTITION OF variant_lookup FOR VALUES IN ('MT', 'M', 'mt', 'm');

-- Default partition for any other chromosome values
CREATE TABLE variant_chr_other PARTITION OF variant_lookup DEFAULT;

-- Step 4: Copy data from old table to new partitioned table
-- This will take time depending on data size (600M rows = ~30 minutes)
INSERT INTO variant_lookup SELECT * FROM variant_lookup_old;

-- Add primary key
ALTER TABLE variant_lookup ADD PRIMARY KEY (rsid_num, rsid_prefix);

-- Add foreign key constraints
ALTER TABLE variant_lookup ADD CONSTRAINT variant_lookup_risk_id_fkey 
  FOREIGN KEY (risk_id) REFERENCES risk_levels(id);

ALTER TABLE variant_lookup ADD CONSTRAINT variant_lookup_significance_id_fkey 
  FOREIGN KEY (significance_id) REFERENCES significance_types(id);

ALTER TABLE variant_lookup ADD CONSTRAINT variant_lookup_source_id_fkey 
  FOREIGN KEY (source_id) REFERENCES data_sources(id);

-- Step 5: Create hash indexes on each partition for fast rsid_num lookups
CREATE INDEX CONCURRENTLY idx_chr1_rsid  ON variant_chr1  USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr2_rsid  ON variant_chr2  USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr3_rsid  ON variant_chr3  USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr4_rsid  ON variant_chr4  USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr5_rsid  ON variant_chr5  USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr6_rsid  ON variant_chr6  USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr7_rsid  ON variant_chr7  USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr8_rsid  ON variant_chr8  USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr9_rsid  ON variant_chr9  USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr10_rsid ON variant_chr10 USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr11_rsid ON variant_chr11 USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr12_rsid ON variant_chr12 USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr13_rsid ON variant_chr13 USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr14_rsid ON variant_chr14 USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr15_rsid ON variant_chr15 USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr16_rsid ON variant_chr16 USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr17_rsid ON variant_chr17 USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr18_rsid ON variant_chr18 USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr19_rsid ON variant_chr19 USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr20_rsid ON variant_chr20 USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr21_rsid ON variant_chr21 USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr22_rsid ON variant_chr22 USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chrX_rsid  ON variant_chrX  USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chrY_rsid  ON variant_chrY  USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chrMT_rsid ON variant_chrMT USING hash(rsid_num);
CREATE INDEX CONCURRENTLY idx_chr_other_rsid ON variant_chr_other USING hash(rsid_num);

-- Step 6: Analyze all partitions for query planner
ANALYZE variant_lookup;

-- Step 7: Verify data integrity
SELECT 
  'variant_lookup_old' AS table_name, 
  COUNT(*) AS row_count 
FROM variant_lookup_old
UNION ALL
SELECT 
  'variant_lookup (partitioned)', 
  COUNT(*) 
FROM variant_lookup;

-- Step 8: Check partition sizes
SELECT 
  schemaname,
  tablename,
  pg_size_pretty(pg_total_relation_size(schemaname||'.'||tablename)) AS size
FROM pg_tables
WHERE tablename LIKE 'variant_chr%'
ORDER BY pg_total_relation_size(schemaname||'.'||tablename) DESC;

-- Step 9: Drop old table after verification (UNCOMMENT WHEN READY)
-- DROP TABLE variant_lookup_old;

-- Expected improvement:
-- - Query time for 1M variants: 2000-4700ms → 300-500ms (5-10x faster)
-- - Supports 10B+ variants (vs 3B limit without partitioning)
-- - Index creation 2x faster per partition (smaller tables)
