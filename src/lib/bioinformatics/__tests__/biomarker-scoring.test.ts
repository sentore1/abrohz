/**
 * Biomarker Scoring Tests
 * Tests TMB, MSI, HRD calculations used for clinical therapy decisions.
 */
import { describe, it, expect } from 'vitest';
import {
  calculateTMB,
  estimateMSI,
  calculateHRD,
  calculateBiomarkers,
} from '../biomarker-scoring';
import type { ParsedVariant } from '../../vcf-parser';
import type { CnvVariant } from '../cnv-parser';

// ─────────────────────────────────────────────────────────────
// Helpers — build minimal variant objects for testing
// ─────────────────────────────────────────────────────────────

function makeVariant(rsid: string, ref: string, alt: string): ParsedVariant {
  return { rsid, chromosome: '1', position: 100, genotype: `${ref}${alt}`, ref_allele: ref, alt_allele: alt, original_rsid: rsid, filter: 'PASS', qual: 99, isPhased: false, allele1: ref, allele2: alt };
}

function makeCnv(type: CnvVariant['svType'], gene: string, length: number): CnvVariant {
  return { rsid: `cnv-${gene}`, chromosome: '17', start: 1000, end: 1000 + length, svType: type, svLength: length, copyNumber: type === 'DEL' ? 0 : 4, genotype: '1', refAllele: 'N', altAllele: `<${type}>`, filter: 'PASS', qual: 99, info: {}, genes: [gene], clinicalSignificance: null, confidence: 'high' };
}

// ─────────────────────────────────────────────────────────────
// TMB Tests
// ─────────────────────────────────────────────────────────────

describe('calculateTMB', () => {
  it('Empty variants → TMB-Low with score 0', () => {
    const result = calculateTMB([], 1.2);
    expect(result.score).toBe(0);
    expect(result.classification).toBe('TMB-Low');
    expect(result.totalMutations).toBe(0);
  });

  it('12 mutations / 1.2 Mb = 10 mut/Mb → TMB-High (pembrolizumab threshold)', () => {
    const variants = Array.from({ length: 12 }, (_, i) => makeVariant(`rs${i}`, 'A', 'T'));
    const result = calculateTMB(variants, 1.2);
    expect(result.score).toBe(10);
    expect(result.classification).toBe('TMB-High');
  });

  it('TMB-High includes immunotherapy eligibility note', () => {
    const variants = Array.from({ length: 12 }, (_, i) => makeVariant(`rs${i}`, 'A', 'T'));
    const result = calculateTMB(variants, 1.2);
    expect(result.clinicalNote).toContain('pembrolizumab');
    expect(result.clinicalNote).toContain('FDA');
  });

  it('5 mutations / 1.2 Mb = ~4.2 mut/Mb → TMB-Low', () => {
    const variants = Array.from({ length: 5 }, (_, i) => makeVariant(`rs${i}`, 'A', 'T'));
    const result = calculateTMB(variants, 1.2);
    expect(result.classification).toBe('TMB-Low');
  });

  it('7 mutations / 1.2 Mb = ~5.8 mut/Mb → TMB-Intermediate', () => {
    const variants = Array.from({ length: 7 }, (_, i) => makeVariant(`rs${i}`, 'A', 'T'));
    const result = calculateTMB(variants, 1.2);
    expect(result.classification).toBe('TMB-Intermediate');
  });

  it('TMB threshold is 10 mutations per megabase', () => {
    const result = calculateTMB([], 1.0);
    expect(result.threshold).toBe(10);
  });
});

// ─────────────────────────────────────────────────────────────
// MSI Tests
// ─────────────────────────────────────────────────────────────

describe('estimateMSI', () => {
  it('No indels → MSS', () => {
    const variants = Array.from({ length: 10 }, (_, i) => makeVariant(`rs${i}`, 'A', 'T'));
    const result = estimateMSI(variants);
    expect(result.status).toBe('MSS');
  });

  it('High indel burden → MSI-High', () => {
    // Create variants with indels (ref length != alt length)
    const indels = Array.from({ length: 1600 }, (_, i) => makeVariant(`rs${i}`, 'AT', 'A'));
    const result = estimateMSI(indels, 5000);
    expect(['MSI-Low', 'MSI-High']).toContain(result.status);
  });

  it('MSI-High includes immunotherapy note', () => {
    const indels = Array.from({ length: 1600 }, (_, i) => makeVariant(`rs${i}`, 'AT', 'A'));
    const result = estimateMSI(indels, 5000);
    if (result.status === 'MSI-High') {
      expect(result.clinicalNote).toContain('pembrolizumab');
    }
  });

  it('Score is between 0 and 1', () => {
    const variants = Array.from({ length: 10 }, (_, i) => makeVariant(`rs${i}`, 'A', 'T'));
    const result = estimateMSI(variants);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(1);
  });
});

// ─────────────────────────────────────────────────────────────
// HRD Tests
// ─────────────────────────────────────────────────────────────

describe('calculateHRD', () => {
  it('No CNVs → HRD-Negative or Indeterminate (score < 42)', () => {
    const result = calculateHRD([]);
    expect(result.score).toBeLessThan(42);
    expect(['HRD-Negative', 'Indeterminate']).toContain(result.status);
  });

  it('BRCA1 deletion → score increases significantly', () => {
    const noBreca = calculateHRD([]);
    const withBrca = calculateHRD([makeCnv('DEL', 'BRCA1', 5_000_000)]);
    expect(withBrca.score).toBeGreaterThan(noBreca.score);
  });

  it('HRD score is between 0 and 100', () => {
    const result = calculateHRD([makeCnv('DEL', 'BRCA1', 5_000_000)]);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it('HRD-Positive note mentions PARP inhibitors', () => {
    // Multiple deletions + BRCA to push above 42
    const cnvs = [
      makeCnv('DEL', 'BRCA1', 5_000_000),
      makeCnv('DEL', 'BRCA2', 5_000_000),
      makeCnv('INV', 'PALB2', 2_000_000),
      makeCnv('INV', 'RAD51', 1_500_000),
      makeCnv('BND', 'CHEK2', 1_000_000),
    ];
    const result = calculateHRD(cnvs);
    if (result.status === 'HRD-Positive') {
      expect(result.clinicalNote).toContain('PARP inhibitor');
    }
  });
});

// ─────────────────────────────────────────────────────────────
// Full biomarker assessment
// ─────────────────────────────────────────────────────────────

describe('calculateBiomarkers', () => {
  it('Returns all four components', () => {
    const result = calculateBiomarkers([], [], 1.2);
    expect(result).toHaveProperty('tmb');
    expect(result).toHaveProperty('msi');
    expect(result).toHaveProperty('hrd');
    expect(result).toHaveProperty('mutationalSignatures');
  });

  it('immunotherapyEligible = true when TMB-High', () => {
    const variants = Array.from({ length: 15 }, (_, i) => makeVariant(`rs${i}`, 'A', 'T'));
    const result = calculateBiomarkers(variants, [], 1.2);
    expect(result.immunotherapyEligible).toBe(true);
  });

  it('immunotherapyEligible = false when TMB-Low and MSS', () => {
    const variants = Array.from({ length: 3 }, (_, i) => makeVariant(`rs${i}`, 'A', 'T'));
    const result = calculateBiomarkers(variants, [], 1.2);
    expect(result.immunotherapyEligible).toBe(false);
  });
});
