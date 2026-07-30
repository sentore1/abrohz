"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkConnection = exports.getClient = exports.query = void 0;
const pg_1 = require("pg");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
// Connection pool — shared across all requests
const pool = new pg_1.Pool({
    host: process.env.PG_HOST || 'localhost',
    port: parseInt(process.env.PG_PORT || '5432'),
    database: process.env.PG_DATABASE || 'variants',
    user: process.env.PG_USER || 'postgres',
    password: process.env.PG_PASSWORD || '',
    max: parseInt(process.env.PG_MAX_CONNECTIONS || '30'), // Increased from 20 to 30
    min: 10, // Keep 10 connections warm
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
async function query(sql, params) {
    const start = Date.now();
    const result = await pool.query(sql, params);
    const duration = Date.now() - start;
    if (duration > 100) {
        console.warn(`Slow query (${duration}ms): ${sql.substring(0, 80)}...`);
    }
    return result.rows;
}
exports.query = query;
async function getClient() {
    return pool.connect();
}
exports.getClient = getClient;
async function checkConnection() {
    try {
        await pool.query('SELECT 1');
        return true;
    }
    catch {
        return false;
    }
}
exports.checkConnection = checkConnection;
exports.default = pool;
//# sourceMappingURL=postgres.js.map