// Test specific rsIDs that show "Analysis unavailable"
require('dotenv').config();
const { queryVariantsBatch } = require('./dist/db/clickhouse');

async function testRsids() {
  console.log('\n🔍 Testing Specific rsIDs in ClickHouse\n');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  // Test the rsIDs you mentioned
  const testRsids = [
    'rs633', 'rs634', 'rs635', 'rs636', 'rs637', 'rs638', 'rs639', 'rs640',
    'rs318', 'rs319', 'rs321', 'rs322', 'rs323', 'rs324', 'rs325',
    'rs5388', 'rs248', 'rs269' // These worked according to your output
  ];
  
  console.log('Testing rsIDs:', testRsids.join(', '));
  console.log('');
  
  // Convert rsIDs to numbers
  const rsidNums = testRsids.map(rsid => {
    const match = rsid.match(/(\d+)$/);
    return match ? BigInt(match[1]) : null;
  }).filter(n => n !== null);
  
  try {
    const results = await queryVariantsBatch(rsidNums);
    
    console.log(`✅ Query successful: Found ${results.length}/${testRsids.length} variants\n`);
    
    // Check which ones were found and which weren't
    const foundRsids = new Set(results.map(r => r.rsid.toLowerCase()));
    
    console.log('📊 RESULTS:\n');
    
    let foundCount = 0;
    let notFoundCount = 0;
    
    testRsids.forEach(rsid => {
      if (foundRsids.has(rsid.toLowerCase())) {
        const result = results.find(r => r.rsid.toLowerCase() === rsid.toLowerCase());
        console.log(`✅ ${rsid}: FOUND in ClickHouse`);
        console.log(`   Gene: ${result.gene_symbol || 'N/A'}`);
        console.log(`   Condition: ${result.primary_condition || 'N/A'}`);
        console.log(`   Clinical Sig: ${result.clinical_significance || 'N/A'}`);
        console.log('');
        foundCount++;
      } else {
        console.log(`❌ ${rsid}: NOT in ClickHouse (truly novel variant)`);
        console.log(`   → Should be analyzed by Groq AI`);
        console.log('');
        notFoundCount++;
      }
    });
    
    console.log('═══════════════════════════════════════════════════════════');
    console.log(`📈 Summary: ${foundCount} found, ${notFoundCount} not found`);
    console.log('═══════════════════════════════════════════════════════════\n');
    
    if (notFoundCount > 0) {
      console.log('💡 WHY "Analysis unavailable" for missing variants:\n');
      console.log('Possible reasons:');
      console.log('1. ❌ Not in ClinVar database (too old, retired, or never submitted)');
      console.log('2. ❌ Groq API call failed (rate limit, timeout, error)');
      console.log('3. ❌ Groq returned empty/invalid response');
      console.log('4. ❌ Beyond the 500-variant limit per request');
      console.log('');
      console.log('Note: Early rsIDs (rs1-rs1000) are often historic/retired IDs');
      console.log('      that never made it into modern databases like ClinVar.');
      console.log('');
    }
    
    // Test Groq API key
    console.log('═══════════════════════════════════════════════════════════');
    console.log('🤖 GROQ API STATUS:\n');
    const groqKey = process.env.GROQ_API_KEY;
    if (groqKey) {
      console.log(`✅ API Key configured: ${groqKey.substring(0, 15)}...${groqKey.substring(groqKey.length - 5)}`);
      console.log('');
      console.log('To test if Groq is working, check the contabo-api server logs');
      console.log('Look for lines like:');
      console.log('  [Groq] Analyzed 50 novel variants using llama-3.1-8b-instant');
      console.log('  [Groq] Analysis failed: <error message>');
    } else {
      console.log('❌ API Key NOT configured');
      console.log('   → All novel variants will show "Analysis unavailable"');
    }
    console.log('');
    
  } catch (err) {
    console.error('❌ Error:', err.message);
    console.error(err);
  }
}

testRsids().catch(console.error);
