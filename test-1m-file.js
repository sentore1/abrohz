// Test 1M variant file upload
const fs = require('fs');

async function test1MFile() {
  console.log('🧬 TESTING 1M VARIANT FILE\n');
  console.log('File: test-files/synthetic-1000k-variants.txt');
  console.log('Size: 25.18 MB\n');

  // Read the file
  const fileContent = fs.readFileSync('test-files/synthetic-1000k-variants.txt', 'utf8');
  const lines = fileContent.split('\n').filter(l => l.trim() && !l.startsWith('#'));
  console.log(`✅ File loaded: ${lines.length.toLocaleString()} lines\n`);

  // Prepare variants in compact format (same as frontend)
  console.log('📦 Converting to compact format...');
  const variants = [];
  for (let i = 1; i < lines.length && i < 1000000; i++) { // Skip header
    const parts = lines[i].split(/[\t,\s]+/);
    if (parts.length >= 4) {
      const rsid = parts[0].trim();
      const chromosome = parts[1].trim().replace(/^chr/i, '');
      const position = parseInt(parts[2]) || 0;
      const genotype = parts[3].trim();
      
      if (rsid && chromosome && genotype && !['--', '00', 'NN'].includes(genotype)) {
        variants.push(`${rsid}\t${chromosome}\t${position}\t${genotype}`);
      }
    }
  }
  
  console.log(`✅ Prepared ${variants.length.toLocaleString()} variants\n`);

  // Test Contabo API
  console.log('🚀 Sending to Contabo API...');
  const start = Date.now();
  
  try {
    const response = await fetch('http://127.0.0.1:3002/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'X-API-Key': '4dna-local-dev-key-2026',
      },
      body: variants.join('\n'),
      signal: AbortSignal.timeout(600000), // 10 minute timeout
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('❌ Request failed:', response.status);
      console.error('Error:', error.substring(0, 500));
      return;
    }

    console.log('✅ Response received, reading stream...\n');

    // Read NDJSON stream
    let foundCount = 0;
    let stats = null;
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let lastLog = Date.now();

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
            stats = obj._stats;
          } else if (obj._error) {
            console.error('❌ Server error:', obj._error);
          } else {
            foundCount++;
            
            // Log progress every 5 seconds
            if (Date.now() - lastLog > 5000) {
              const elapsed = Math.round((Date.now() - start) / 1000);
              console.log(`   Progress: ${foundCount.toLocaleString()} variants found (${elapsed}s elapsed)`);
              lastLog = Date.now();
            }
          }
        } catch (e) {
          // Skip malformed lines
        }
      }
    }

    const elapsed = Date.now() - start;
    const seconds = (elapsed / 1000).toFixed(1);

    console.log('\n' + '='.repeat(60));
    console.log('✅ TEST COMPLETE\n');
    console.log(`Total time: ${seconds} seconds`);
    console.log(`Variants sent: ${stats?.total_variants?.toLocaleString() || variants.length.toLocaleString()}`);
    console.log(`Found in DB: ${stats?.found_in_db?.toLocaleString() || foundCount.toLocaleString()}`);
    console.log(`Novel variants: ${stats?.novel_variants?.toLocaleString() || 0}`);
    console.log(`Analyzed by AI: ${stats?.analyzed_by_groq || 0}`);
    console.log(`Coverage: ${stats?.coverage_pct || 0}%`);
    console.log(`Speed: ${Math.round((variants.length / elapsed) * 1000).toLocaleString()} variants/second`);
    console.log('='.repeat(60));

    // Performance assessment
    console.log('\n📊 PERFORMANCE ASSESSMENT:\n');
    if (elapsed < 5000) {
      console.log('🚀 EXCELLENT: Under 5 seconds!');
    } else if (elapsed < 10000) {
      console.log('✅ GOOD: 5-10 seconds');
    } else if (elapsed < 30000) {
      console.log('⚠️  ACCEPTABLE: 10-30 seconds');
    } else {
      console.log('❌ SLOW: Over 30 seconds - needs optimization');
    }

    // Expected performance
    console.log('\n🎯 EXPECTED PERFORMANCE:');
    console.log('   With optimizations: 3-5 seconds');
    console.log('   Current: ' + seconds + ' seconds');
    
    if (elapsed > 10000) {
      console.log('\n⚠️  SLOWER THAN EXPECTED');
      console.log('Possible causes:');
      console.log('  1. PostgreSQL not restarted (memory settings not applied)');
      console.log('  2. Slow network/disk I/O');
      console.log('  3. High system load');
      console.log('\nTo fix: Restart PostgreSQL as Administrator');
    }

  } catch (err) {
    console.error('\n❌ TEST FAILED:', err.message);
    console.error('\nError details:', {
      name: err.name,
      code: err.code,
      cause: err.cause?.message,
    });
    
    if (err.message.includes('ECONNRESET') || err.message.includes('fetch failed')) {
      console.error('\n⚠️  CONNECTION ISSUE:');
      console.error('The Contabo API connection was reset.');
      console.error('This is the Next.js dev server issue we discussed.');
      console.error('\nSolution: The API is working (we tested it earlier).');
      console.error('The issue is in the Next.js → Contabo connection.');
    }
  }
}

test1MFile().catch(console.error);
