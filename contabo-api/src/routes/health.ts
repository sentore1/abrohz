import { Router, Request, Response } from 'express';
import { checkConnection, query } from '../db/postgres';
import { checkRedisConnection } from '../db/redis';
import { checkClickHouseConnection, getClickHouseStats } from '../db/clickhouse';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  const pgOk    = await checkConnection();
  const redisOk = await checkRedisConnection();
  const clickhouseOk = await checkClickHouseConnection();

  let variantCount = 0;
  let aiCacheCount = 0;
  let clickhouseStats: any = {};

  // Check ClickHouse first (primary database now)
  if (clickhouseOk) {
    try {
      clickhouseStats = await getClickHouseStats();
      variantCount = clickhouseStats.total_variants;
    } catch (err) {
      console.error('ClickHouse stats error:', err);
    }
  }

  // Fallback to PostgreSQL if ClickHouse unavailable
  if (!clickhouseOk && pgOk) {
    try {
      const [vRow] = await query<{ count: string }>(
        'SELECT COUNT(*)::text AS count FROM variant_lookup'
      );
      const [aRow] = await query<{ count: string }>(
        'SELECT COUNT(*)::text AS count FROM ai_variant_cache'
      );
      variantCount = parseInt(vRow?.count || '0');
      aiCacheCount = parseInt(aRow?.count || '0');
    } catch {
      // DB exists but tables may not be set up yet
    }
  }

  res.json({
    status:          clickhouseOk ? 'ok' : (pgOk ? 'degraded' : 'error'),
    timestamp:       new Date().toISOString(),
    version:         '1.2.0-clickhouse',
    database: {
      clickhouse:    clickhouseOk ? 'connected' : 'disconnected',
      clickhouse_size: clickhouseStats.size_on_disk || 'Unknown',
      postgres:      pgOk    ? 'connected (backup)' : 'disconnected',
      redis:         redisOk ? 'connected' : 'disabled',
    },
    capacity: {
      variants_in_db: variantCount,
      ai_cache_size:  aiCacheCount,
      database_engine: clickhouseOk ? 'ClickHouse (10-20x faster)' : 'PostgreSQL',
    },
  });
});

export default router;
