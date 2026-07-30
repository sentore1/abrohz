// Comprehensive System Test
const fs = require('fs');

const results = {
  passed: [],
  failed: [],
  warnings: [],
};

function pass(test) {
  results.passed.push(test);
  console.log(`✅ ${test}`);
}

function fail(test, error) {
  results.failed.push({ test, error });
  console.log(`❌ ${test}: ${error}`);
}

function warn(test, message) {
  results.warnings.push({ test, message });
  console.log(`⚠️  ${test}: ${message}`);
}

async function runTests() {
  console.log('═'.repeat(70));
  console.log('🧪 COMPREHENSIVE SYSTEM TEST');
  console.log('═'.repeat(70));
  console.log();

  // Test 1: Contabo API Health
  console.log('1️⃣  Testing Contabo API Health...');
  try {
    const health = await fetch('http://127.0.0.1:3002/api/health', {
      signal: AbortSignal.timeout(5000)
    });
    
    if (!health.ok) {
      fail('Contabo API Health', `HTTP ${health.status}`);
    } else {
      const data = await health.json();
      pass('Contabo API Health');
      console.log(`   PostgreSQL: ${data.database.postgres}`);
      console.log(`   Redis: ${data.database.redis}`);
      console.log(`   Variants in DB: ${data.capacity.variants_in_db.toLocaleString()}`);
    }
  } catch (err) {
    fail('Contabo API Health', err.message);
    console.log('   ⚠️  Contabo API not running - stopping tests');
    return;
  }
  console.log();

  // Test 2: Small batch (100 variants)
  console.log('2️⃣  Testing Small Batch (100 variants)...');
  try {
    const variants = [];
    for (let i = 1; i <= 100; i++) {
      variants.push(`rs${i}\t1\t${i * 1000}\tAG`);
    }
    
    const start = Date.now();
    const response = await fetch('http://127.0.0.1:3002/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'X-API-Key': '4dna-local-dev-key-2026',
      },
      body: variants.join('\n'),
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      fail('Small Batch', `HTTP ${response.status}`);
    } else {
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
            if (!obj._stats && !obj._error) found++;
          } catch {}
        }
      }

      const elapsed = Date.now() - start;
      pass('Small Batch');
      console.log(`   Time: ${elapsed}ms`);
      console.log(`   Found: ${found}/100`);
    }
  } catch (err) {
    fail('Small Batch', err.message);
  }
  console.log();

  // Test 3: Medium batch (10K variants)
  console.log('3️⃣  Testing Medium Batch (10,000 variants)...');
  try {
    const variants = [];
    for (let i = 1; i <= 10000; i++) {
      variants.push(`rs${i}\t${(i % 22) + 1}\t${i * 1000}\tAG`);
    }
    
    const start = Date.now();
    const response = await fetch('http://127.0.0.1:3002/api/analyze', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain',
        'X-API-Key': '4dna-local-dev-key-2026',
      },
      body: variants.join('\n'),
      signal: AbortSignal.timeout(60000),
    });

    if (!response.ok) {
      fail('Medium Batch', `HTTP ${response.status}`);
    } else {
      let found = 0;
      let stats = null;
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
            if (obj._stats) stats = obj._stats;
            else if (!obj._error) found++;
          } catch {}
        }
      }

      const elapsed = Date.now() - start;
      pass('Medium Batch');
      console.log(`   Time: ${elapsed}ms (${(elapsed/1000).toFixed(1)}s)`);
      console.log(`   Found: ${stats?.found_in_db || found}/10,000`);
      console.log(`   Speed: ${Math.round((10000/elapsed)*1000).toLocaleString()} variants/sec`);
      
      if (elapsed > 30000) {
        warn('Medium Batch', 'Slower than expected (>30s)');
      }
    }
  } catch (err) {
    fail('Medium Batch', err.message);
  }
  console.log();

  // Test 4: Large batch (1M variants)
  console.log('4️⃣  Testing Large Batch (1M variants from file)...');
  try {
    if (!fs.existsSync('test-files/synthetic-1000k-variants.txt')) {
      warn('Large Batch', 'Test file not found');
    } else {
      const fileContent = fs.readFileSync('test-files/synthetic-1000k-variants.txt', 'utf8');
      const lines = fileContent.split('\n').filter(l => l.trim() && !l.startsWith('#'));
      
      const variants = [];
      for (let i = 1; i < lines.length && i < 1000000; i++) {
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
      
      console.log(`   Prepared: ${variants.length.toLocaleString()} variants`);
      
      const start = Date.now();
      const response = await fetch('http://127.0.0.1:3002/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain',
          'X-API-Key': '4dna-local-dev-key-2026',
        },
        body: variants.join('\n'),
        signal: AbortSignal.timeout(180000), // 3 minute timeout
      });

      if (!response.ok) {
        fail('Large Batch', `HTTP ${response.status}`);
      } else {
        let found = 0;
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
              if (obj._stats) stats = obj._stats;
              else if (!obj._error) {
                found++;
                if (Date.now() - lastLog > 10000) {
                  console.log(`   Progress: ${found.toLocaleString()} found...`);
                  lastLog = Date.now();
                }
              }
            } catch {}
          }
        }

        const elapsed = Date.now() - start;
        const seconds = (elapsed / 1000).toFixed(1);
        
        pass('Large Batch');
        console.log(`   Time: ${seconds}s`);
        console.log(`   Found: ${stats?.found_in_db?.toLocaleString() || found.toLocaleString()}`);
        console.log(`   Coverage: ${stats?.coverage_pct || Math.round((found/variants.length)*100)}%`);
        console.log(`   Speed: ${Math.round((variants.length/elapsed)*1000).toLocaleString()} variants/sec`);
        
        if (elapsed < 5000) {
          console.log(`   🚀 EXCELLENT: Under 5 seconds!`);
        } else if (elapsed < 10000) {
          console.log(`   ✅ GOOD: 5-10 seconds`);
        } else if (elapsed < 30000) {
          console.log(`   ⚠️  ACCEPTABLE: 10-30 seconds`);
        } else {
          warn('Large Batch', `Slow (${seconds}s) - PostgreSQL may not be restarted`);
        }
      }
    }
  } catch (err) {
    fail('Large Batch', err.message);
  }
  console.log();

  // Test 5: Database partitioning
  console.log('5️⃣  Testing Database Partitioning...');
  try {
    const { Pool } = require('pg');
    const pool = new Pool({
      host: 'localhost',
      port: 5433,
      database: 'variants',
      user: 'postgres',
      password: '',
    });

    const result = await pool.query(`
      SELECT tablename, pg_size_pretty(pg_total_relation_size('public.'||tablename)) as size
      FROM pg_tables
      WHERE tablename LIKE 'variant_chr%'
      ORDER BY tablename
      LIMIT 5
    `);

    if (result.rows.length > 0) {
      pass('Database Partitioning');
      console.log(`   Partitions found: ${result.rows.length}`);
      result.rows.forEach(r => {
        console.log(`   ${r.tablename}: ${r.size}`);
      });
    } else {
      fail('Database Partitioning', 'No partitions found');
    }

    await pool.end();
  } catch (err) {
    fail('Database Partitioning', err.message);
  }
  console.log();

  // Test 6: Redis cache
  console.log('6️⃣  Testing Redis Cache...');
  try {
    const health = await fetch('http://127.0.0.1:3002/api/health');
    const data = await health.json();
    
    if (data.database.redis === 'connected') {
      pass('Redis Cache');
      console.log(`   Status: Connected`);
      console.log(`   Cached items: ${data.capacity.ai_cache_size || 0}`);
    } else {
      warn('Redis Cache', 'Not connected (optional feature)');
    }
  } catch (err) {
    warn('Redis Cache', err.message);
  }
  console.log();

  // Final Report
  console.log('═'.repeat(70));
  console.log('📊 FINAL REPORT');
  console.log('═'.repeat(70));
  console.log();
  console.log(`✅ Passed: ${results.passed.length} tests`);
  if (results.passed.length > 0) {
    results.passed.forEach(t => console.log(`   • ${t}`));
  }
  console.log();

  if (results.warnings.length > 0) {
    console.log(`⚠️  Warnings: ${results.warnings.length}`);
    results.warnings.forEach(w => console.log(`   • ${w.test}: ${w.message}`));
    console.log();
  }

  if (results.failed.length > 0) {
    console.log(`❌ Failed: ${results.failed.length} tests`);
    results.failed.forEach(f => console.log(`   • ${f.test}: ${f.error}`));
    console.log();
  }

  // Overall status
  if (results.failed.length === 0) {
    console.log('🎉 ALL CORE TESTS PASSED!');
    if (results.warnings.length > 0) {
      console.log('');
      console.log('Recommendations:');
      if (results.warnings.some(w => w.message.includes('PostgreSQL'))) {
        console.log('  • Restart PostgreSQL as Administrator for 10-20x speed boost');
      }
    }
  } else {
    console.log('⚠️  SOME TESTS FAILED - Review errors above');
  }
  
  console.log('═'.repeat(70));
}

runTests().catch(console.error);
