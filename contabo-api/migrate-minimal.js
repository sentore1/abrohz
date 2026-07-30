/**
 * Minimal PostgreSQL → ClickHouse Migration
 * Only migrates essential variant data
 */

const { Pool } = require('pg');
const { createClient } = require('@clickhouse/client');

const pgPool = new Pool({
  host: 'localhost',
  port: 5433,
  database: 'variants',
  user: 'postgres',
  password: '',
});

const clickhouse = createClient({
  url: 'http://localhost:8123',
  username: 'default',
  password: 'clickhouse123',
  database: 'variant_db',
  request_timeout: 300000,
});

async function migrate() {
  console.log('🚀 Minimal Migration: PostgreSQL → ClickHouse\n');
  
  const startTime = Date.now();
  
  try {
    const countResult = await pgPool.query('SELECT COUNT(*) FROM variant_lookup');
    const totalVariants = parseInt(countResult.rows[0].count);
    console.log(`📊 Total variants: ${totalVariants.toLocaleString()}\n`);
    
    await clickhouse.command({ query: 'TRUNCATE TABLE IF EXISTS variant_lookup' });
    
    const BATCH_SIZE = 100000;
    let offset = 0;
    let totalMigrated = 0;
    let batchNum = 1;
    
    while (true) {
      const batchStart = Date.now();
      
      console.log(`[Batch ${batchNum}] Fetching ${offset.toLocaleString()}-${(offset + BATCH_SIZE).toLocaleString()}...`);
      
      // Absolutely minimal query - only essential fields, cast all to text first
      const result = await pgPool.query(`
        SELECT 
          rsid_num::text,
          rsid_prefix::text,
          chromosome::text,
          position::text,
          ref_allele::text,
          alt_allele::text,
          gene_symbol::text,
          primary_condition::text,
          allele_freq_int::text,
          drug_response::text,
          significance_id::text,
          risk_id::text
        FROM variant_lookup
        ORDER BY rsid_num
        LIMIT $1 OFFSET $2
      `, [BATCH_SIZE, offset]);
      
      if (result.rows.length === 0) {
        console.log('\n✅ Migration complete\n');
        break;
      }
      
      const sigMap = {1: 'Pathogenic', 2: 'Likely pathogenic', 3: 'Uncertain significance', 4: 'Likely benign', 5: 'Benign', 6: 'Drug response', 7: 'Other'};
      const riskMap = {1: 'High', 2: 'Medium', 3: 'Low', 4: 'Unknown'};
      
      const values = result.rows.map(row => ({
        rsid_num: parseInt(row.rsid_num) || 0,
        rsid_prefix: row.rsid_prefix || 'rs',
        chromosome: row.chromosome || '',
        position: parseInt(row.position) || 0,
        ref_allele: row.ref_allele || '',
        alt_allele: row.alt_allele || '',
        gene_symbol: row.gene_symbol || '',
        clinical_significance: sigMap[parseInt(row.significance_id)] || 'Unknown',
        risk_level: riskMap[parseInt(row.risk_id)] || 'Unknown',
        primary_condition: row.primary_condition || '',
        allele_frequency: (parseInt(row.allele_freq_int) || 0) * 0.0001,
        drug_response: row.drug_response || '',
        ai_summary: '',
        ai_categories: [],
        source: 'postgres_migration'
      }));
      
      await clickhouse.insert({
        table: 'variant_lookup',
        values: values,
        format: 'JSONEachRow',
      });
      
      totalMigrated += values.length;
      const duration = ((Date.now() - batchStart) / 1000).toFixed(1);
      const rate = Math.round(values.length / parseFloat(duration));
      const percent = ((totalMigrated / totalVariants) * 100).toFixed(1);
      
      console.log(`[Batch ${batchNum}] ✅ ${values.length.toLocaleString()} variants in ${duration}s (${rate.toLocaleString()}/s) - ${percent}% complete\n`);
      
      offset += BATCH_SIZE;
      batchNum++;
      
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    const chCountResult = await clickhouse.query({
      query: 'SELECT count() as total FROM variant_lookup',
      format: 'JSONEachRow'
    });
    const chData = await chCountResult.json();
    
    const totalTime = ((Date.now() - startTime) / 1000 / 60).toFixed(1);
    
    console.log('═══════════════════════════════════════');
    console.log('🎉 MIGRATION COMPLETE!');
    console.log('═══════════════════════════════════════');
    console.log(`PostgreSQL:  ${totalVariants.toLocaleString()} variants`);
    console.log(`ClickHouse:  ${chData[0].total.toLocaleString()} variants`);
    console.log(`Time:        ${totalTime} minutes`);
    console.log(`Rate:        ${Math.round(totalMigrated / (parseFloat(totalTime) * 60)).toLocaleString()} variants/sec`);
    console.log('═══════════════════════════════════════\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error);
  } finally {
    await pgPool.end();
    await clickhouse.close();
  }
}

migrate();
