/**
 * PGx Genotype Mapper Tests
 * Tests rsID → star allele → GenotypeCall mapping.
 */
import { describe, it, expect } from 'vitest';
import { buildGenotypeCalls } from '../pgx-genotype-mapper';

describe('buildGenotypeCalls', () => {
  it('rs3892097 AA (CYP2D6 *4/*4) → poor metabolizer diplotype', () => {
    const variants = { 'rs3892097': { genotype: 'AA' } };
    const calls = buildGenotypeCalls(variants as any);
    const cyp2d6 = calls.find(c => c.gene === 'CYP2D6');
    expect(cyp2d6).toBeDefined();
    // AA = homozygous alt = both *4 alleles
    expect(cyp2d6!.allele1).toBe('*4');
    expect(cyp2d6!.allele2).toBe('*4');
    expect(cyp2d6!.diplotype).toBe('*4/*4');
  });

  it('rs3892097 GA (CYP2D6 *1/*4) → one *4 + one reference', () => {
    // G is reference, A is alt for rs3892097
    const variants = { 'rs3892097': { genotype: 'GA' } };
    const calls = buildGenotypeCalls(variants as any);
    const cyp2d6 = calls.find(c => c.gene === 'CYP2D6');
    expect(cyp2d6).toBeDefined();
    // One alt allele → one *4, one *1 reference
    const alleles = [cyp2d6!.allele1, cyp2d6!.allele2];
    expect(alleles).toContain('*4');
    expect(alleles).toContain('*1');
  });

  it('rs4244285 AA (CYP2C19 *2/*2) → poor metabolizer', () => {
    const variants = { 'rs4244285': { genotype: 'AA' } };
    const calls = buildGenotypeCalls(variants as any);
    const cyp2c19 = calls.find(c => c.gene === 'CYP2C19');
    expect(cyp2c19).toBeDefined();
    expect(cyp2c19!.allele1).toBe('*2');
    expect(cyp2c19!.allele2).toBe('*2');
  });

  it('rs12248560 TT (CYP2C19 *17/*17) → ultrarapid', () => {
    const variants = { 'rs12248560': { genotype: 'TT' } };
    const calls = buildGenotypeCalls(variants as any);
    const cyp2c19 = calls.find(c => c.gene === 'CYP2C19');
    expect(cyp2c19).toBeDefined();
    expect(cyp2c19!.allele1).toBe('*17');
    expect(cyp2c19!.allele2).toBe('*17');
  });

  it('No PGx variants → empty calls', () => {
    const variants = { 'rs999999999': { genotype: 'GG' } };
    const calls = buildGenotypeCalls(variants as any);
    expect(calls).toHaveLength(0);
  });

  it('Invalid/no-call genotype skipped', () => {
    const variants = {
      'rs3892097': { genotype: '--' },
    };
    const calls = buildGenotypeCalls(variants as any);
    expect(calls).toHaveLength(0);
  });

  it('Multiple genes extracted from one variant set', () => {
    const variants = {
      'rs3892097': { genotype: 'AA' },   // CYP2D6 *4
      'rs4244285': { genotype: 'AA' },   // CYP2C19 *2
      'rs1799853': { genotype: 'TT' },   // CYP2C9 *2
    };
    const calls = buildGenotypeCalls(variants as any);
    const genes = calls.map(c => c.gene);
    expect(genes).toContain('CYP2D6');
    expect(genes).toContain('CYP2C19');
    expect(genes).toContain('CYP2C9');
  });
});
