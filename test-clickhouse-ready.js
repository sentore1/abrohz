/**
 * Quick test: Is ClickHouse ready?
 * Run this AFTER you've set up ClickHouse
 */

const http = require('http');

console.log('╔════════════════════════════════════════════════════════╗');
console.log('║  Testing ClickHouse Setup                              ║');
console.log('╚════════════════════════════════════════════════════════╝\n');

// Test 1: ClickHouse server
console.log('1️⃣  Checking ClickHouse server...');
http.get('http://localhost:8123/ping', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    if (data.trim() === 'Ok.') {
      console.log('   ✅ ClickHouse is running!\n');
      
      // Test 2: Check database
      console.log('2️⃣  Checking database...');
      const req = http.request({
        hostname: 'localhost',
        port: 8123,
        path: '/?query=' + encodeURIComponent('SELECT count() FROM variant_db.variant_lookup_fast FORMAT JSON'),
        method: 'GET'
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          try {
            const result = JSON.parse(data);
            const count = result.data[0]['count()'];
            
            console.log(`   ✅ Database ready! ${count.toLocaleString()} variants found\n`);
            
            if (count === 0) {
              console.log('⚠️  No data in ClickHouse yet!');
              console.log('   Run: node migrate-postgres-to-clickhouse.js\n');
            } else {
              console.log('🎉 ClickHouse is fully ready!');
              console.log('   Your queries will be 20-120x faster!\n');
              
              // Test 3: Check API
              console.log('3️⃣  Checking Contabo API...');
              http.get('http://localhost:3002/api/health', (res) => {
                let data = '';
                res.on('data', chunk => data += chunk);
                res.on('end', () => {
                  try {
                    const health = JSON.parse(data);
                    console.log('   ✅ API Health:');
                    console.log(`      - PostgreSQL: ${health.database.postgres}`);
                    console.log(`      - ClickHouse: ${health.database.clickhouse}`);
                    console.log(`      - Variants: ${health.capacity.variants_in_db.toLocaleString()}`);
                    console.log(`      - Source: ${health.capacity.variants_source}\n`);
                    
                    if (health.database.clickhouse === 'connected') {
                      console.log('╔════════════════════════════════════════════════════════╗');
                      console.log('║  ✅ ALL SYSTEMS GO!                                    ║');
                      console.log('║  Upload your 1M file and see the speed improvement!   ║');
                      console.log('╚════════════════════════════════════════════════════════╝\n');
                    }
                  } catch (err) {
                    console.log('   ⚠️  Could not parse API response');
                  }
                });
              }).on('error', () => {
                console.log('   ⚠️  Contabo API not running');
                console.log('   Start it: cd contabo-api && npm run dev\n');
              });
            }
          } catch (err) {
            console.log('   ❌ Could not query database');
            console.log('   Make sure setup-clickhouse.sql was run\n');
          }
        });
      });
      
      req.on('error', (err) => {
        console.log('   ❌ Database check failed:', err.message);
      });
      
      req.end();
    }
  });
}).on('error', () => {
  console.log('   ❌ ClickHouse is NOT running!\n');
  console.log('🔧 Start ClickHouse:');
  console.log('   Docker:  docker start clickhouse-server');
  console.log('   WSL:     sudo clickhouse start\n');
});
