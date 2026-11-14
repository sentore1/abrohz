/**
 * CPIC Engine Tests
 * Tests deterministic genotype-to-dose rules.
 * These are clinical safety tests — failures mean wrong drug recommendations.
 */
import { describe, it, expect } from 'vitest';
import {
  calculateActivityScore,
  getPhenotype,
  getCpicRecommendations,
  getAllCpicRecommendations,
  getContraindicatedDrugs,
  type GenotypeCall,
} from '../cpic-engine';

// ─────────────────────────────────────────────────────────────
// Activity Score Tests
// ─────────────────────────────────────────────────────────────

describe('calculateActivityScore', () => {
  it('CYP2D6 *1/*1 = 2.0 (normal)', () => {
    const call: GenotypeCall = { gene: 'CYP2D6', allele1: '*1', allele2: '*1', diplotype: '*1/*1', source: 'test' };
    expect(calculateActivityScore(call)).toBe(2.0);
  });

  it('CYP2D6 *4/*4 = 0 (poor metabolizer — both alleles no function)', () => {
    const call: GenotypeCall = { gene: 'CYP2D6', allele1: '*4', allele2: '*4', diplotype: '*4/*4', source: 'test' };
    expect(calculateActivityScore(call)).toBe(0);
  });

  it('CYP2D6 *1/*4 = 1.0 (heterozygous, intermediate)', () => {
    const call: GenotypeCall = { gene: 'CYP2D6', allele1: '*1', allele2: '*4', diplotype: '*1/*4', source: 'test' };
    expect(calculateActivityScore(call)).toBe(1.0);
  });

  it('CYP2C19 *17/*17 = 3.0 (ultrarapid)', () => {
    const call: GenotypeCall = { gene: 'CYP2C19', allele1: '*17', allele2: '*17', diplotype: '*17/*17', source: 'test' };
    expect(calculateActivityScore(call)).toBe(3.0);
  });

  it('CYP2C19 *2/*2 = 0 (poor — no function)', () => {
    const call: GenotypeCall = { gene: 'CYP2C19', allele1: '*2', allele2: '*2', diplotype: '*2/*2', source: 'test' };
    expect(calculateActivityScore(call)).toBe(0);
  });

  it('DPYD *2A/*2A = 0 (no function — 5-FU contraindicated)', () => {
    const call: GenotypeCall = { gene: 'DPYD', allele1: '*2A', allele2: '*2A', diplotype: '*2A/*2A', source: 'test' };
    expect(calculateActivityScore(call)).toBe(0);
  });

  it('TPMT *3A/*3A = 0 (no function — azathioprine contraindicated)', () => {
    const call: GenotypeCall = { gene: 'TPMT', allele1: '*3A', allele2: '*3A', diplotype: '*3A/*3A', source: 'test' };
    expect(calculateActivityScore(call)).toBe(0);
  });

  it('Unknown gene returns -1', () => {
    const call: GenotypeCall = { gene: 'UNKNOWN_GENE', allele1: '*1', allele2: '*1', diplotype: '*1/*1', source: 'test' };
    expect(calculateActivityScore(call)).toBe(-1);
  });
});

// ─────────────────────────────────────────────────────────────
// Phenotype Tests
// ─────────────────────────────────────────────────────────────

describe('getPhenotype', () => {
  it('CYP2D6 *4/*4 → poor', () => {
    const call: GenotypeCall = { gene: 'CYP2D6', allele1: '*4', allele2: '*4', diplotype: '*4/*4', source: 'test' };
    expect(getPhenotype(call)).toBe('poor');
  });

  it('CYP2D6 *1/*1 → normal', () => {
    const call: GenotypeCall = { gene: 'CYP2D6', allele1: '*1', allele2: '*1', diplotype: '*1/*1', source: 'test' };
    expect(getPhenotype(call)).toBe('normal');
  });

  it('CYP2D6 *1/*4 → intermediate', () => {
    const call: GenotypeCall = { gene: 'CYP2D6', allele1: '*1', allele2: '*4', diplotype: '*1/*4', source: 'test' };
    expect(getPhenotype(call)).toBe('intermediate');
  });

  it('CYP2C19 *17/*17 → ultrarapid', () => {
    const call: GenotypeCall = { gene: 'CYP2C19', allele1: '*17', allele2: '*17', diplotype: '*17/*17', source: 'test' };
    expect(getPhenotype(call)).toBe('ultrarapid');
  });

  it('CYP2C19 *2/*2 → poor', () => {
    const call: GenotypeCall = { gene: 'CYP2C19', allele1: '*2', allele2: '*2', diplotype: '*2/*2', source: 'test' };
    expect(getPhenotype(call)).toBe('poor');
  });

  it('DPYD *2A/*2A → poor', () => {
    const call: GenotypeCall = { gene: 'DPYD', allele1: '*2A', allele2: '*2A', diplotype: '*2A/*2A', source: 'test' };
    expect(getPhenotype(call)).toBe('poor');
  });
});

// ─────────────────────────────────────────────────────────────
// Drug Recommendation Tests — Clinical Safety Critical
// ─────────────────────────────────────────────────────────────

describe('getCpicRecommendations — clinical safety rules', () => {
  it('CYP2D6 poor → codeine CONTRAINDICATED', () => {
    const call: GenotypeCall = { gene: 'CYP2D6', allele1: '*4', allele2: '*4', diplotype: '*4/*4', source: 'test' };
    const recs = getCpicRecommendations(call);
    const codeine = recs.find(r => r.drug === 'codeine');
    expect(codeine).toBeDefined();
    expect(codeine!.doseAdjustment).toBe('avoid');
    expect(codeine!.classification).toBe('actionable');
  });

  it('CYP2D6 ultrarapid → codeine CONTRAINDICATED (fatal overdose risk)', () => {
    // *1/*1 with copy number duplication = ultrarapid
    const call: GenotypeCall = { gene: 'CYP2D6', allele1: '*1', allele2: '*1', diplotype: '*1/*1', copyNumber: 3, source: 'test' };
    const recs = getCpicRecommendations(call);
    const codeine = recs.find(r => r.drug === 'codeine');
    expect(codeine).toBeDefined();
    expect(codeine!.doseAdjustment).toBe('avoid');
    expect(codeine!.classification).toBe('contraindicated');
  });

  it('CYP2C19 poor → clopidogrel dose adjustment needed', () => {
    const call: GenotypeCall = { gene: 'CYP2C19', allele1: '*2', allele2: '*2', diplotype: '*2/*2', source: 'test' };
    const recs = getCpicRecommendations(call);
    const clop = recs.find(r => r.drug === 'clopidogrel');
    expect(clop).toBeDefined();
    expect(clop!.doseAdjustment).toBe('avoid');
    expect(clop!.alertLevel).toBe('danger');
  });

  it('DPYD poor → fluorouracil CONTRAINDICATED', () => {
    const call: GenotypeCall = { gene: 'DPYD', allele1: '*2A', allele2: '*2A', diplotype: '*2A/*2A', source: 'test' };
    const recs = getCpicRecommendations(call);
    const fu = recs.find(r => r.drug === 'fluorouracil');
    expect(fu).toBeDefined();
    expect(fu!.classification).toBe('contraindicated');
    expect(fu!.alertLevel).toBe('danger');
  });

  it('TPMT poor → azathioprine CONTRAINDICATED (myelosuppression risk)', () => {
    const call: GenotypeCall = { gene: 'TPMT', allele1: '*3A', allele2: '*3A', diplotype: '*3A/*3A', source: 'test' };
    const recs = getCpicRecommendations(call);
    const aza = recs.find(r => r.drug === 'azathioprine');
    expect(aza).toBeDefined();
    expect(aza!.classification).toBe('contraindicated');
  });

  it('CYP2C9 poor → warfarin dose DECREASE needed', () => {
    const call: GenotypeCall = { gene: 'CYP2C9', allele1: '*3', allele2: '*3', diplotype: '*3/*3', source: 'test' };
    const recs = getCpicRecommendations(call);
    const warfarin = recs.find(r => r.drug === 'warfarin');
    expect(warfarin).toBeDefined();
    expect(warfarin!.doseAdjustment).toBe('decrease');
  });

  it('CYP2D6 normal → codeine OK at standard dose', () => {
    const call: GenotypeCall = { gene: 'CYP2D6', allele1: '*1', allele2: '*1', diplotype: '*1/*1', source: 'test' };
    const recs = getCpicRecommendations(call);
    const codeine = recs.find(r => r.drug === 'codeine');
    expect(codeine).toBeDefined();
    expect(codeine!.doseAdjustment).toBe('none');
    expect(codeine!.classification).toBe('normal');
  });

  it('SLCO1B1 poor → simvastatin dose reduction needed', () => {
    const call: GenotypeCall = { gene: 'SLCO1B1', allele1: '*5', allele2: '*5', diplotype: '*5/*5', source: 'test' };
    const recs = getCpicRecommendations(call);
    const simva = recs.find(r => r.drug === 'simvastatin');
    expect(simva).toBeDefined();
    expect(simva!.doseAdjustment).toBe('decrease');
  });
});

// ─────────────────────────────────────────────────────────────
// Contraindicated Drug List Tests
// ─────────────────────────────────────────────────────────────

describe('getContraindicatedDrugs', () => {
  it('Poor CYP2D6 + Poor DPYD → codeine and fluorouracil both contraindicated', () => {
    const calls: GenotypeCall[] = [
      { gene: 'CYP2D6', allele1: '*4', allele2: '*4', diplotype: '*4/*4', source: 'test' },
      { gene: 'DPYD', allele1: '*2A', allele2: '*2A', diplotype: '*2A/*2A', source: 'test' },
    ];
    const contraindicated = getContraindicatedDrugs(calls);
    expect(contraindicated).toContain('fluorouracil');
    expect(contraindicated).toContain('capecitabine');
  });

  it('Normal metabolizer → no contraindications', () => {
    const calls: GenotypeCall[] = [
      { gene: 'CYP2D6', allele1: '*1', allele2: '*1', diplotype: '*1/*1', source: 'test' },
      { gene: 'CYP2C19', allele1: '*1', allele2: '*1', diplotype: '*1/*1', source: 'test' },
    ];
    const contraindicated = getContraindicatedDrugs(calls);
    expect(contraindicated).toHaveLength(0);
  });
});
