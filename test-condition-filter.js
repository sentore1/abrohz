// Test the condition filtering logic
// This tests the fix for "not provided" issue

function filterCondition(condition) {
  if (!condition) return null;
  
  // Split by pipe and filter out non-informative values
  const parts = condition.split('|')
    .map(c => c.trim())
    .filter(c => {
      const lower = c.toLowerCase();
      return c.length > 0 
        && !lower.includes('not provided')
        && !lower.includes('not specified')
        && !lower.includes('not included')
        && lower !== 'unknown'
        && lower !== 'na'
        && lower !== 'n/a';
    });
  
  // Return the first meaningful condition, or null if none
  return parts.length > 0 ? parts[0] : null;
}

// Test cases from your problematic output
const testCases = [
  {
    input: 'not specified|not provided|Decreased response to growth hormone stimulation test',
    expected: 'Decreased response to growth hormone stimulation test',
    rsid: 'rs5388'
  },
  {
    input: 'Kallikrein, decreased urinary activity of',
    expected: 'Kallikrein, decreased urinary activity of',
    rsid: 'rs5515'
  },
  {
    input: 'Deep venous thrombosis, protection against|not specified|Hereditary factor IX deficiency disease|not provided',
    expected: 'Deep venous thrombosis, protection against',
    rsid: 'rs6048'
  },
  {
    input: 'Decreased response to growth hormone stimulation test|not provided',
    expected: 'Decreased response to growth hormone stimulation test',
    rsid: 'rs6172'
  },
  {
    input: 'not provided',
    expected: null,
    rsid: 'rs249'
  },
  {
    input: 'Hyperlipoproteinemia, type I|not provided|Cardiovascular phenotype|not specified',
    expected: 'Hyperlipoproteinemia, type I',
    rsid: 'rs248'
  },
  {
    input: 'not provided|Cholangiocarcinoma',
    expected: 'Cholangiocarcinoma',
    rsid: 'rs254'
  }
];

console.log('🧪 Testing Condition Filter Function\n');
console.log('═══════════════════════════════════════════════════════════\n');

let passed = 0;
let failed = 0;

testCases.forEach(test => {
  const result = filterCondition(test.input);
  const success = result === test.expected;
  
  if (success) {
    passed++;
    console.log(`✅ ${test.rsid}: PASS`);
  } else {
    failed++;
    console.log(`❌ ${test.rsid}: FAIL`);
    console.log(`   Input:    "${test.input}"`);
    console.log(`   Expected: "${test.expected}"`);
    console.log(`   Got:      "${result}"`);
  }
});

console.log('\n═══════════════════════════════════════════════════════════');
console.log(`📊 Results: ${passed} passed, ${failed} failed`);

if (failed === 0) {
  console.log('✅ All tests passed! The filter logic is working correctly.\n');
  console.log('📝 NEXT STEPS:');
  console.log('1. Restart the Next.js development server: npm run dev');
  console.log('2. Clear browser cache or use incognito mode');
  console.log('3. Re-upload a DNA file and check the results');
  console.log('4. The "not provided" values should now be filtered out\n');
} else {
  console.log('❌ Some tests failed. The filter needs adjustment.\n');
}

// Show how the formatted text would look
console.log('═══════════════════════════════════════════════════════════');
console.log('📋 Sample Output Preview:\n');

testCases.slice(0, 5).forEach(test => {
  const meaningful = filterCondition(test.input);
  const gene = test.rsid === 'rs5388' ? 'GH1' : test.rsid === 'rs5515' ? 'KLK1' : 'GH1';
  const genotype = 'AG';
  
  if (meaningful) {
    console.log(`${test.rsid} (${genotype}): This variant in ${gene} is associated with ${meaningful}.`);
  } else {
    console.log(`${test.rsid} (${genotype}): Unknown significance variant in ${gene}.`);
  }
});

console.log('\n');
