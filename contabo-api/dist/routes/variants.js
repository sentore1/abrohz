"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const redis_1 = require("../db/redis");
const clickhouse_1 = require("../db/clickhouse");
const parallel_processor_1 = require("../utils/parallel-processor");
const router = (0, express_1.Router)();
// ---------------------------------------------------------------
// POST /api/variants/batch
// Main endpoint   looks up many rsIDs at once
// Called by 4DNA's analyze-dna route
// ---------------------------------------------------------------
router.post('/batch', async (req, res) => {
    const start = Date.now();
    const { rsids } = req.body;
    if (!Array.isArray(rsids) || rsids.length === 0) {
        return res.status(400).json({ error: 'rsids array is required' });
    }
    if (rsids.length > 50000) {
        return res.status(400).json({ error: 'Maximum 50,000 rsIDs per request' });
    }
    try {
        // Step 1: Check Redis cache for all rsIDs at once (microseconds)
        const cacheKeys = rsids.map(id => `v:${id}`);
        const cached = await (0, redis_1.cacheMGet)(cacheKeys);
        const found = [];
        const cacheMisses = [];
        cached.forEach((val, i) => {
            if (val) {
                found.push(JSON.parse(val));
            }
            else {
                cacheMisses.push(rsids[i]);
            }
        });
        // Step 2: Query ClickHouse for cache misses (PARALLEL + MUCH FASTER!)
        let dbResults = [];
        if (cacheMisses.length > 0) {
            // Parse rsIDs into numeric parts for the compressed lookup
            const parsed = cacheMisses.map(id => parseRsId(id)).filter(Boolean);
            if (parsed.length > 0) {
                const nums = parsed.map(p => p.num);
                // Use parallel processing for large batches (>10K variants)
                if (nums.length > 10000) {
                    console.log(`[Parallel] Processing ${nums.length.toLocaleString()} variants in parallel...`);
                    // Process in parallel batches
                    const results = await (0, parallel_processor_1.processInParallelAuto)(nums, 50000, // 50K variants per batch
                    async (batch) => {
                        return await (0, clickhouse_1.queryVariantsBatch)(batch);
                    }, true // Show progress
                    );
                    // Flatten results
                    dbResults = results.flat();
                }
                else {
                    // Small batches - process normally
                    dbResults = await (0, clickhouse_1.queryVariantsBatch)(nums);
                }
                // Cache each result for 24 hours
                const cachePromises = dbResults.map(row => (0, redis_1.cacheSet)(`v:${row.rsid}`, JSON.stringify(row), 86400));
                await Promise.all(cachePromises);
                found.push(...dbResults);
            }
        }
        // Step 3: Identify novel variants (not found anywhere)
        const foundSet = new Set(found.map((v) => v.rsid?.toLowerCase()));
        const novel = rsids.filter(id => !foundSet.has(id.toLowerCase()));
        const elapsed = Date.now() - start;
        return res.json({
            found,
            novel,
            stats: {
                requested: rsids.length,
                found: found.length,
                novel: novel.length,
                cache_hits: rsids.length - cacheMisses.length,
                db_hits: dbResults.length,
                elapsed_ms: elapsed,
            },
        });
    }
    catch (err) {
        console.error('Batch lookup error:', err);
        return res.status(500).json({ error: 'Database query failed', detail: err.message });
    }
});
// ---------------------------------------------------------------
// GET /api/variants/:rsid
// Single variant lookup
// ---------------------------------------------------------------
router.get('/:rsid', async (req, res) => {
    const { rsid } = req.params;
    // Check cache first
    const cached = await (0, redis_1.cacheGet)(`v:${rsid}`);
    if (cached) {
        return res.json({ source: 'cache', variant: JSON.parse(cached) });
    }
    const parsed = parseRsId(rsid);
    if (!parsed) {
        return res.status(400).json({ error: 'Invalid rsID format' });
    }
    try {
        // Use ClickHouse for single variant lookup (faster!)
        const results = await (0, clickhouse_1.queryVariantsBatch)([parsed.num]);
        if (results.length === 0) {
            return res.status(404).json({ found: false, rsid, novel: true });
        }
        const variant = results[0];
        await (0, redis_1.cacheSet)(`v:${rsid}`, JSON.stringify(variant), 86400);
        return res.json({ source: 'database', variant });
    }
    catch (err) {
        console.error('Single lookup error:', err);
        return res.status(500).json({ error: 'Database query failed' });
    }
});
// ---------------------------------------------------------------
// GET /api/variants/gene/:symbol
// All variants for a gene (useful for gene-level reporting)
// ---------------------------------------------------------------
router.get('/gene/:symbol', async (req, res) => {
    const { symbol } = req.params;
    try {
        // Use ClickHouse for gene lookup (faster!)
        const variants = await (0, clickhouse_1.queryVariantsByGene)(symbol, 1000);
        return res.json({ gene: symbol, variants, count: variants.length });
    }
    catch (err) {
        console.error('Gene lookup error:', err);
        return res.status(500).json({ error: 'Database query failed' });
    }
});
function parseRsId(rsid) {
    if (!rsid)
        return null;
    const clean = rsid.trim().toLowerCase();
    // rs429358 → prefix='rs', num=429358
    const rsMatch = clean.match(/^(rs)(\d+)$/);
    if (rsMatch)
        return { prefix: 'rs', num: BigInt(rsMatch[2]) };
    // i1234567 → prefix='i', num=1234567 (Illumina format)
    const iMatch = clean.match(/^(i)(\d+)$/);
    if (iMatch)
        return { prefix: 'i', num: BigInt(iMatch[2]) };
    // Bare number
    const numMatch = clean.match(/^(\d+)$/);
    if (numMatch)
        return { prefix: 'rs', num: BigInt(numMatch[1]) };
    return null;
}
exports.default = router;
//# sourceMappingURL=variants.js.map