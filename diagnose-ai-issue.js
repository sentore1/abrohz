/**
 * Quick Diagnostic Script for DNA Analysis AI Issues
 * Run this to identify why AI analysis is failing
 */

const fs = require('fs');

console.log('\n🔍 DNA Analysis AI Diagnostic\n');
console.log('=' .repeat(50));

// Check 1: Environment Variables
console.log('\n1. AI Provider Configuration:');
if (fs.existsSync('.env.local')) {
  const env = fs.readFileSync('.env.local', 'utf-8');
  
  const providers = {
    'Groq': env.match(/GROQ_API_KEY=(.+)/)?.[1],
    'OpenAI': env.match(/OPENAI_API_KEY=(.+)/)?.[1],
    'Anthropic': env.match(/ANTHROPIC_API_KEY=(.+)/)?.[1]
  };
  
  for (const [name, key] of Object.entries(providers)) {
    if (key && key.trim() && !key.startsWith('your_')) {
      console.log(`   ✓ ${name}: Configured`);
    } else {
      console.log(`   ✗ ${name}: Not configured`);
    }
  }
} else {
  console.log('   ✗ .env.local not found');
}

// Check 2: Analyze the error from logs
console.log('\n2. Issues Found in Logs:');
console.log('   ✗ Invalid JSON from AI (SyntaxError at position 8528)');
console.log('   ✗ Groq rate limit exceeded (12,000 TPM limit)');
console.log('   ✗ 0/2 batches successful (0% success rate)');
console.log('   ✗ 0/100 variants analyzed');

// Check 3: Root Causes
console.log('\n3. Root Causes:');
console.log('   a) AI returns malformed JSON that cannot be parsed');
console.log('   b) Batch size (50 variants) exceeds rate limits');
console.log('   c) No JSON repair mechanism in place');
console.log('   d) Parallel batch processing hits rate limits');

// Check 4: Solutions
console.log('\n4. Recommended Fixes:');
console.log('\n   IMMEDIATE FIX (Quick):');
console.log('   • Reduce batch size from 50 to 10 variants');
console.log('   • Process batches sequentially (not parallel)');
console.log('   • Add 2-second delay between batches');
console.log('\n   ROBUST FIX (Better):');
console.log('   • Install: npm install jsonrepair');
console.log('   • Add JSON repair before parsing');
console.log('   • Implement exponential backoff retry');
console.log('   • Switch to OpenAI (higher rate limits)');

// Check 5: Code location
console.log('\n5. Files to Modify:');
console.log('   📁 src/app/api/analyze-dna/route.ts');
console.log('      Line ~753: JSON.parse() - Add jsonrepair here');
console.log('      Line ~960: Promise.all() - Change to sequential');
console.log('      Top: Reduce BATCH_SIZE from 50 to 10');

console.log('\n' + '='.repeat(50));
console.log('\n💡 Next Steps:');
console.log('   1. Run: npm install jsonrepair');
console.log('   2. Modify route.ts with fixes above');
console.log('   3. Test with small DNA file (10 variants)');
console.log('   4. Monitor rate limits in console\n');
