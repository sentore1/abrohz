/**
 * Quick check: Is Contabo API running?
 */

const http = require('http');

console.log('Checking Contabo API status...\n');

const options = {
  hostname: '127.0.0.1',
  port: 3002,
  path: '/api/health',
  method: 'GET',
  timeout: 2000
};

const req = http.request(options, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    console.log('✅ Contabo API IS RUNNING!');
    console.log(`   Status: ${res.statusCode}`);
    try {
      const json = JSON.parse(data);
      console.log(`   Variants in DB: ${json.capacity?.variants_in_db?.toLocaleString() || 'unknown'}`);
      console.log(`   AI Cache: ${json.capacity?.ai_cache_size?.toLocaleString() || 'unknown'}`);
    } catch (e) {
      console.log(`   Response: ${data.substring(0, 100)}`);
    }
    console.log('\n📊 Your uploads WILL use the database (can handle 1M+ variants)');
  });
});

req.on('error', (e) => {
  console.log('❌ Contabo API is NOT RUNNING!');
  console.log(`   Error: ${e.message}\n`);
  console.log('⚠️  WARNING: Without Contabo API:');
  console.log('   - Only 200 variants will be analyzed (AI fallback)');
  console.log('   - 1M upload will show only ~10-50 results');
  console.log('   - Database (28M variants) will NOT be used\n');
  console.log('🔧 TO FIX:');
  console.log('   Open a new terminal and run:');
  console.log('   cd contabo-api');
  console.log('   npm run dev\n');
});

req.on('timeout', () => {
  req.destroy();
  console.log('❌ Contabo API is NOT responding (timeout)');
  console.log('   Make sure it\'s running on port 3002\n');
});

req.end();
