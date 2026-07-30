import dotenv from 'dotenv';

dotenv.config();

// Redis is optional — if disabled, all caching is skipped gracefully
const REDIS_ENABLED = process.env.REDIS_ENABLED === 'true';

let redis: any = null;

if (REDIS_ENABLED) {
  try {
    const Redis = require('ioredis');
    redis = new Redis({
      host:     process.env.REDIS_HOST     || 'localhost',
      port:     parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD || undefined,
      retryStrategy: (times: number) => Math.min(times * 50, 2000),
      lazyConnect: true,
    });

    redis.on('error', (err: Error) => {
      console.warn('Redis error (non-fatal):', err.message);
    });

    console.log('Redis cache enabled');
  } catch {
    console.warn('Redis not available — running without cache');
    redis = null;
  }
} else {
  console.log('Redis disabled — running without cache');
}

export async function cacheGet(key: string): Promise<string | null> {
  if (!redis) return null;
  try {
    return await redis.get(key);
  } catch {
    return null;
  }
}

export async function cacheSet(
  key: string,
  value: string,
  ttlSeconds: number = 86400 // 24 hours default
): Promise<void> {
  if (!redis) return;
  try {
    await redis.setex(key, ttlSeconds, value);
  } catch {
    // Cache errors are non-fatal
  }
}

export async function cacheMGet(keys: string[]): Promise<(string | null)[]> {
  if (!redis || keys.length === 0) return keys.map(() => null);
  try {
    return await redis.mget(...keys);
  } catch {
    return keys.map(() => null);
  }
}

export async function checkRedisConnection(): Promise<boolean> {
  if (!redis) return false;
  try {
    await redis.ping();
    return true;
  } catch {
    return false;
  }
}

export default redis;
