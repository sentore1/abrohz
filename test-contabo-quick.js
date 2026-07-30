// Quick Contabo API health check
async function quickTest() {
  console.log('🔍 Quick Contabo API Test\n');

  try {
    console.log('Testing: http://127.0.0.1:3002/api/health');
    const response = await fetch('http://127.0.0.1:3002/api/health', {
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      console.error(`❌ API returned ${response.status}: ${response.statusText}`);
      process.exit(1);
    }

    const data = await response.json();
    console.log('\n✅ Contabo API is RUNNING\n');
    console.log('Database Status:');
    console.log(`  PostgreSQL: ${data.database?.postgres || 'unknown'}`);
    console.log(`  Redis: ${data.database?.redis || 'unknown'}`);
    console.log(`\nVariant Database:`);
    console.log(`  Total variants: ${data.capacity?.variants_in_db?.toLocaleString() || 0}`);
    console.log(`  AI cache size: ${data.capacity?.ai_cache_size?.toLocaleString() || 0}`);
    console.log(`\nAPI Performance:`);
    console.log(`  Total requests: ${data.stats?.total_requests || 0}`);
    console.log(`  Avg processing time: ${data.stats?.avg_processing_ms || 0}ms`);

    console.log('\n' + '='.repeat(60));
    console.log('✅ ALL SYSTEMS OPERATIONAL');
    console.log('='.repeat(60));

  } catch (err) {
    console.error('\n❌ CONTABO API NOT REACHABLE\n');
    console.error('Error:', err.message);
    console.error('\nPossible causes:');
    console.error('  1. Contabo API not running');
    console.error('  2. PostgreSQL not running on port 5433');
    console.error('  3. Redis not running on port 6379');
    console.error('\nTo fix:');
    console.error('  cd contabo-api');
    console.error('  npm run dev');
    process.exit(1);
  }
}

quickTest();
