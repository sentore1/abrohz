/**
 * ClinVar Data Loader   COPY-based (fast)
 * Downloads and loads ClinVar variant_summary.txt into PostgreSQL
 *
 * Usage: npm run load:clinvar
 *
 * Downloads from:
 * https://ftp.ncbi.nlm.nih.gov/pub/clinvar/tab_delimited/variant_summary.txt.gz
 *
 * File size: ~500MB compressed, ~2GB+ uncompressed
 * Variants: ~5-7M rows
 * Load time: ~2-4 minutes on NVMe (vs 30+ min with batched INSERTs)
 *
 * Strategy: stream file → parse → write TSV to pg COPY stdin pipe
 * COPY is the fastest Postgres bulk-load method   no per-row overhead.
 */
export {};
//# sourceMappingURL=load-clinvar.d.ts.map