/**
 * Diagnostic script to test the filtering logic
 * Run: node diagnose-filtering.js
 */

// Simulate 100K results from backend with various risk levels
const testResults = [];

// Realistic distribution from ClinVar database:
// - 95% Unknown
// - 3% Benign/Likely benign
// - 1.5% Uncertain significance
// - 0.5% Pathogenic/Likely pathogenic

for (let i = 0; i < 100000; i++) {
  const rand = Math.random();
  let risk_level, clinical_significance;
  
  if (rand < 0.005) {
    // 0.5% pathogenic
    risk_level = 'high';
    clinical_significance = 'Pathogenic';
  } else if (rand < 0.015) {
    // 1% likely pathogenic  
    risk_level = 'medium';
    clinical_significance = 'Likely pathogenic';
  } else if (rand < 0.030) {
    // 1.5% uncertain
    risk_level = 'unknown';
    clinical_significance = 'Uncertain significance';
  } else if (rand < 0.060) {
    // 3% benign
    risk_level = 'low';
    clinical_significance = 'Benign';
  } else {
    // 94% unknown (like our actual database)
    risk_level = 'unknown';
    clinical_significance = 'Unknown';
  }
  
  testResults.push({
    rsid: `rs${1000000 + i}`,
    risk_level: risk_level,
    clinical_significance: clinical_significance,
    gene_symbol: i % 100 === 0 ? 'APOE' : undefined,
    drug_response: i % 500 === 0 ? { drugs: ['test'] } : undefined,
  });
}

console.log('\n=== INPUT DISTRIBUTION ===');
const inputCounts = {
  high: testResults.filter(v => v.risk_level === 'high').length,
  medium: testResults.filter(v => v.risk_level === 'medium').length,
  low: testResults.filter(v => v.risk_level === 'low').length,
  unknown: testResults.filter(v => v.risk_level === 'unknown').length,
  pathogenic: testResults.filter(v => v.clinical_significance === 'Pathogenic' || v.clinical_significance === 'Likely pathogenic').length,
  drug: testResults.filter(v => v.drug_response).length,
};

console.log(`High risk: ${inputCounts.high.toLocaleString()}`);
console.log(`Medium risk: ${inputCounts.medium.toLocaleString()}`);
console.log(`Low risk: ${inputCounts.low.toLocaleString()}`);
console.log(`Unknown: ${inputCounts.unknown.toLocaleString()}`);
console.log(`Pathogenic: ${inputCounts.pathogenic.toLocaleString()}`);
console.log(`Drug response: ${inputCounts.drug.toLocaleString()}`);
console.log(`Total: ${testResults.length.toLocaleString()}`);

// Apply the filtering logic
const MAX_PER_SECTION = 100000;
const MAX_LOW_RISK = 50000;

function filterVariants(variants) {
  // Sort by priority
  const priority = {
    high: 0, medium: 1, moderate: 1, low: 2, normal: 3, neutral: 3, unknown: 4
  };
  
  variants.sort((a, b) => 
    (priority[a.risk_level?.toLowerCase()] ?? 4) - 
    (priority[b.risk_level?.toLowerCase()] ?? 4)
  );
  
  const kept = [];
  let lowRiskCount = 0;
  
  for (const variant of variants) {
    if (kept.length >= MAX_PER_SECTION) break;
    
    const risk = (variant.risk_level || 'unknown').toLowerCase();
    
    // Always keep high/medium risk
    if (risk === 'high' || risk === 'medium' || risk === 'moderate') {
      kept.push(variant);
    } 
    // Always keep pathogenic
    else if (
      variant.clinical_significance === 'Pathogenic' ||
      variant.clinical_significance === 'Likely pathogenic'
    ) {
      kept.push(variant);
    }
    // Always keep drug response
    else if (variant.drug_response) {
      kept.push(variant);
    }
    // Keep low risk up to limit
    else if (lowRiskCount < MAX_LOW_RISK) {
      kept.push(variant);
      lowRiskCount++;
    }
  }
  
  return kept;
}

const filtered = filterVariants([...testResults]);

console.log('\n=== OUTPUT AFTER FILTERING ===');
const outputCounts = {
  high: filtered.filter(v => v.risk_level === 'high').length,
  medium: filtered.filter(v => v.risk_level === 'medium').length,
  low: filtered.filter(v => v.risk_level === 'low').length,
  unknown: filtered.filter(v => v.risk_level === 'unknown').length,
  pathogenic: filtered.filter(v => v.clinical_significance === 'Pathogenic' || v.clinical_significance === 'Likely pathogenic').length,
  drug: filtered.filter(v => v.drug_response).length,
};

console.log(`High risk: ${outputCounts.high.toLocaleString()} (${((outputCounts.high/filtered.length)*100).toFixed(1)}%)`);
console.log(`Medium risk: ${outputCounts.medium.toLocaleString()} (${((outputCounts.medium/filtered.length)*100).toFixed(1)}%)`);
console.log(`Low risk: ${outputCounts.low.toLocaleString()} (${((outputCounts.low/filtered.length)*100).toFixed(1)}%)`);
console.log(`Unknown: ${outputCounts.unknown.toLocaleString()} (${((outputCounts.unknown/filtered.length)*100).toFixed(1)}%)`);
console.log(`Pathogenic: ${outputCounts.pathogenic.toLocaleString()}`);
console.log(`Drug response: ${outputCounts.drug.toLocaleString()}`);
console.log(`Total kept: ${filtered.length.toLocaleString()} of ${testResults.length.toLocaleString()}`);

console.log('\n=== FILTERING SUMMARY ===');
console.log(`Reduction: ${testResults.length.toLocaleString()} → ${filtered.length.toLocaleString()}`);
console.log(`Kept: ${((filtered.length/testResults.length)*100).toFixed(1)}%`);
console.log(`Removed: ${((1 - filtered.length/testResults.length)*100).toFixed(1)}%`);

console.log('\n=== TEST RESULT ===');
if (filtered.length === 0) {
  console.log('❌ FAIL: All variants filtered out (would show "0 variants")');
} else if (filtered.length < 1000) {
  console.log('⚠️  WARNING: Very few variants kept (would show almost empty sections)');
} else {
  console.log(`✅ PASS: ${filtered.length.toLocaleString()} variants kept (good distribution)`);
}

// Test with 100% unknown (like our actual 1M file)
console.log('\n\n=== TEST CASE: 100% UNKNOWN (Like Actual 1M File) ===');
const allUnknown = [];
for (let i = 0; i < 100000; i++) {
  allUnknown.push({
    rsid: `rs${2000000 + i}`,
    risk_level: 'unknown',
    clinical_significance: 'Unknown',
  });
}

const filteredUnknown = filterVariants([...allUnknown]);
console.log(`Input: ${allUnknown.length.toLocaleString()} variants (all unknown)`);
console.log(`Output: ${filteredUnknown.length.toLocaleString()} variants kept`);
console.log(`Kept: ${((filteredUnknown.length/allUnknown.length)*100).toFixed(1)}%`);

if (filteredUnknown.length >= 50000) {
  console.log('✅ PASS: Filtering preserves up to 50K unknown variants');
} else if (filteredUnknown.length > 0) {
  console.log(`⚠️  WARNING: Only ${filteredUnknown.length.toLocaleString()} kept (expected 50K)`);
} else {
  console.log('❌ FAIL: All unknown variants filtered out!');
}

console.log('\n=== CONCLUSION ===');
if (filteredUnknown.length >= 50000) {
  console.log('✅ Filtering logic is working correctly');
  console.log('✅ 1M file should show "1,000,000 variants analyzed (50,000 significant)"');
} else {
  console.log('❌ Filtering logic needs adjustment');
  console.log('❌ 1M file would still show "0 variants analyzed"');
}
