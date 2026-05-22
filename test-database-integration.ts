/**
 * Test Database Integration
 * Verifies that ClinVar and dbSNP integration is working correctly
 */

import { queryClinVar } from './src/lib/clinvar';
import { queryDbSNP } from './src/lib/dbsnp';
import { verifyVariant } from './src/lib/variant-verification';

async function testIntegration() {
  console.log('\n🧬 Testing Database Integration\n');
  console.log('='.repeat(60));
  
  // Test variants with known clinical significance
  const testVariants = [
    { rsid: 'rs429358', name: 'APOE (Alzheimer\'s)', genotype: 'CC' },
    { rsid: 'rs1815739', name: 'ACTN3 (Muscle type)', genotype: 'CT' },
    { rsid: 'rs4988235', name: 'LCT (Lactose)', genotype: 'AG' },
    { rsid: 'rs671', name: 'ALDH2 (Alcohol)', genotype: 'AG' },
    { rsid: 'rs1801133', name: 'MTHFR (Folate)', genotype: 'CT' },
  ];
  
  for (const variant of testVariants) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`Testing: ${variant.rsid} - ${variant.name}`);
    console.log('='.repeat(60));
    
    try {
      // Test ClinVar
      console.log('\n📊 ClinVar Query:');
      const clinvarResult = await queryClinVar(variant.rsid);
      if (clinvarResult) {
        console.log(`  ✓ Found in ClinVar`);
        console.log(`  Clinical Significance: ${clinvarResult.clinicalSignificance}`);
        console.log(`  Review Status: ${clinvarResult.reviewStatus}`);
        if (clinvarResult.conditions.length > 0) {
          console.log(`  Conditions: ${clinvarResult.conditions.join(', ')}`);
        }
        console.log(`  Last Evaluated: ${clinvarResult.lastEvaluated}`);
      } else {
        console.log(`  ✗ Not found in ClinVar`);
      }
      
      // Wait to respect rate limits
      await new Promise(resolve => setTimeout(resolve, 600));
      
      // Test dbSNP
      console.log('\n🧬 dbSNP Query:');
      const dbsnpResult = await queryDbSNP(variant.rsid);
      if (dbsnpResult) {
        console.log(`  ✓ Found in dbSNP`);
        console.log(`  Gene: ${dbsnpResult.gene || 'Unknown'}`);
        console.log(`  Location: chr${dbsnpResult.chromosome}:${dbsnpResult.position?.toLocaleString()}`);
        if (dbsnpResult.maf) {
          console.log(`  MAF: ${(dbsnpResult.maf * 100).toFixed(2)}%`);
        }
        if (dbsnpResult.alleles.length > 0) {
          console.log(`  Alleles: ${dbsnpResult.alleles.join(', ')}`);
        }
      } else {
        console.log(`  ✗ Not found in dbSNP`);
      }
      
      // Wait to respect rate limits
      await new Promise(resolve => setTimeout(resolve, 600));
      
      // Test combined verification
      console.log('\n✅ Combined Verification:');
      const verified = await verifyVariant(variant.rsid, variant.genotype);
      console.log(`  ClinVar Verified: ${verified.clinvarVerified ? '✓' : '✗'}`);
      console.log(`  dbSNP Verified: ${verified.dbsnpVerified ? '✓' : '✗'}`);
      console.log(`  Fully Verified: ${verified.fullyVerified ? '✓' : '✗'}`);
      console.log(`  Risk Level: ${verified.riskLevel.toUpperCase()}`);
      console.log(`  Requires Counseling: ${verified.requiresCounseling ? 'YES' : 'NO'}`);
      
      // Wait before next variant
      await new Promise(resolve => setTimeout(resolve, 1000));
      
    } catch (error) {
      console.error(`\n❌ Error testing ${variant.rsid}:`, error);
    }
  }
  
  console.log(`\n${'='.repeat(60)}`);
  console.log('✅ Integration Test Complete!');
  console.log('='.repeat(60));
  console.log('\nNext Steps:');
  console.log('1. Restart your dev server: npm run dev');
  console.log('2. Upload a DNA file');
  console.log('3. Check console for verification messages');
  console.log('4. View results with database verification badges\n');
}

// Run the test
testIntegration().catch(console.error);
