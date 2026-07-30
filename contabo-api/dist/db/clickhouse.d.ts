import { ClickHouseClient } from '@clickhouse/client';
/**
 * Get or create ClickHouse client singleton
 */
export declare function getClickHouseClient(): ClickHouseClient;
/**
 * Query variants by rsID numbers (batch lookup)
 * This is the main function called during DNA analysis
 */
export declare function queryVariantsBatch(rsidNums: bigint[]): Promise<any[]>;
/**
 * Query multiple batches of variants in parallel
 * This is optimized for large files (1M+ variants)
 * @param rsidBatches - Array of rsID batches to query in parallel
 * @returns Flattened array of all results
 */
export declare function queryVariantsBatchParallel(rsidBatches: bigint[][]): Promise<any[]>;
/**
 * Query variants by gene symbol
 */
export declare function queryVariantsByGene(geneSymbol: string, limit?: number): Promise<any[]>;
/**
 * Get database statistics
 */
export declare function getClickHouseStats(): Promise<{
    total_variants: any;
    size_in_memory: any;
    size_on_disk: any;
    database: string;
}>;
/**
 * Check ClickHouse connection health
 */
export declare function checkClickHouseConnection(): Promise<boolean>;
/**
 * Close ClickHouse connection (call on server shutdown)
 */
export declare function closeClickHouse(): Promise<void>;
//# sourceMappingURL=clickhouse.d.ts.map