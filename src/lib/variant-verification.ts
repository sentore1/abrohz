/**
 * Combined Variant Verification
 * Integrates ClinVar and dbSNP for comprehensive variant validation
 */

import { queryClinVar, queryClinVarBatch, type ClinVarResult, getRiskLevel, requiresCounseling } from './clinvar';
import { queryDbSNP, queryDbSNPBatch, type DbSNPResult, getFrequencyCategory } from './dbsnp';

export interface VerifiedVariant {
  rsid: string;
  genotype: string;
  
  // Verification status
  clinvarVerified: boolean;
  dbsnpVerified: boolean;
  fullyVerified: boolean;
  
  // ClinVar data
  clinicalSignificance?: string;
  reviewStatus?: string;
  conditions?: string[];
  lastEvaluated?: string;
  
  // dbSNP data
  gene?: string;
  chromosome?: string;
  position?: number;
  maf?: number;
  frequencyCategory?: string;
  
  // Derived insights
  riskLevel: 'high' | 'medium' | 'low' | 'unknown';
  requiresCounseling: boolean;
  verificationTimestamp: string;
}

/**
 * Verify a single variant against both databases
 */
export async function verifyVariant(
  rsid: string,
  genotype: string
): Promise<VerifiedVariant> {
  console.log(`[Verification] Verifying ${rsid}...`);
  
  // Query both databases in parallel
  const [clinvarResult, dbsnpResult] = await Promise.all([
    queryClinVar(rsid),
    queryDbSNP(rsid)
  ]);
  
  const verified: VerifiedVariant = {
    rsid,
    genotype,
    clinvarVerified: clinvarResult?.verified || false,
    dbsnpVerified: dbsnpResult?.verified || false,
    fullyVerified: (clinvarResult?.verified || false) && (dbsnpResult?.verified || false),
    riskLevel: 'unknown',
    requiresCounseling: false,
    verificationTimestamp: new Date().toISOString()
  };
  
  // Add ClinVar data
  if (clinvarResult) {
    verified.clinicalSignificance = clinvarResult.clinicalSignificance;
    verified.reviewStatus = clinvarResult.reviewStatus;
    verified.conditions = clinvarResult.conditions;
    verified.lastEvaluated = clinvarResult.lastEvaluated;
    verified.riskLevel = getRiskLevel(clinvarResult.clinicalSignificance);
    verified.requiresCounseling = requiresCounseling(clinvarResult);
  }
  
  // Add dbSNP data
  if (dbsnpResult) {
    verified.gene = dbsnpResult.gene || undefined;
    verified.chromosome = dbsnpResult.chromosome || undefined;
    verified.position = dbsnpResult.position || undefined;
    verified.maf = dbsnpResult.maf || undefined;
    verified.frequencyCategory = getFrequencyCategory(dbsnpResult.maf);
  }
  
  console.log(`[Verification] ✓ ${rsid}: ClinVar=${verified.clinvarVerified}, dbSNP=${verified.dbsnpVerified}`);
  return verified;
}

/**
 * Verify multiple variants with progress tracking
 */
export async function verifyVariantsBatch(
  variants: Array<{ rsid: string; genotype: string }>,
  onProgress?: (current: number, total: number, phase: string) => void
): Promise<Map<string, VerifiedVariant>> {
  const results = new Map<string, VerifiedVariant>();
  const rsids = variants.map(v => v.rsid);
  
  console.log(`[Verification] Starting batch verification for ${rsids.length} variants`);
  
  // Phase 1: Query ClinVar
  if (onProgress) onProgress(0, rsids.length, 'ClinVar');
  const clinvarResults = await queryClinVarBatch(rsids, (current, total) => {
    if (onProgress) onProgress(current, total, 'ClinVar');
  });
  
  // Phase 2: Query dbSNP
  if (onProgress) onProgress(0, rsids.length, 'dbSNP');
  const dbsnpResults = await queryDbSNPBatch(rsids, (current, total) => {
    if (onProgress) onProgress(current, total, 'dbSNP');
  });
  
  // Phase 3: Combine results
  if (onProgress) onProgress(0, variants.length, 'Combining');
  
  variants.forEach((variant, index) => {
    const clinvarResult = clinvarResults.get(variant.rsid);
    const dbsnpResult = dbsnpResults.get(variant.rsid);
    
    const verified: VerifiedVariant = {
      rsid: variant.rsid,
      genotype: variant.genotype,
      clinvarVerified: clinvarResult?.verified || false,
      dbsnpVerified: dbsnpResult?.verified || false,
      fullyVerified: (clinvarResult?.verified || false) && (dbsnpResult?.verified || false),
      riskLevel: 'unknown',
      requiresCounseling: false,
      verificationTimestamp: new Date().toISOString()
    };
    
    // Add ClinVar data
    if (clinvarResult) {
      verified.clinicalSignificance = clinvarResult.clinicalSignificance;
      verified.reviewStatus = clinvarResult.reviewStatus;
      verified.conditions = clinvarResult.conditions;
      verified.lastEvaluated = clinvarResult.lastEvaluated;
      verified.riskLevel = getRiskLevel(clinvarResult.clinicalSignificance);
      verified.requiresCounseling = requiresCounseling(clinvarResult);
    }
    
    // Add dbSNP data
    if (dbsnpResult) {
      verified.gene = dbsnpResult.gene || undefined;
      verified.chromosome = dbsnpResult.chromosome || undefined;
      verified.position = dbsnpResult.position || undefined;
      verified.maf = dbsnpResult.maf || undefined;
      verified.frequencyCategory = getFrequencyCategory(dbsnpResult.maf);
    }
    
    results.set(variant.rsid, verified);
    
    if (onProgress) onProgress(index + 1, variants.length, 'Combining');
  });
  
  const verifiedCount = Array.from(results.values()).filter(v => v.fullyVerified).length;
  console.log(`[Verification] Batch complete: ${verifiedCount}/${variants.length} fully verified`);
  
  return results;
}

/**
 * Get verification summary statistics
 */
export function getVerificationStats(verifiedVariants: Map<string, VerifiedVariant>) {
  const total = verifiedVariants.size;
  let clinvarVerified = 0;
  let dbsnpVerified = 0;
  let fullyVerified = 0;
  let highRisk = 0;
  let requiresCounseling = 0;
  
  verifiedVariants.forEach(variant => {
    if (variant.clinvarVerified) clinvarVerified++;
    if (variant.dbsnpVerified) dbsnpVerified++;
    if (variant.fullyVerified) fullyVerified++;
    if (variant.riskLevel === 'high') highRisk++;
    if (variant.requiresCounseling) requiresCounseling++;
  });
  
  return {
    total,
    clinvarVerified,
    dbsnpVerified,
    fullyVerified,
    highRisk,
    requiresCounseling,
    clinvarRate: total > 0 ? Math.round((clinvarVerified / total) * 100) : 0,
    dbsnpRate: total > 0 ? Math.round((dbsnpVerified / total) * 100) : 0,
    verificationRate: total > 0 ? Math.round((fullyVerified / total) * 100) : 0
  };
}

/**
 * Filter variants by verification status
 */
export function filterByVerification(
  verifiedVariants: Map<string, VerifiedVariant>,
  filter: 'all' | 'verified' | 'unverified' | 'high-risk' | 'needs-counseling'
): VerifiedVariant[] {
  const variants = Array.from(verifiedVariants.values());
  
  switch (filter) {
    case 'verified':
      return variants.filter(v => v.fullyVerified);
    case 'unverified':
      return variants.filter(v => !v.fullyVerified);
    case 'high-risk':
      return variants.filter(v => v.riskLevel === 'high');
    case 'needs-counseling':
      return variants.filter(v => v.requiresCounseling);
    default:
      return variants;
  }
}
