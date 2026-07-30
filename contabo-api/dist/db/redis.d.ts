declare let redis: any;
export declare function cacheGet(key: string): Promise<string | null>;
export declare function cacheSet(key: string, value: string, ttlSeconds?: number): Promise<void>;
export declare function cacheMGet(keys: string[]): Promise<(string | null)[]>;
export declare function checkRedisConnection(): Promise<boolean>;
export default redis;
//# sourceMappingURL=redis.d.ts.map