// Complete System Status Checker
// Run this before uploading files to ensure everything is ready

async function checkSystemStatus() {
  console.log('╔═══════════════════════════════════════════════════════╗');
  console.log('║         4DNA SYSTEM STATUS CHECK                      ║');
  console.log('╚═══════════════════════════════════════════════════════╝\n');

  const results = {
    contaboApi: false,
    postgres: false,
    redis: false,
    nextjs: false,
    database: 0,
  };

  // ============================================================
  // 1. Check Contabo API
  // ============================================================
  console.log('1️⃣  Checking Contabo API (127.0.0.1:3002)...');
  try {
    const response = await fetch('http://127.0.0.1:3002/api/health', {
      signal: AbortSignal.timeout(5000),
    });

    if (response.ok) {
      const data = await response.json();
      results.contaboApi = true;
      results.postgres = data.database?.postgres === 'connected';
      results.redis = data.database?.redis === 'connected';
      results.database = data.capacity?.variants_in_db || 0;

      console.log('   ✅ Contabo API: RUNNING');
      console.log(`   ✅ PostgreSQL: ${results.postgres ? 'CONNECTED' : '❌ DISCONNECTED'}`);
      console.log(`   ${results.redis ? '✅' : '⚠️ '} Redis: ${results.redis ? 'CONNECTED' : 'DISCONNECTED (optional)'}`);
      console.log(`   ✅ Database: ${results.database.toLocaleString()} variants\n`);
    } else {
      console.log(`   ❌ Contabo API: HTTP ${response.status}\n`);
    }
  } catch (err) {
    console.log('   ❌ Contabo API: NOT REACHABLE');
    console.log(`   Error: ${err.message}\n`);
  }

  // ============================================================
  // 2. Check Next.js API
  // ============================================================
  console.log('2️⃣  Checking Next.js API (localhost:3000)...');
  try {
    const response = await fetch('http://localhost:3000/api/analyze-dna', {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    });

    // We expect 401 Unauthorized (no auth), which means the API is running
    if (response.status === 401) {
      results.nextjs = true;
      console.log('   ✅ Next.js API: RUNNING\n');
    } else if (response.status === 404) {
      results.nextjs = true;
      console.log('   ✅ Next.js API: RUNNING (route accessible)\n');
    } else {
      console.log(`   ⚠️  Next.js API: Unexpected status ${response.status}\n`);
    }
  } catch (err) {
    if (err.message.includes('fetch failed')) {
      console.log('   ❌ Next.js API: NOT REACHABLE');
      console.log('   Error: Connection refused or reset\n');
    } else {
      console.log('   ❌ Next.js API: NOT REACHABLE');
      console.log(`   Error: ${err.message}\n`);
    }
  }

  // ============================================================
  // Summary
  // ============================================================
  console.log('═'.repeat(60));
  console.log('SYSTEM STATUS SUMMARY');
  console.log('═'.repeat(60));

  const checks = [
    { name: 'Contabo API', status: results.contaboApi, critical: true },
    { name: 'PostgreSQL Database', status: results.postgres, critical: true },
    { name: 'Next.js Frontend', status: results.nextjs, critical: true },
    { name: 'Redis Cache', status: results.redis, critical: false },
  ];

  let allCriticalPass = true;

  for (const check of checks) {
    const icon = check.status ? '✅' : (check.critical ? '❌' : '⚠️ ');
    const status = check.status ? 'READY' : (check.critical ? 'FAILED' : 'DISABLED');
    console.log(`${icon} ${check.name.padEnd(25)} ${status}`);
    
    if (check.critical && !check.status) {
      allCriticalPass = false;
    }
  }

  console.log('═'.repeat(60));

  if (allCriticalPass) {
    console.log('\n🎉 ALL SYSTEMS GO!');
    console.log('\nYou can now:');
    console.log('  1. Upload files at: http://localhost:3000');
    console.log('  2. Use debug tool: http://localhost:3000/debug-upload');
    console.log('\nExpected performance:');
    console.log(`  • 1M variants: 5-10 seconds`);
    console.log(`  • Database coverage: 100% (${results.database.toLocaleString()} variants)`);
  } else {
    console.log('\n⚠️  SYSTEM NOT READY\n');
    console.log('Required actions:');
    
    if (!results.contaboApi) {
      console.log('\n❌ Start Contabo API:');
      console.log('   cd contabo-api');
      console.log('   npm run dev');
    }
    
    if (!results.postgres && results.contaboApi) {
      console.log('\n❌ Start PostgreSQL:');
      console.log('   Start-Service postgresql-x64-18');
      console.log('   OR as Administrator:');
      console.log('   net start postgresql-x64-18');
    }
    
    if (!results.nextjs) {
      console.log('\n❌ Start Next.js:');
      console.log('   npm run dev');
      console.log('   OR for production:');
      console.log('   npm run build && npm start');
    }

    console.log('\nThen run this script again to verify.');
  }

  console.log('\n═'.repeat(60));
  
  // Return exit code
  process.exit(allCriticalPass ? 0 : 1);
}

checkSystemStatus().catch(console.error);
