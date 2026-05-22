-- Create variant cache table for faster lookups
-- This caches ClinVar and dbSNP results to avoid repeated API calls

CREATE TABLE IF NOT EXISTS variant_cache (
  rsid TEXT PRIMARY KEY,
  clinvar_data JSONB,
  dbsnp_data JSONB,
  cached_at TIMESTAMP DEFAULT NOW(),
  expires_at TIMESTAMP DEFAULT NOW() + INTERVAL '30 days'
);

-- Index for efficient expiration queries
CREATE INDEX IF NOT EXISTS idx_variant_cache_expires ON variant_cache(expires_at);

-- Index for efficient rsid lookups
CREATE INDEX IF NOT EXISTS idx_variant_cache_rsid ON variant_cache(rsid);

-- Enable Row Level Security
ALTER TABLE variant_cache ENABLE ROW LEVEL SECURITY;

-- Policy: Anyone can read cached data (it's public scientific data)
CREATE POLICY "Anyone can read variant cache"
  ON variant_cache
  FOR SELECT
  USING (true);

-- Policy: Service role can insert/update cache
CREATE POLICY "Service role can manage cache"
  ON variant_cache
  FOR ALL
  USING (auth.role() = 'service_role');

-- Function to clean expired cache entries (run daily)
CREATE OR REPLACE FUNCTION clean_expired_variant_cache()
RETURNS void AS $$
BEGIN
  DELETE FROM variant_cache WHERE expires_at < NOW();
END;
$$ LANGUAGE plpgsql;

-- Optional: Create a scheduled job to clean cache daily
-- (Requires pg_cron extension - uncomment if available)
-- SELECT cron.schedule('clean-variant-cache', '0 2 * * *', 'SELECT clean_expired_variant_cache()');

COMMENT ON TABLE variant_cache IS 'Caches ClinVar and dbSNP API results to improve performance';
COMMENT ON COLUMN variant_cache.rsid IS 'Variant identifier (e.g., rs429358)';
COMMENT ON COLUMN variant_cache.clinvar_data IS 'Cached ClinVar API response';
COMMENT ON COLUMN variant_cache.dbsnp_data IS 'Cached dbSNP API response';
COMMENT ON COLUMN variant_cache.expires_at IS 'Cache expiration date (30 days from creation)';
