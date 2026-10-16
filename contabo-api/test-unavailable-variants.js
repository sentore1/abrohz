// Test why rs359-rs369 show "Analysis unavailable"
require('dotenv').config();
const { analyzeNovelVariants } = require('./dist/ai/groq');

async function test() {
  console.log('🔍 Testing variants showing "Analysis unavailable"\n');
  
  // The specific variants mentioned
  const testVariants = [
    { rsid: 'rs359', chromosome: '1', position: 123456, genotype: 'AG' },
    { rsid: 'rs360', chromosome: '1', position: 123457, genotype: 'AG' },
    { rsid: 'rs361', chromosome: '1', position: 123458, genotype: 'AG' },
  ];

  console.log('API Key configured:', process.env.GROQ_API_KEY ? '✅ Yes' : '❌ No');
  console.log('Testing variants:', testVariants.map(v => v.rsid).join(', '));
  console.log('\n' + '='.repeat(60) + '\n');

  try {
    const results = await analyzeNovelVariants(testVariants, false);
    
    console.log('Results received:', results.length);
    console.log('\n' + '='.repeat(60) + '\n');
    
    results.forEach(r => {
      console.log(`${r.rsid}:`);
      console.log(`  Clinical Significance: ${r.clinical_significance}`);
      console.log(`  Health Impact: ${r.health_impact}`);
      console.log(`  Risk Level: ${r.risk_level}`);
      console.log(`  Confidence: ${r.confidence}`);
      console.log(`  Gene: ${r.gene || 'N/A'}`);
      console.log('');
    });

    // Check if we got the fallback response
    const hasUnavailable = results.some(r => r.clinical_significance === 'Analysis unavailable');
    
    if (hasUnavailable) {
      console.log('⚠️  Some variants returned "Analysis unavailable"');
      console.log('This happens when:');
      console.log('  1. Groq API call failed (network, auth, rate limit)');
      console.log('  2. Groq returned invalid JSON');
      console.log('  3. API quota exhausted');
      console.log('\nCheck the error logs above for details.');
    } else {
      console.log('✅ All variants analyzed successfully!');
    }

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('\nFull error:', error);
  }
}

test().catch(console.error);
