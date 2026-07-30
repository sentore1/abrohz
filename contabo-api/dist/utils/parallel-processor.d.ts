/**
 * Parallel Processing Utility
 * Processes large arrays in parallel batches for maximum CPU utilization
 *
 * Example: Process 1M variants in 10 batches of 100K, 4 batches at a time
 */
export interface ParallelConfig {
    batchSize: number;
    parallelism: number;
    showProgress?: boolean;
}
/**
 * Process items in parallel batches
 * @param items - Array of items to process
 * @param config - Parallel processing configuration
 * @param processFn - Function to process each batch
 * @returns Array of results from all batches
 */
export declare function processInParallel<T, R>(items: T[], config: ParallelConfig, processFn: (batch: T[], batchIndex: number) => Promise<R>): Promise<R[]>;
/**
 * Split an array into chunks
 * @param array - Array to split
 * @param chunkSize - Size of each chunk
 * @returns Array of chunks
 */
export declare function chunkArray<T>(array: T[], chunkSize: number): T[][];
/**
 * Get optimal parallelism based on CPU count
 * @param cpuCount - Number of CPU cores (default: auto-detect)
 * @returns Recommended parallelism level
 */
export declare function getOptimalParallelism(cpuCount?: number): number;
/**
 * Process with auto-tuned parallelism
 * @param items - Items to process
 * @param batchSize - Size of each batch
 * @param processFn - Processing function
 * @param showProgress - Show progress logs
 * @returns Results
 */
export declare function processInParallelAuto<T, R>(items: T[], batchSize: number, processFn: (batch: T[], batchIndex: number) => Promise<R>, showProgress?: boolean): Promise<R[]>;
//# sourceMappingURL=parallel-processor.d.ts.map