export interface NovelVariantInput {
    rsid: string;
    chromosome: string;
    position: number;
    genotype: string;
    ref_allele?: string;
    alt_allele?: string;
}
export interface VariantAnalysis {
    rsid: string;
    gene?: string;
    risk_level: 'high' | 'medium' | 'low' | 'unknown';
    clinical_significance: string;
    health_impact: string;
    categories: string[];
    drug_response?: string;
    confidence: 'high' | 'medium' | 'low';
    source: 'groq_ai';
    model: string;
    tokens_used?: number;
}
export declare function analyzeNovelVariants(variants: NovelVariantInput[], useQualityModel?: boolean): Promise<VariantAnalysis[]>;
export declare function analyzeNovelVariantsBatched(variants: NovelVariantInput[], options?: {
    batchSize?: number;
    delayMs?: number;
    highRiskRsids?: Set<string>;
}): Promise<Map<string, VariantAnalysis>>;
//# sourceMappingURL=groq.d.ts.map