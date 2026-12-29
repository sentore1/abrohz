"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkRedisConnection = exports.cacheMGet = exports.cacheSet = exports.cacheGet = void 0;
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// Redis is optional   if disabled, all caching is skipped gracefully
const REDIS_ENABLED = process.env.REDIS_ENABLED === 'true';
let redis = null;
if (REDIS_ENABLED) {
    try {
        const Redis = require('ioredis');
        redis = new Redis({
            host: process.env.REDIS_HOST || 'localhost',
            port: parseInt(process.env.REDIS_PORT || '6379'),
            password: process.env.REDIS_PASSWORD || undefined,
            retryStrategy: (times) => Math.min(times * 50, 2000),
            lazyConnect: true,
        });
        redis.on('error', (err) => {
            console.warn('Redis error (non-fatal):', err.message);
        });
        console.log('Redis cache enabled');
    }
    catch {
        console.warn('Redis not available   running without cache');
        redis = null;
    }
}
else {
    console.log('Redis disabled   running without cache');
}
async function cacheGet(key) {
    if (!redis)
        return null;
    try {
        return await redis.get(key);
    }
    catch {
        return null;
    }
}
exports.cacheGet = cacheGet;
async function cacheSet(key, value, ttlSeconds = 86400 // 24 hours default
) {
    if (!redis)
        return;
    try {
        await redis.setex(key, ttlSeconds, value);
    }
    catch {
        // Cache errors are non-fatal
    }
}
exports.cacheSet = cacheSet;
async function cacheMGet(keys) {
    if (!redis || keys.length === 0)
        return keys.map(() => null);
    try {
        return await redis.mget(...keys);
    }
    catch {
        return keys.map(() => null);
    }
}
exports.cacheMGet = cacheMGet;
async function checkRedisConnection() {
    if (!redis)
        return false;
    try {
        await redis.ping();
        return true;
    }
    catch {
        return false;
    }
}
exports.checkRedisConnection = checkRedisConnection;
exports.default = redis;
//# sourceMappingURL=redis.js.map