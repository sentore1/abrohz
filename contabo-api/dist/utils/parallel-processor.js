"use strict";
/**
 * Parallel Processing Utility
 * Processes large arrays in parallel batches for maximum CPU utilization
 *
 * Example: Process 1M variants in 10 batches of 100K, 4 batches at a time
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.processInParallelAuto = exports.getOptimalParallelism = exports.chunkArray = exports.processInParallel = void 0;
/**
 * Process items in parallel batches
 * @param items - Array of items to process
 * @param config - Parallel processing configuration
 * @param processFn - Function to process each batch
 * @returns Array of results from all batches
 */
async function processInParallel(items, config, processFn) {
    const { batchSize, parallelism, showProgress = false } = config;
    if (items.length === 0) {
        return [];
    }
    // Step 1: Split into batches
    const batches = [];
    for (let i = 0; i < items.length; i += batchSize) {
        batches.push(items.slice(i, i + batchSize));
    }
    if (showProgress) {
        console.log(`[Parallel] Processing ${items.length.toLocaleString()} items in ${batches.length} batches (${parallelism} at a time)`);
    }
    const results = [];
    const startTime = Date.now();
    // Step 2: Process batches in parallel groups
    for (let i = 0; i < batches.length; i += parallelism) {
        const parallelBatches = batches.slice(i, i + parallelism);
        const batchStartTime = Date.now();
        if (showProgress) {
            const batchStart = i + 1;
            const batchEnd = Math.min(i + parallelism, batches.length);
            console.log(`[Parallel] Processing batches ${batchStart}-${batchEnd} of ${batches.length}...`);
        }
        // Process multiple batches simultaneously
        const batchResults = await Promise.all(parallelBatches.map((batch, idx) => processFn(batch, i + idx)));
        results.push(...batchResults);
        if (showProgress) {
            const batchTime = ((Date.now() - batchStartTime) / 1000).toFixed(2);
            const totalProcessed = Math.min((i + parallelism) * batchSize, items.length);
            const percentComplete = ((totalProcessed / items.length) * 100).toFixed(1);
            const rate = Math.round(totalProcessed / ((Date.now() - startTime) / 1000));
            console.log(`[Parallel] ✅ Batches complete in ${batchTime}s | ${totalProcessed.toLocaleString()}/${items.length.toLocaleString()} (${percentComplete}%) | ${rate.toLocaleString()} items/sec`);
        }
    }
    const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);
    const avgRate = Math.round(items.length / parseFloat(totalTime));
    if (showProgress) {
        console.log(`[Parallel] 🎉 Complete! Processed ${items.length.toLocaleString()} items in ${totalTime}s (${avgRate.toLocaleString()} items/sec)\n`);
    }
    return results;
}
exports.processInParallel = processInParallel;
/**
 * Split an array into chunks
 * @param array - Array to split
 * @param chunkSize - Size of each chunk
 * @returns Array of chunks
 */
function chunkArray(array, chunkSize) {
    const chunks = [];
    for (let i = 0; i < array.length; i += chunkSize) {
        chunks.push(array.slice(i, i + chunkSize));
    }
    return chunks;
}
exports.chunkArray = chunkArray;
/**
 * Get optimal parallelism based on CPU count
 * @param cpuCount - Number of CPU cores (default: auto-detect)
 * @returns Recommended parallelism level
 */
function getOptimalParallelism(cpuCount) {
    const cores = cpuCount || require('os').cpus().length;
    // Use 75% of available cores to leave headroom
    // Minimum 2, maximum 8
    return Math.max(2, Math.min(8, Math.floor(cores * 0.75)));
}
exports.getOptimalParallelism = getOptimalParallelism;
/**
 * Process with auto-tuned parallelism
 * @param items - Items to process
 * @param batchSize - Size of each batch
 * @param processFn - Processing function
 * @param showProgress - Show progress logs
 * @returns Results
 */
async function processInParallelAuto(items, batchSize, processFn, showProgress = false) {
    const parallelism = getOptimalParallelism();
    return processInParallel(items, {
        batchSize,
        parallelism,
        showProgress
    }, processFn);
}
exports.processInParallelAuto = processInParallelAuto;
//# sourceMappingURL=parallel-processor.js.map