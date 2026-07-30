import { Pool, PoolClient } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

// Connection pool — shared across all requests
const pool = new Pool({
  host:     process.env.PG_HOST     || 'localhost',
  port:     parseInt(process.env.PG_PORT || '5432'),
  database: process.env.PG_DATABASE || 'variants',
  user:     process.env.PG_USER     || 'postgres',
  password: process.env.PG_PASSWORD || '',
  max:      parseInt(process.env.PG_MAX_CONNECTIONS || '30'), // Increased from 20 to 30
  min:      10, // Keep 10 connections warm
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 60000,
  query_timeout: 120000,
  statement_timeout: 120000,
  // Connection pool optimization
  allowExitOnIdle: false,
});

pool.on('error', (err) => {
  console.error('PostgreSQL pool error:', err);
});

export async function query<T = any>(
  sql: string,
  params?: any[]
): Promise<T[]> {
  const start = Date.now();
  const result = await pool.query(sql, params);
  const duration = Date.now() - start;
  if (duration > 100) {
    console.warn(`Slow query (${duration}ms): ${sql.substring(0, 80)}...`);
  }
  return result.rows as T[];
}

export async function getClient(): Promise<PoolClient> {
  return pool.connect();
}

export async function checkConnection(): Promise<boolean> {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

export default pool;
