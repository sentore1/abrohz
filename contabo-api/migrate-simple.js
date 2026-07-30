/**
 * Simple PostgreSQL → ClickHouse Migration
 * Skips problematic JSON fields
 */

const { Pool } = require('pg');
const { createClient } = require('@clickhouse/client');
// Don't load .env - use hardcoded values

// PostgreSQL connection
const pgPool = new Pool({
  host: 'localhost',
  port: 5433,
  database: 'variants',
  user: 'postgres',
  password: '',
});

// ClickHouse connection
const clickhouse = createClient({
  url: 'http://localhost:8123',
  username: 'default',
  password: 'clickhouse123',
  database: 'variant_db',
  request_timeout: 300000,
  clickhouse_settings: {
    send_progress_in_http_headers: 1,
    http_headers_progress_interval_ms: '5000'
  }
});

async function migrate() {
  console.log('🚀 Starting PostgreSQL → ClickHouse migration...\n');
  
  const startTime = Date.now();
  
  try {
    // Step 1: Check PostgreSQL connection
    console.log('📊 Checking PostgreSQL...');
    const countResult = await pgPool.query('SELECT COUNT(*) as total FROM variant_lookup');
    const totalVariants = parseInt(countResult.rows[0].total);
    console.log(`✅ PostgreSQL connected: ${totalVariants.toLocaleString()} variants found\n`);
    
    // Step 2: Check ClickHouse connection
    console.log('📊 Checking ClickHouse...');
    await clickhouse.query({ query: 'SELECT 1' });
    console.log('✅ ClickHouse connected\n');
    
    // Step 3: Clear existing data
    console.log('🗑️  Clearing existing ClickHouse data...');
    await clickhouse.command({ query: 'TRUNCATE TABLE IF EXISTS variant_lookup' });
    console.log('✅ ClickHouse table cleared\n');
    
    // Step 4: Migrate in batches
    const BATCH_SIZE = 100000;
    let offset = 0;
    let totalMigrated = 0;
    let batchNum = 1;
    
    console.log(`📦 Starting migration in batches of ${BATCH_SIZE.toLocaleString()} variants...\n`);
    
    while (true) {
      const batchStart = Date.now();
      
      console.log(`[Batch ${batchNum}] Fetching variants ${offset.toLocaleString()} - ${(offset + BATCH_SIZE).toLocaleString()}...`);
      
      // Ultra-simple query - only basic columns
      const result = await pgPool.query(`
        SELECT 
          rsid_num,
          COALESCE(rsid_prefix, 'rs') as rsid_prefix,
          COALESCE(chromosome, '') as chromosome,
          COALESCE(position, 0) as position,
          COALESCE(ref_allele, '') as ref_allele,
          COALESCE(alt_allele, '') as alt_allele,
          COALESCE(gene_symbol, '') as gene_symbol,
          COALESCE(primary_condition, '') as primary_condition,
          COALESCE(allele_freq_int, 0) * 0.0001 as allele_frequency,
          COALESCE(drug_response, '') as drug_response,
          significance_id,
          risk_id
        FROM variant_lookup
        ORDER BY rsid_num
        LIMIT $1 OFFSET $2
      `, [BATCH_SIZE, offset]);
      
      if (result.rows.length === 0) {
        console.log('\n✅ No more data to migrate\n');
        break;
      }
      
      // Map significance and risk IDs to labels
      const sigMap = {1: 'Pathogenic', 2: 'Likely pathogenic', 3: 'Uncertain significance', 4: 'Likely benign', 5: 'Benign', 6: 'Drug response', 7: 'Other'};
      const riskMap = {1: 'High', 2: 'Medium', 3: 'Low', 4: 'Unknown'};
      
      // Transform data for ClickHouse
      const values = result.rows.map(row => ({
        rsid_num: row.rsid_num,
        rsid_prefix: row.rsid_prefix,
        chromosome: row.chromosome,
        position: row.position,
        ref_allele: row.ref_allele,
        alt_allele: row.alt_allele,
        gene_symbol: row.gene_symbol,
        clinical_significance: sigMap[row.significance_id] || 'Unknown',
        risk_level: riskMap[row.risk_id] || 'Unknown',
        primary_condition: row.primary_condition,
        allele_frequency: parseFloat(row.allele_frequency) || 0,
        drug_response: row.drug_response,
        ai_summary: '',  // Skip for now
        ai_categories: [],
        source: 'postgres_migration'
      }));
      
      console.log(`[Batch ${batchNum}] Inserting ${values.length.toLocaleString()} variants into ClickHouse...`);
      
      await clickhouse.insert({
        table: 'variant_lookup',
        values: values,
        format: 'JSONEachRow',
      });
      
      totalMigrated += values.length;
      const batchDuration = ((Date.now() - batchStart) / 1000).toFixed(2);
      const percentComplete = ((totalMigrated / totalVariants) * 100).toFixed(1);
      const rate = Math.round(values.length / parseFloat(batchDuration));
      
      console.log(`[Batch ${batchNum}] ✅ Complete in ${batchDuration}s (${rate.toLocaleString()} variants/sec)`);
      console.log(`[Progress] ${totalMigrated.toLocaleString()} / ${totalVariants.toLocaleString()} (${percentComplete}%)\n`);
      
      offset += BATCH_SIZE;
      batchNum++;
      
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    // Step 5: Verify
    console.log('🔍 Verifying migration...');
    const chCountResult = await clickhouse.query({
      query: 'SELECT count() as total FROM variant_lookup',
      format: 'JSONEachRow'
    });
    const chData = await chCountResult.json();
    const clickhouseTotal = chData[0].total;
    
    console.log(`\n✅ PostgreSQL: ${totalVariants.toLocaleString()} variants`);
    console.log(`✅ ClickHouse: ${clickhouseTotal.toLocaleString()} variants`);
    
    if (clickhouseTotal === totalVariants) {
      console.log('✅ Migration verified - counts match!\n');
    } else {
      console.log(`⚠️  Warning: Count mismatch (difference: ${Math.abs(clickhouseTotal - totalVariants)})\n`);
    }
    
    const totalDuration = ((Date.now() - startTime) / 1000 / 60).toFixed(2);
    
    console.log('═══════════════════════════════════════════════════════');
    console.log('🎉 MIGRATION COMPLETE!');
    console.log('═══════════════════════════════════════════════════════');
    console.log(`Total variants migrated: ${totalMigrated.toLocaleString()}`);
    console.log(`Total time: ${totalDuration} minutes`);
    console.log(`Average rate: ${Math.round(totalMigrated / (parseFloat(totalDuration) * 60)).toLocaleString()} variants/sec`);
    console.log('═══════════════════════════════════════════════════════\n');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  } finally {
    await pgPool.end();
    await clickhouse.close();
  }
}

migrate().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
