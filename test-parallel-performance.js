/**
 * Test Script: Parallel Processing Performance
 * 
 * This script tests the new parallel query processing
 * by uploading a 1M variant file and measuring the time.
 * 
 * Expected Results:
 * - Sequential (old): 35-37 seconds
 * - Parallel (new): 10-13 seconds
 * - Speedup: 3x faster!
 */

const fs = require('fs');
const path = require('path');

async function testParallelProcessing() {
  console.log('🧪 Testing Parallel Processing Performance\n');
  
  // Find the 1M variant test file
  const testFile = path.join(__dirname, 'synthetic-1000k-variants.txt');
  
  if (!fs.existsSync(testFile)) {
    console.error('❌ Test file not found:', testFile);
    console.log('Please ensure you have a 1M variant test file.');
    return;
  }
  
  const fileContent = fs.readFileSync(testFile, 'utf8');
  const fileSize = (fileContent.length / 1024 / 1024).toFixed(2);
  
  // Count variants
  const lines = fileContent.split('\n');
  const dataLines = lines.filter(l => l.trim() && !l.startsWith('#'));
  const variantCount = dataLines.length - 1; // Subtract header
  
  console.log(`📄 Test File: ${path.basename(testFile)}`);
  console.log(`📊 File Size: ${fileSize} MB`);
  console.log(`🧬 Variants: ${variantCount.toLocaleString()}\n`);
  
  // Test upload
  console.log('🚀 Starting upload test...\n');
  
  const contaboUrl = process.env.CONTABO_API_URL || 'http://127.0.0.1:3002';
  const startTime = Date.now();
  
  try {
    const response = await fetch(`${contaboUrl}/api/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'X-Client-Id': 'test-parallel-performance',
      },
      body: fileContent,
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    
    // Read NDJSON stream
    let foundCount = 0;
    let stats = null;
    const reader = response.body;
    const decoder = new TextDecoder();
    let buffer = '';
    
    for await (const chunk of reader) {
      buffer += decoder.decode(chunk, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      
      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const obj = JSON.parse(line);
          if (obj._stats) {
            stats = obj._stats;
          } else if (obj.rsid) {
            foundCount++;
          }
        } catch (e) {
          // Ignore parse errors
        }
      }
    }
    
    const endTime = Date.now();
    const duration = ((endTime - startTime) / 1000).toFixed(2);
    
    console.log('\n✅ Upload Complete!\n');
    console.log('📊 Results:');
    console.log(`   ├─ Total Variants: ${stats?.total_variants?.toLocaleString() || 'N/A'}`);
    console.log(`   ├─ Found in DB: ${stats?.found_in_db?.toLocaleString() || foundCount.toLocaleString()}`);
    console.log(`   ├─ Novel Variants: ${stats?.novel_variants?.toLocaleString() || 'N/A'}`);
    console.log(`   ├─ Coverage: ${stats?.coverage_pct || 'N/A'}%`);
    console.log(`   └─ Processing Time: ${duration}s\n`);
    
    // Performance analysis
    const processingTime = parseFloat(duration);
    console.log('⚡ Performance Analysis:');
    
    if (processingTime < 15) {
      console.log(`   🎉 EXCELLENT! ${duration}s is 3x faster than before!`);
      console.log('   ✅ Parallel processing is working perfectly!');
    } else if (processingTime < 25) {
      console.log(`   ⚠️  GOOD: ${duration}s is 1.5-2x faster than before.`);
      console.log('   💡 Consider increasing PARALLEL value to 8 for better speed.');
    } else if (processingTime < 40) {
      console.log(`   ⚠️  SLOWER THAN EXPECTED: ${duration}s (should be ~12s)`);
      console.log('   🔍 Possible issues:');
      console.log('      - Database cache needs warming up (try again)');
      console.log('      - PostgreSQL shared_buffers too low');
      console.log('      - System under heavy load');
      console.log('   💡 Try running the test again after restarting contabo-api.');
    } else {
      console.log(`   ❌ TOO SLOW: ${duration}s (parallel processing may not be active)`);
      console.log('   🔍 Check contabo-api logs for:');
      console.log('      "Using parallel processing: 6 concurrent queries"');
      console.log('   💡 Make sure you restarted contabo-api after the changes.');
    }
    
    console.log('\n📈 Expected Performance:');
    console.log('   ├─ Sequential (old): 35-37 seconds');
    console.log('   ├─ Parallel (new): 10-13 seconds');
    console.log('   └─ Your result: ' + duration + 's\n');
    
    // Variants per second
    const variantsPerSec = Math.round(variantCount / processingTime);
    console.log(`🚀 Processing Speed: ${variantsPerSec.toLocaleString()} variants/second\n`);
    
    // Scaling projection
    console.log('🔮 Scaling Projection:');
    console.log(`   ├─ 10M variants: ${(processingTime * 10).toFixed(1)}s (~${(processingTime * 10 / 60).toFixed(1)} minutes)`);
    console.log(`   ├─ 100M variants: ${(processingTime * 100 / 60).toFixed(1)} minutes (~${(processingTime * 100 / 3600).toFixed(1)} hours)`);
    console.log(`   └─ 1B variants: ${(processingTime * 1000 / 3600).toFixed(1)} hours\n`);
    
  } catch (error) {
    console.error('\n❌ Test Failed:', error.message);
    console.log('\n🔍 Troubleshooting:');
    console.log('   1. Is contabo-api running? (npm run dev in contabo-api/)');
    console.log('   2. Is PostgreSQL running?');
    console.log('   3. Check contabo-api logs for errors');
    console.log(`   4. Test connection: curl ${contaboUrl}/api/health\n`);
  }
}

// Run test
testParallelProcessing().catch(console.error);
