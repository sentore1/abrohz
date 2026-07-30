/**
 * Migration Script: PostgreSQL → ClickHouse
 * 
 * This script copies all variants from PostgreSQL to ClickHouse
 * for 20-120x faster query performance.
 * 
 * Expected time: 30-60 minutes for 28M variants
 */

const { Pool } = require('pg');
const http = require('http');

// PostgreSQL connection
const pgPool = new Pool({
  host: 'localhost',
  port: 5433,
  database: 'variant_db',
  user: 'postgres',
  password: 'MrAnonymous29++' // Update if your password is different
});

// Configuration
const BATCH_SIZE = 50000; // Process 50K variants at a time
const CLICKHOUSE_HOST = 'localhost';
const CLICKHOUSE_PORT = 8123;

let totalMigrated = 0;
let startTime = Date.now();

console.log('╔════════════════════════════════════════════════════════╗');
console.log('║  PostgreSQL → ClickHouse Migration                     ║');
console.log('║  Expected time: 30-60 minutes for 28M variants         ║');
console.log('╚════════════════════════════════════════════════════════╝\n');

async function getPostgreSQLCount() {
  const result = await pgPool.query('SELECT COUNT(*) FROM variant_lookup');
  return parseInt(result.rows[0].count);
}

async function insertToClickHouse(rows) {
  return new Promise((resolve, reject) => {
    // Convert to NDJSON format
    const ndjson = rows.map(row => JSON.stringify({
      rsid_num: Number(row.rsid_num),
      chromosome: row.chromosome || '',
      position: Number(row.position) || 0,
      ref_allele: row.ref_allele || '',
      alt_allele: row.alt_allele || '',
      gene_symbol: row.gene_symbol || '',
      clinical_significance: row.clinical_significance || '',
      risk_level: row.risk_level || '',
      primary_condition: row.primary_condition || '',
      allele_frequency: parseFloat(row.allele_frequency) || 0,
      drug_response: row.drug_response || '',
      ai_summary: row.ai_summary || '',
      ai_categories: row.ai_categories || []
    })).join('\n');

    const req = http.request({
      hostname: CLICKHOUSE_HOST,
      port: CLICKHOUSE_PORT,
      path: '/?query=' + encodeURIComponent('INSERT INTO variant_db.variant_lookup_fast FORMAT JSONEachRow'),
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        if (res.statusCode === 200) {
          resolve();
        } else {
          reject(new Error(`ClickHouse error: ${res.statusCode} - ${data}`));
        }
      });
    });

    req.on('error', reject);
    req.write(ndjson);
    req.end();
  });
}

async function migrate() {
  try {
    // Check total count
    const totalCount = await getPostgreSQLCount();
    console.log(`📊 Total variants in PostgreSQL: ${totalCount.toLocaleString()}\n`);
    
    let offset = 0;

    while (true) {
      const result = await pgPool.query(`
        SELECT 
          v.rsid_num,
          v.chromosome,
          v.position,
          COALESCE(v.ref_allele, '') as ref_allele,
          COALESCE(v.alt_allele, '') as alt_allele,
          COALESCE(v.gene_symbol, '') as gene_symbol,
          COALESCE(st.label, '') as clinical_significance,
          COALESCE(rl.label, '') as risk_level,
          COALESCE(v.primary_condition, '') as primary_condition,
          ROUND(COALESCE(v.allele_freq_int, 0) * 0.0001, 6) as allele_frequency,
          COALESCE(v.drug_response, '') as drug_response,
          COALESCE(v.ai_summary, '') as ai_summary,
          COALESCE(v.ai_categories, ARRAY[]::text[]) as ai_categories
        FROM variant_lookup v
        LEFT JOIN significance_types st ON st.id = v.significance_id
        LEFT JOIN risk_levels rl ON rl.id = v.risk_id
        ORDER BY v.rsid_num
        LIMIT $1 OFFSET $2
      `, [BATCH_SIZE, offset]);

      if (result.rows.length === 0) break;

      // Insert into ClickHouse
      await insertToClickHouse(result.rows);

      totalMigrated += result.rows.length;
      offset += BATCH_SIZE;

      // Progress update
      const percentage = Math.round((totalMigrated / totalCount) * 100);
      const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
      const rate = Math.round(totalMigrated / (elapsed / 60));
      const eta = Math.round((totalCount - totalMigrated) / rate);
      
      process.stdout.write(`\r✓ Migrated: ${totalMigrated.toLocaleString()} / ${totalCount.toLocaleString()} (${percentage}%) | ${rate.toLocaleString()}/min | ETA: ${eta}min`);

      // Small delay to avoid overwhelming the system
      await new Promise(resolve => setTimeout(resolve, 50));
    }

    const totalTime = ((Date.now() - startTime) / 1000 / 60).toFixed(1);
    
    console.log('\n\n╔════════════════════════════════════════════════════════╗');
    console.log('║  ✅ Migration Complete!                                ║');
    console.log('╚════════════════════════════════════════════════════════╝');
    console.log(`\n📊 Summary:`);
    console.log(`   Total variants migrated: ${totalMigrated.toLocaleString()}`);
    console.log(`   Time taken: ${totalTime} minutes`);
    console.log(`   Average rate: ${Math.round(totalMigrated / totalTime).toLocaleString()} variants/min`);
    console.log(`\n🚀 ClickHouse is ready! Your queries will be 20-120x faster!\n`);

  } catch (err) {
    console.error('\n\n❌ Migration failed:', err.message);
    console.error('\nTroubleshooting:');
    console.error('  1. Make sure ClickHouse is running: docker ps');
    console.error('  2. Check PostgreSQL is accessible: psql -U postgres -p 5433 -d variant_db');
    console.error('  3. Verify setup-clickhouse.sql was run');
    process.exit(1);
  } finally {
    await pgPool.end();
  }
}

// Run migration
migrate();
