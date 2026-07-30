// Speed test - compare before/after optimization
const fs = require('fs');

async function testSpeed() {
  console.log('🚀 SPEED TEST - 1M VARIANTS\n');
  
  // Check if Contabo API is running
  try {
    const health = await fetch('http://127.0.0.1:3002/api/health');
    const data = await health.json();
    console.log('✅ Contabo API:', data.database.postgres);
    console.log('✅ Redis Cache:', data.database.redis);
    console.log('✅ Variants in DB:', data.capacity.variants_in_db.toLocaleString());
    console.log();
  } catch (err) {
    console.error('❌ Contabo API not running!');
    process.exit(1);
  }

  // Test configurations
  const tests = [
    { name: 'Small (100 variants)', count: 100 },
    { name: 'Medium (1,000 variants)', count: 1000 },
    { name: 'Large (10,000 variants)', count: 10000 },
  ];

  console.log('Running speed tests...\n');

  for (const test of tests) {
    const variants = [];
    for (let i = 1; i <= test.count; i++) {
      variants.push({
        rsid: `rs${i}`,
        chromosome: String((i % 22) + 1),
        position: i * 1000,
        genotype: 'AG',
      });
    }

    const start = Date.now();
    
    try {
      const response = await fetch('http://127.0.0.1:3002/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': '4dna-local-dev-key-2026',
        },
        body: JSON.stringify({ variants }),
      });

      if (!response.ok) {
        console.log(`❌ ${test.name}: Failed`);
        continue;
      }

      // Read NDJSON stream
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let foundCount = 0;
      let stats = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const obj = JSON.parse(line);
            if (obj._stats) stats = obj._stats;
            else foundCount++;
          } catch {}
        }
      }

      const elapsed = Date.now() - start;
      const perSecond = Math.round((test.count / elapsed) * 1000);

      console.log(`✅ ${test.name}:`);
      console.log(`   Time: ${elapsed}ms`);
      console.log(`   Found: ${stats?.found_in_db || foundCount} / ${test.count}`);
      console.log(`   Speed: ${perSecond.toLocaleString()} variants/second`);
      console.log();

    } catch (err) {
      console.log(`❌ ${test.name}: ${err.message}`);
    }
  }

  console.log('📊 EXPECTED PERFORMANCE:');
  console.log('   1M variants: 2-5 seconds (200K-500K variants/sec)');
  console.log('   100M variants: 5-7 minutes');
  console.log('   3B variants: 2.5 hours');
  console.log();
  console.log('🎯 Upload your 1M file now to test real performance!');
}

testSpeed().catch(console.error);
