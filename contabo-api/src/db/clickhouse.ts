import { createClient, ClickHouseClient } from '@clickhouse/client';
import dotenv from 'dotenv';

dotenv.config();

let client: ClickHouseClient | null = null;

/**
 * Get or create ClickHouse client singleton
 */
export function getClickHouseClient(): ClickHouseClient {
  if (!client) {
    client = createClient({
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

/**
 * Query variants by rsID numbers (batch lookup)
 * This is the main function called during DNA analysis
 */
export async function queryVariantsBatch(rsidNums: bigint[]): Promise<any[]> {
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
    return data as any[];
  } catch (error) {
    console.error('ClickHouse query error:', error);
    throw error;
  }
}

/**
 * Query multiple batches of variants in parallel
 * This is optimized for large files (1M+ variants)
 * @param rsidBatches - Array of rsID batches to query in parallel
 * @returns Flattened array of all results
 */
export async function queryVariantsBatchParallel(rsidBatches: bigint[][]): Promise<any[]> {
  // Process all batches in parallel
  const results = await Promise.all(
    rsidBatches.map(batch => queryVariantsBatch(batch))
  );

  // Flatten results
  return results.flat();
}

/**
 * Query variants by gene symbol
 */
export async function queryVariantsByGene(geneSymbol: string, limit: number = 1000): Promise<any[]> {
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
    return data as any[];
  } catch (error) {
    console.error('ClickHouse gene query error:', error);
    throw error;
  }
}

/**
 * Get database statistics
 */
export async function getClickHouseStats() {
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

    const countData = (await countResult.json()) as any[];
    const sizeData = (await sizeResult.json()) as any[];

    return {
      total_variants: countData[0]?.total || 0,
      size_in_memory: sizeData[0]?.size || 'Unknown',
      size_on_disk: sizeData[0]?.size_on_disk || 'Unknown',
      database: 'ClickHouse',
    };
  } catch (error) {
    console.error('ClickHouse stats error:', error);
    return {
      total_variants: 0,
      size_in_memory: 'Error',
      size_on_disk: 'Error',
      database: 'ClickHouse',
    };
  }
}

/**
 * Check ClickHouse connection health
 */
export async function checkClickHouseConnection(): Promise<boolean> {
  try {
    const client = getClickHouseClient();
    const result = await client.query({
      query: 'SELECT 1',
      format: 'JSONEachRow',
    });
    await result.json();
    return true;
  } catch (error) {
    console.error('ClickHouse health check failed:', error);
    return false;
  }
}

/**
 * Close ClickHouse connection (call on server shutdown)
 */
export async function closeClickHouse() {
  if (client) {
    await client.close();
    client = null;
    console.log('✅ ClickHouse client closed');
  }
}
