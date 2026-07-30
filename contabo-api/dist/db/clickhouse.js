"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.closeClickHouse = exports.checkClickHouseConnection = exports.getClickHouseStats = exports.queryVariantsByGene = exports.queryVariantsBatchParallel = exports.queryVariantsBatch = exports.getClickHouseClient = void 0;
const client_1 = require("@clickhouse/client");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
let client = null;
/**
 * Get or create ClickHouse client singleton
 */
function getClickHouseClient() {
    if (!client) {
        client = (0, client_1.createClient)({
            url: process.env.CLICKHOUSE_HOST || 'http://localhost:8123',
            username: process.env.CLICKHOUSE_USER || 'default',
            password: process.env.CLICKHOUSE_PASSWORD || 'clickhouse123',
            database: 'variant_db',
            request_timeout: 300000, // 5 minutes for large queries
            max_open_connections: 10,
            compression: {
                request: true,
                response: true,
            },
            clickhouse_settings: {
                send_progress_in_http_headers: 1,
                http_headers_progress_interval_ms: '5000'
            }
        });
        console.log('✅ ClickHouse client initialized');
    }
    return client;
}
exports.getClickHouseClient = getClickHouseClient;
/**
 * Query variants by rsID numbers (batch lookup)
 * This is the main function called during DNA analysis
 */
async function queryVariantsBatch(rsidNums) {
    const client = getClickHouseClient();
    // Convert BigInt to Number (ClickHouse uses UInt64)
    const nums = rsidNums.map((n) => Number(n));
    try {
        const resultSet = await client.query({
            query: `
        SELECT 
          concat('rs', toString(rsid_num)) AS rsid,
          chromosome,
          position,
          ref_allele,
          alt_allele,
          gene_symbol,
          clinical_significance,
          risk_level,
          primary_condition,
          allele_frequency,
          drug_response,
          ai_summary,
          ai_categories
        FROM variant_lookup
        WHERE rsid_num IN ({rsids:Array(UInt64)})
      `,
            query_params: {
                rsids: nums,
            },
            format: 'JSONEachRow',
        });
        const data = await resultSet.json();
        return data;
    }
    catch (error) {
        console.error('ClickHouse query error:', error);
        throw error;
    }
}
exports.queryVariantsBatch = queryVariantsBatch;
/**
 * Query multiple batches of variants in parallel
 * This is optimized for large files (1M+ variants)
 * @param rsidBatches - Array of rsID batches to query in parallel
 * @returns Flattened array of all results
 */
async function queryVariantsBatchParallel(rsidBatches) {
    // Process all batches in parallel
    const results = await Promise.all(rsidBatches.map(batch => queryVariantsBatch(batch)));
    // Flatten results
    return results.flat();
}
exports.queryVariantsBatchParallel = queryVariantsBatchParallel;
/**
 * Query variants by gene symbol
 */
async function queryVariantsByGene(geneSymbol, limit = 1000) {
    const client = getClickHouseClient();
    try {
        const resultSet = await client.query({
            query: `
        SELECT 
          concat('rs', toString(rsid_num)) AS rsid,
          chromosome,
          position,
          clinical_significance,
          risk_level,
          primary_condition,
          allele_frequency
        FROM variant_lookup
        WHERE upper(gene_symbol) = upper({gene:String})
        ORDER BY position
        LIMIT {limit:UInt32}
      `,
            query_params: {
                gene: geneSymbol,
                limit: limit,
            },
            format: 'JSONEachRow',
        });
        const data = await resultSet.json();
        return data;
    }
    catch (error) {
        console.error('ClickHouse gene query error:', error);
        throw error;
    }
}
exports.queryVariantsByGene = queryVariantsByGene;
/**
 * Get database statistics
 */
async function getClickHouseStats() {
    const client = getClickHouseClient();
    try {
        const countResult = await client.query({
            query: 'SELECT count() as total FROM variant_lookup',
            format: 'JSONEachRow',
        });
        const sizeResult = await client.query({
            query: `
        SELECT 
          formatReadableSize(sum(bytes)) as size,
          formatReadableSize(sum(bytes_on_disk)) as size_on_disk
        FROM system.parts
        WHERE database = 'variant_db' AND table = 'variant_lookup' AND active
      `,
            format: 'JSONEachRow',
        });
        const countData = (await countResult.json());
        const sizeData = (await sizeResult.json());
        return {
            total_variants: countData[0]?.total || 0,
            size_in_memory: sizeData[0]?.size || 'Unknown',
            size_on_disk: sizeData[0]?.size_on_disk || 'Unknown',
            database: 'ClickHouse',
        };
    }
    catch (error) {
        console.error('ClickHouse stats error:', error);
        return {
            total_variants: 0,
            size_in_memory: 'Error',
            size_on_disk: 'Error',
            database: 'ClickHouse',
        };
    }
}
exports.getClickHouseStats = getClickHouseStats;
/**
 * Check ClickHouse connection health
 */
async function checkClickHouseConnection() {
    try {
        const client = getClickHouseClient();
        const result = await client.query({
            query: 'SELECT 1',
            format: 'JSONEachRow',
        });
        await result.json();
        return true;
    }
    catch (error) {
        console.error('ClickHouse health check failed:', error);
        return false;
    }
}
exports.checkClickHouseConnection = checkClickHouseConnection;
/**
 * Close ClickHouse connection (call on server shutdown)
 */
async function closeClickHouse() {
    if (client) {
        await client.close();
        client = null;
        console.log('✅ ClickHouse client closed');
    }
}
exports.closeClickHouse = closeClickHouse;
//# sourceMappingURL=clickhouse.js.map