/**
 * Migrate variant data from PostgreSQL to ClickHouse
 * Run: node migrate-to-clickhouse.js
 */

const { Pool } = require('pg');
const { createClient } = require('@clickhouse/client');
require('dotenv').config();

// PostgreSQL connection
const pgPool = new Pool({
  host: process.env.PG_HOST || 'localhost',
  port: parseInt(process.env.PG_PORT || '5433'),
  database: process.env.PG_DATABASE || 'variant_db',
  user: process.env.PG_USER || 'postgres',
  password: process.env.PG_PASSWORD || '',
});

// ClickHouse connection
const clickhouse = createClient({
  url: process.env.CLICKHOUSE_HOST || 'http://localhost:8123',
  username: 'default',
  password: process.env.CLICKHOUSE_PASSWORD || 'clickhouse123',
  database: 'variant_db',
  request_timeout: 300000, // 5 minutes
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
    const chStats = await clickhouse.query({ query: 'SELECT 1' });
    console.log('✅ ClickHouse connected\n');
    
    // Step 3: Clear existing data (optional)
    console.log('🗑️  Clearing existing ClickHouse data...');
    await clickhouse.command({ query: 'TRUNCATE TABLE IF EXISTS variant_lookup' });
    console.log('✅ ClickHouse table cleared\n');
    
    // Step 4: Migrate in batches
    const BATCH_SIZE = 100000; // 100K variants per batch
    let offset = 0;
    let totalMigrated = 0;
    let batchNum = 1;
    
    console.log(`📦 Starting migration in batches of ${BATCH_SIZE.toLocaleString()} variants...\n`);
    
    while (true) {
      const batchStart = Date.now();
      
      // Fetch batch from PostgreSQL
      console.log(`[Batch ${batchNum}] Fetching variants ${offset.toLocaleString()} - ${(offset + BATCH_SIZE).toLocaleString()}...`);
      
      const result = await pgPool.query(`
        SELECT 
          v.rsid_num,
          COALESCE(v.rsid_prefix, 'rs') as rsid_prefix,
          COALESCE(v.chromosome, '') as chromosome,
          COALESCE(v.position, 0) as position,
          COALESCE(v.ref_allele, '') as ref_allele,
          COALESCE(v.alt_allele, '') as alt_allele,
          COALESCE(v.gene_symbol, '') as gene_symbol,
          COALESCE(st.label, 'Unknown') as clinical_significance,
          COALESCE(rl.label, 'Unknown') as risk_level,
          COALESCE(v.primary_condition, '') as primary_condition,
          ROUND(COALESCE(v.allele_freq_int, 0) * 0.0001, 6) as allele_frequency,
          COALESCE(v.drug_response, '') as drug_response,
          COALESCE(v.ai_summary, '') as ai_summary
        FROM variant_lookup v
        LEFT JOIN significance_types st ON st.id = v.significance_id
        LEFT JOIN risk_levels rl ON rl.id = v.risk_id
        ORDER BY v.rsid_num
        LIMIT $1 OFFSET $2
      `, [BATCH_SIZE, offset]);
      
      if (result.rows.length === 0) {
        console.log('\n✅ No more data to migrate\n');
        break;
      }
      
      // Transform data for ClickHouse
      const values = result.rows.map(row => ({
        rsid_num: row.rsid_num,
        rsid_prefix: row.rsid_prefix,
        chromosome: row.chromosome,
        position: row.position,
        ref_allele: row.ref_allele,
        alt_allele: row.alt_allele,
        gene_symbol: row.gene_symbol,
        clinical_significance: row.clinical_significance,
        risk_level: row.risk_level,
        primary_condition: row.primary_condition,
        allele_frequency: parseFloat(row.allele_frequency) || 0,
        drug_response: row.drug_response,
        ai_summary: row.ai_summary,
        ai_categories: [], // Empty array for now
        source: 'postgres_migration'
      }));
      
      // Insert into ClickHouse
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
      
      // Small delay to avoid overwhelming the system
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    // Step 5: Verify migration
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
    
    // Step 6: Optimize table
    console.log('⚡ Optimizing ClickHouse table...');
    await clickhouse.command({ query: 'OPTIMIZE TABLE variant_lookup FINAL' });
    console.log('✅ Table optimized\n');
    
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

// Run migration
migrate().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
