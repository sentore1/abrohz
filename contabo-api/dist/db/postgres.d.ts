import { Pool, PoolClient } from 'pg';
declare const pool: Pool;
export declare function query<T = any>(sql: string, params?: any[]): Promise<T[]>;
export declare function getClient(): Promise<PoolClient>;
export declare function checkConnection(): Promise<boolean>;
export default pool;
//# sourceMappingURL=postgres.d.ts.map