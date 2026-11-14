/**
 * ClickHouse RNA client
 * Handles writing and querying gene expression data at scale.
 */
import { getClickHouseClient } from './clickhouse';

export interface RnaExpressionRow {
  user_id:         string;
  sample_id:       string;
  analysis_id:     string;
  gene_id:         string;
  gene_name:       string;
  chromosome:      string;
  tpm:             number | null;
  fpkm:            number | null;
  raw_count:       number | null;
  fold_change:     number | null;
  expression_level: string;
  tissue_type:     string;
  upload_date:     string;
  analysis_date:   string;
}

/**
 * Batch-insert expression rows into ClickHouse
 */
export async function insertRnaExpression(rows: RnaExpressionRow[]): Promise<void> {
  if (rows.length === 0) return;
  const client = getClickHouseClient();

  await client.insert({
    table: 'rna_expression',
    values: rows,
    format: 'JSONEachRow',
  });

  console.log(`[ClickHouse RNA] Inserted ${rows.length} expression rows`);
}

/**
 * Get all expression rows for a user's latest analysis
 */
export async function getUserRnaExpression(userId: string, analysisId: string): Promise<any[]> {
  const client = getClickHouseClient();

  const resultSet = await client.query({
    query: `
      SELECT gene_id, gene_name, tpm, fpkm, raw_count, fold_change, expression_level, tissue_type
      FROM rna_expression
      WHERE user_id = {userId:String} AND analysis_id = {analysisId:String}
      ORDER BY expression_level, tpm DESC
    `,
    query_params: { userId, analysisId },
    format: 'JSONEachRow',
  });

  return await resultSet.json();
}

/**
 * Get per-user expression summary (up/down/silenced/normal counts)
 * Uses the materialized view for O(1) lookup.
 */
export async function getUserRnaSummary(userId: string): Promise<any[]> {
  const client = getClickHouseClient();

  const resultSet = await client.query({
    query: `
      SELECT expression_level, sum(gene_count) AS total
      FROM rna_user_summary_mv
      WHERE user_id = {userId:String}
      GROUP BY expression_level
    `,
    query_params: { userId },
    format: 'JSONEachRow',
  });

  return await resultSet.json();
}

/**
 * Get expression timeline for a specific gene across all of a user's uploads
 */
export async function getGeneExpressionTimeline(userId: string, geneId: string): Promise<any[]> {
  const client = getClickHouseClient();

  const resultSet = await client.query({
    query: `
      SELECT upload_date, tpm, fpkm, raw_count, expression_level, analysis_id
      FROM rna_expression
      WHERE user_id = {userId:String} AND gene_id = {geneId:String}
      ORDER BY upload_date
    `,
    query_params: { userId, geneId },
    format: 'JSONEachRow',
  });

  return await resultSet.json();
}

/**
 * Get population-level gene expression stats (across all users)
 */
export async function getPopulationGeneStats(geneId: string): Promise<any[]> {
  const client = getClickHouseClient();

  const resultSet = await client.query({
    query: `
      SELECT gene_name, expression_level, sum(user_count) AS total_users, avg(avg_tpm) AS avg_tpm
      FROM rna_population_genes_mv
      WHERE gene_id = {geneId:String}
      GROUP BY gene_name, expression_level
      ORDER BY total_users DESC
    `,
    query_params: { geneId },
    format: 'JSONEachRow',
  });

  return await resultSet.json();
}
