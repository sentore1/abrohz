// Test Contabo API connection with 1M variants
const fs = require('fs');

async function testConnection() {
  console.log('🔍 Testing Contabo API Connection\n');

  // Test 1: Health check
  console.log('1. Health Check...');
  try {
    const health = await fetch('http://127.0.0.1:3002/api/health');
    const data = await health.json();
    console.log('✅ Health:', data.database);
    console.log('✅ Variants in DB:', data.capacity.variants_in_db.toLocaleString());
  } catch (err) {
    console.error('❌ Health check failed:', err.message);
    process.exit(1);
  }

  // Test 2: Small batch (100 variants)
  console.log('\n2. Small batch (100 variants)...');
  const smallVariants = [];
  for (let i = 1; i <= 100; i++) {
    smallVariants.push(`rs${i}\t1\t${i * 1000}\tAG`);
  }
  
  try {
    const start = Date.now();
    const response = await fetch('http://127.0.0.1:3002/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'X-API-Key': '4dna-local-dev-key-2026',
      },
      body: smallVariants.join('\n'),
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('❌ Small batch failed:', response.status, error);
      return;
    }

    let found = 0;
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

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
          if (obj._stats) {
            console.log('✅ Small batch:', `${obj._stats.found_in_db} found in ${Date.now() - start}ms`);
          } else {
            found++;
          }
        } catch {}
      }
    }
  } catch (err) {
    console.error('❌ Small batch error:', err.message);
  }

  // Test 3: Large batch (10K variants)
  console.log('\n3. Large batch (10,000 variants)...');
  const largeVariants = [];
  for (let i = 1; i <= 10000; i++) {
    largeVariants.push(`rs${i}\t${(i % 22) + 1}\t${i * 1000}\tAG`);
  }
  
  try {
    const start = Date.now();
    const response = await fetch('http://127.0.0.1:3002/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'X-API-Key': '4dna-local-dev-key-2026',
      },
      body: largeVariants.join('\n'),
      signal: AbortSignal.timeout(120000), // 2 minute timeout
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('❌ Large batch failed:', response.status, error);
      return;
    }

    let found = 0;
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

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
          if (obj._stats) {
            console.log('✅ Large batch:', `${obj._stats.found_in_db} found in ${Date.now() - start}ms`);
          } else {
            found++;
          }
        } catch {}
      }
    }
  } catch (err) {
    console.error('❌ Large batch error:', err.message);
    console.error('   This means the connection is timing out or resetting');
    console.error('   Check Contabo API logs for errors');
  }

  console.log('\n✅ Connection test complete');
  console.log('\nIf large batch failed, the issue is:');
  console.log('1. Body size too large (>12MB)');
  console.log('2. Request timeout');
  console.log('3. Connection reset by server');
}

testConnection().catch(console.error);
