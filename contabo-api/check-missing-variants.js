// Check why certain variants show "Analysis unavailable"
// This helps diagnose if they're missing from DB or if Groq is failing

const { Pool } = require('pg');

const pool = new Pool({
  host: 'localhost',
  port: 5433,
  database: 'postgres',
  user: 'postgres',
  password: ''
});

async function checkVariants() {
  console.log('🔍 Checking Variant Coverage...\n');
  
  // Test the range that's showing "Analysis unavailable"
  const testRsids = [
    'rs633', 'rs634', 'rs635', 'rs636', 'rs637', 'rs638', 'rs639', 'rs640',
    'rs318', 'rs319', 'rs321', 'rs322', 'rs323', 'rs324', 'rs325'
  ];
  
  console.log('═══════════════════════════════════════════════════════════');
  console.log('📊 TESTING VARIANTS');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  for (const rsid of testRsids) {
    const rsidNum = rsid.replace('rs', '');
    
    try {
      const result = await pool.query(
        `SELECT rsid_num, gene_symbol, clinical_significance, primary_condition, ai_summary
         FROM variant_lookup
         WHERE rsid_num = $1`,
        [rsidNum]
      );
      
      if (result.rows.length > 0) {
        const row = result.rows[0];
        console.log(`✅ ${rsid}: FOUND in database`);
        console.log(`   Gene: ${row.gene_symbol || 'N/A'}`);
        console.log(`   Clinical Sig: ${row.clinical_significance || 'N/A'}`);
        console.log(`   Condition: ${row.primary_condition || 'N/A'}`);
        console.log(`   AI Summary: ${row.ai_summary ? 'Yes' : 'No'}`);
      } else {
        console.log(`❌ ${rsid}: NOT in database (Novel variant)`);
        console.log(`   → Should be sent to Groq AI for analysis`);
      }
      console.log('');
    } catch (err) {
      console.error(`⚠️  Error checking ${rsid}:`, err.message);
    }
  }
  
  // Check database statistics
  console.log('═══════════════════════════════════════════════════════════');
  console.log('📈 DATABASE STATISTICS');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  try {
    const stats = await pool.query(`
      SELECT 
        COUNT(*) as total_variants,
        COUNT(DISTINCT gene_symbol) as total_genes,
        COUNT(CASE WHEN clinical_significance IS NOT NULL THEN 1 END) as with_clinical_sig,
        COUNT(CASE WHEN primary_condition IS NOT NULL THEN 1 END) as with_conditions,
        COUNT(CASE WHEN ai_summary IS NOT NULL THEN 1 END) as with_ai_summary
      FROM variant_lookup
    `);
    
    const row = stats.rows[0];
    console.log(`Total Variants in DB: ${parseInt(row.total_variants).toLocaleString()}`);
    console.log(`Total Genes: ${parseInt(row.total_genes).toLocaleString()}`);
    console.log(`With Clinical Significance: ${parseInt(row.with_clinical_sig).toLocaleString()}`);
    console.log(`With Primary Conditions: ${parseInt(row.with_conditions).toLocaleString()}`);
    console.log(`With AI Summary: ${parseInt(row.with_ai_summary).toLocaleString()}`);
    
    // Check the rsid range
    const range = await pool.query(`
      SELECT 
        MIN(rsid_num) as min_rsid,
        MAX(rsid_num) as max_rsid
      FROM variant_lookup
    `);
    
    console.log(`\nRsID Range: rs${range.rows[0].min_rsid} to rs${range.rows[0].max_rsid}`);
    
  } catch (err) {
    console.error('⚠️  Error getting stats:', err.message);
  }
  
  // Check Groq AI configuration
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('🤖 GROQ AI CONFIGURATION');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    console.log(`✅ GROQ_API_KEY is configured (${groqKey.substring(0, 10)}...)`);
  } else {
    console.log('❌ GROQ_API_KEY is NOT configured');
    console.log('   → Novel variants cannot be analyzed');
    console.log('   → All novel variants will show "Analysis unavailable"');
  }
  
  // Check AI variant cache
  try {
    const cacheStats = await pool.query(`
      SELECT COUNT(*) as cached_analyses
      FROM ai_variant_cache
    `);
    console.log(`\nCached AI Analyses: ${parseInt(cacheStats.rows[0].cached_analyses).toLocaleString()}`);
  } catch (err) {
    console.log('\n⚠️  AI variant cache table not found (might not be created yet)');
  }
  
  console.log('\n═══════════════════════════════════════════════════════════');
  console.log('💡 ANALYSIS');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  console.log('Why variants show "Analysis unavailable":');
  console.log('1. ❌ Variant NOT in ClinVar database → Sent to Groq');
  console.log('2. ❌ Groq API key missing/invalid → Analysis fails');
  console.log('3. ❌ Groq API rate limit hit → Analysis fails');
  console.log('4. ❌ Groq returns empty/invalid response → Falls back to unavailable');
  console.log('5. ❌ Network/timeout error → Falls back to unavailable');
  
  console.log('\nExpected behavior:');
  console.log('- Early rsIDs (rs1-rs1000): Often historic, may not be in ClinVar');
  console.log('- Common rsIDs (rs429358, rs1801133): Should be in database');
  console.log('- Novel variants: Sent to Groq for live analysis');
  console.log('- Max Groq analysis: 500 variants per request (capped)');
  
  console.log('\n');
  await pool.end();
}

checkVariants().catch(console.error);
