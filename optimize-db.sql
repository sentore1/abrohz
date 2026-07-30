\c variants
CREATE INDEX CONCURRENTLY idx_rsid_hash ON variant_lookup USING hash(rsid_num);
ANALYZE variant_lookup;
