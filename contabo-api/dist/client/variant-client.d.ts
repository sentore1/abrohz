/**
 * 4DNA → Contabo API Client
 *
 * Drop this file into the existing 4DNA project at:
 * src/lib/variant-client.ts
 *
 * Then in src/app/api/analyze-dna/route.ts, replace the
 * ClinVar/dbSNP verification block with a call to this client.
 *
 * When CONTABO_API_URL is not set, falls back to the original
 * ClinVar/dbSNP API behavior   so nothing breaks locally.
 */
export interface VariantLookupInput {
    rsid: string;
    chromosome: string;
    position: number;
    genotype: string;
    ref_allele?: string;
    alt_allele?: string;
}
export interface VariantResult {
    rsid: string;
    gene_symbol?: string;
    chromosome?: string;
    position?: number;
    clinical_significance?: string;
    risk_level?: 'high' | 'medium' | 'low' | 'unknown';
    primary_condition?: string;
    allele_frequency?: number;
    drug_response?: any;
    ai_summary?: string;
    ai_categories?: string | string[];
    data_source?: string;
    source?: string;
}
export interface AnalyzeResponse {
    results: VariantResult[];
    stats: {
        total_variants: number;
        found_in_db: number;
        novel_variants: number;
        analyzed_by_groq: number;
        elapsed_ms: number;
        coverage_pct: number;
    };
}
/**
 * Send variants to Contabo API for analysis.
 * Returns null if Contabo is not configured (falls back to existing behavior).
 */
export declare function analyzeWithContabo(variants: VariantLookupInput[], clientId?: string): Promise<AnalyzeResponse | null>;
/**
 * Quick batch lookup   just checks the DB, no AI analysis
 * Useful for fast pre-screening
 */
export declare function lookupVariantsBatch(rsids: string[]): Promise<{
    found: VariantResult[];
    novel: string[];
    stats: any;
} | null>;
/**
 * Check if Contabo API is available and healthy
 */
export declare function checkContaboHealth(): Promise<{
    available: boolean;
    variants_in_db: number;
    ai_cache_size: number;
} | null>;
//# sourceMappingURL=variant-client.d.ts.map