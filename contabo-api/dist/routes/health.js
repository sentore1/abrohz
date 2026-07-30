"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const postgres_1 = require("../db/postgres");
const redis_1 = require("../db/redis");
const clickhouse_1 = require("../db/clickhouse");
const router = (0, express_1.Router)();
router.get('/', async (_req, res) => {
    const pgOk = await (0, postgres_1.checkConnection)();
    const redisOk = await (0, redis_1.checkRedisConnection)();
    const clickhouseOk = await (0, clickhouse_1.checkClickHouseConnection)();
    let variantCount = 0;
    let aiCacheCount = 0;
    let clickhouseStats = {};
    // Check ClickHouse first (primary database now)
    if (clickhouseOk) {
        try {
            clickhouseStats = await (0, clickhouse_1.getClickHouseStats)();
            variantCount = clickhouseStats.total_variants;
        }
        catch (err) {
            console.error('ClickHouse stats error:', err);
        }
    }
    // Fallback to PostgreSQL if ClickHouse unavailable
    if (!clickhouseOk && pgOk) {
        try {
            const [vRow] = await (0, postgres_1.query)('SELECT COUNT(*)::text AS count FROM variant_lookup');
            const [aRow] = await (0, postgres_1.query)('SELECT COUNT(*)::text AS count FROM ai_variant_cache');
            variantCount = parseInt(vRow?.count || '0');
            aiCacheCount = parseInt(aRow?.count || '0');
        }
        catch {
            // DB exists but tables may not be set up yet
        }
    }
    res.json({
        status: clickhouseOk ? 'ok' : (pgOk ? 'degraded' : 'error'),
        timestamp: new Date().toISOString(),
        version: '1.2.0-clickhouse',
        database: {
            clickhouse: clickhouseOk ? 'connected' : 'disconnected',
            clickhouse_size: clickhouseStats.size_on_disk || 'Unknown',
            postgres: pgOk ? 'connected (backup)' : 'disconnected',
            redis: redisOk ? 'connected' : 'disabled',
        },
        capacity: {
            variants_in_db: variantCount,
            ai_cache_size: aiCacheCount,
            database_engine: clickhouseOk ? 'ClickHouse (10-20x faster)' : 'PostgreSQL',
        },
    });
});
exports.default = router;
//# sourceMappingURL=health.js.map