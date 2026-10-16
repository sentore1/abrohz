// Simple check for why variants show "Analysis unavailable"
require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.PG_HOST || 'localhost',
  port: process.env.PG_PORT || 5433,
  database: process.env.PG_DATABASE || 'postgres',
  user: process.env.PG_USER || 'postgres',
  password: process.env.PG_PASSWORD || ''
});

async function diagnose() {
  console.log('\n🔍 DIAGNOSING "Analysis unavailable" ISSUE\n');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  // Check Groq API Key
  console.log('1️⃣  GROQ API KEY STATUS:');
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    console.log(`   ✅ Configured: ${groqKey.substring(0, 15)}...${groqKey.substring(groqKey.length - 5)}`);
  } else {
    console.log('   ❌ NOT CONFIGURED');
    console.log('   ⚠️  This is the problem! Without Groq key, novel variants cannot be analyzed!');
  }
  
  // Check database schema
  console.log('\n2️⃣  DATABASE SCHEMA CHECK:');
  try {
    const schema = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'variant_lookup'
      ORDER BY ordinal_position
    `);
    
    console.log(`   ✅ variant_lookup table exists with ${schema.rows.length} columns`);
    const colNames = schema.rows.map(r => r.column_name).join(', ');
    console.log(`   Columns: ${colNames}`);
  } catch (err) {
    console.log(`   ❌ Error: ${err.message}`);
  }
  
  // Check if test rsIDs exist in DB
  console.log('\n3️⃣  TEST VARIANT LOOKUP (rs633-rs640):');
  const testRsids = [633, 634, 635, 636, 637, 638, 639, 640];
  
  try {
    const result = await pool.query(`
      SELECT rsid_num, gene_symbol, ai_summary
      FROM variant_lookup
      WHERE rsid_num = ANY($1::bigint[])
    `, [testRsids]);
    
    if (result.rows.length === 0) {
      console.log('   ❌ NONE of these variants found in database');
      console.log('   → These are NOVEL variants that need Groq AI analysis');
    } else {
      console.log(`   ✅ Found ${result.rows.length}/${testRsids.length} variants in database`);
      result.rows.forEach(row => {
        console.log(`      rs${row.rsid_num}: ${row.gene_symbol || 'No gene'}`);
      });
    }
  } catch (err) {
    console.log(`   ❌ Error: ${err.message}`);
  }
  
  // Check database statistics
  console.log('\n4️⃣  DATABASE COVERAGE:');
  try {
    const stats = await pool.query(`
      SELECT 
        COUNT(*) as total,
        MIN(rsid_num) as min_rsid,
        MAX(rsid_num) as max_rsid
      FROM variant_lookup
    `);
    
    const row = stats.rows[0];
    console.log(`   Total variants in DB: ${parseInt(row.total).toLocaleString()}`);
    console.log(`   rsID range: rs${row.min_rsid} to rs${row.max_rsid}`);
    
    // Check if test range is outside DB range
    const testMin = Math.min(...testRsids);
    const testMax = Math.max(...testRsids);
    
    if (testMin < parseInt(row.min_rsid)) {
      console.log(`   ⚠️  Test rsIDs (rs${testMin}-rs${testMax}) are BELOW database range!`);
      console.log(`   → These early rsIDs are not in ClinVar database`);
    }
  } catch (err) {
    console.log(`   ❌ Error: ${err.message}`);
  }
  
  // Check AI cache
  console.log('\n5️⃣  AI ANALYSIS CACHE:');
  try {
    const cache = await pool.query(`
      SELECT COUNT(*) as count, 
             COUNT(DISTINCT model_used) as models
      FROM ai_variant_cache
    `);
    console.log(`   ✅ ${cache.rows[0].count} variants cached from previous AI analysis`);
    console.log(`   Models used: ${cache.rows[0].models}`);
  } catch (err) {
    console.log(`   ⚠️  Cache table doesn't exist yet (${err.message})`);
  }
  
  // Final diagnosis
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('📋 DIAGNOSIS SUMMARY:');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  if (!groqKey) {
    console.log('❌ PRIMARY ISSUE: GROQ_API_KEY not loaded from .env file\n');
    console.log('SOLUTIONS:');
    console.log('1. Check if contabo-api/.env file exists and has GROQ_API_KEY');
    console.log('2. Restart the contabo-api server (it loads .env on startup)');
    console.log('3. Verify the API key is valid at https://console.groq.com/keys\n');
    console.log('Current status:');
    console.log('- Variants in ClinVar DB → Work fine ✅');
    console.log('- Novel variants → Show "Analysis unavailable" ❌');
    console.log('- After fixing: Novel variants will be analyzed by Groq AI ✅');
  } else {
    console.log('✅ Groq API key is configured');
    console.log('\nPossible reasons for "Analysis unavailable":');
    console.log('1. Variants not in ClinVar database (early rsIDs like rs1-rs1000)');
    console.log('2. Groq API rate limit reached (max 500 novel variants per request)');
    console.log('3. Groq API temporary error (network, timeout)');
    console.log('4. These specific rsIDs truly have no available information');
  }
  
  console.log('\n');
  await pool.end();
}

diagnose().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
