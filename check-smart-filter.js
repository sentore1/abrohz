/**
 * Check Smart Filter Implementation
 * Verifies that the smart filtering code is in place
 */

const fs = require('fs');
const path = require('path');

console.log('🔍 Checking Smart Filter Implementation...\n');
console.log('═══════════════════════════════════════\n');

const routeFile = path.join(__dirname, 'src/app/api/analyze-dna/route.ts');

if (!fs.existsSync(routeFile)) {
  console.log('❌ ERROR: Cannot find route file');
  console.log('   Expected: src/app/api/analyze-dna/route.ts\n');
  process.exit(1);
}

const content = fs.readFileSync(routeFile, 'utf-8');

// Check for smart filter code
const checks = [
  {
    name: 'Known Clinical Variants Set',
    pattern: /const knownClinicalVariants = new Set\(/,
    required: true
  },
  {
    name: 'Filter Function',
    pattern: /\.filter\(rsid => knownClinicalVariants\.has\(rsid\)\)/,
    required: true
  },
  {
    name: 'Smart Filter Log',
    pattern: /🔍 SMART FILTER RESULTS/,
    required: true
  },
  {
    name: 'Variants to Verify Array',
    pattern: /const variantsToVerify = allValidRsids/,
    required: true
  },
  {
    name: 'APOE Variants',
    pattern: /rs429358.*rs7412/,
    required: true
  },
  {
    name: 'BRCA Variants',
    pattern: /rs1799966.*rs1799950/,
    required: true
  }
];

let allPassed = true;

checks.forEach(check => {
  const found = check.pattern.test(content);
  const status = found ? '✅' : '❌';
  console.log(`${status} ${check.name}`);
  
  if (check.required && !found) {
    allPassed = false;
  }
});

console.log('\n═══════════════════════════════════════\n');

if (allPassed) {
  console.log('✅ ALL CHECKS PASSED\n');
  console.log('The smart filter code is correctly implemented.\n');
  console.log('If you\'re still seeing 995 variants:');
  console.log('1. Run: node restart-dev-server.js');
  console.log('2. Stop dev server (Ctrl+C)');
  console.log('3. Start dev server: npm run dev');
  console.log('4. Upload DNA file again\n');
} else {
  console.log('❌ SOME CHECKS FAILED\n');
  console.log('The smart filter code may be missing or incomplete.');
  console.log('Please check src/app/api/analyze-dna/route.ts\n');
}

console.log('═══════════════════════════════════════\n');

// Check for .next directory
const nextDir = path.join(__dirname, '.next');
if (fs.existsSync(nextDir)) {
  console.log('⚠️  WARNING: .next cache exists');
  console.log('   This may contain old code.');
  console.log('   Run: node restart-dev-server.js\n');
} else {
  console.log('✅ No .next cache (clean state)\n');
}
