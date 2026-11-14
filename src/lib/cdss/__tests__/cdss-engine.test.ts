/**
 * CDSS Rules Engine Tests
 * Tests deterministic FDA drug safety alerts.
 */
import { describe, it, expect } from 'vitest';
import { runCdssEngine, getCriticalAlerts, checkDrug, type AlertSeverity } from '../cdss-engine';
import type { GenotypeCall } from '../cpic-engine';

const SEVERITY_ORDER: AlertSeverity[] = ['info', 'caution', 'warning', 'danger', 'critical'];

describe('runCdssEngine', () => {
  it('CYP2D6 ultrarapid → critical codeine alert with FDA boxed warning', () => {
    const calls: GenotypeCall[] = [
      { gene: 'CYP2D6', allele1: '*1', allele2: '*1', diplotype: '*1/*1', copyNumber: 3, source: 'test' },
    ];
    const result = runCdssEngine(calls);
    const codeineAlert = result.alerts.find(a => a.drug === 'codeine');
    expect(codeineAlert).toBeDefined();
    expect(codeineAlert!.severity).toBe('critical');
    expect(codeineAlert!.fdaLabel).toBe('boxed_warning');
    expect(codeineAlert!.source).toBe('FDA');
    expect(result.highestSeverity).toBe('critical');
  });

  it('DPYD poor → critical 5-FU alert', () => {
    const calls: GenotypeCall[] = [
      { gene: 'DPYD', allele1: '*2A', allele2: '*2A', diplotype: '*2A/*2A', source: 'test' },
    ];
    const result = runCdssEngine(calls);
    const fuAlert = result.alerts.find(a => a.drug === 'fluorouracil');
    expect(fuAlert).toBeDefined();
    expect(fuAlert!.severity).toBe('critical');
    expect(fuAlert!.alertType).toBe('contraindication');
    expect(result.contraindicatedDrugs).toContain('fluorouracil');
    expect(result.contraindicatedDrugs).toContain('capecitabine');
  });

  it('CYP2C19 poor → danger clopidogrel alert', () => {
    const calls: GenotypeCall[] = [
      { gene: 'CYP2C19', allele1: '*2', allele2: '*2', diplotype: '*2/*2', source: 'test' },
    ];
    const result = runCdssEngine(calls);
    const clopAlert = result.alerts.find(a => a.drug === 'clopidogrel');
    expect(clopAlert).toBeDefined();
    expect(SEVERITY_ORDER.indexOf(clopAlert!.severity)).toBeGreaterThanOrEqual(SEVERITY_ORDER.indexOf('danger'));
    expect(result.contraindicatedDrugs.length).toBeGreaterThan(0);
  });

  it('TPMT poor → critical azathioprine and mercaptopurine alerts', () => {
    const calls: GenotypeCall[] = [
      { gene: 'TPMT', allele1: '*3A', allele2: '*3A', diplotype: '*3A/*3A', source: 'test' },
    ];
    const result = runCdssEngine(calls);
    expect(result.contraindicatedDrugs).toContain('azathioprine');
    expect(result.contraindicatedDrugs).toContain('mercaptopurine');
  });

  it('No PGx variants → no alerts', () => {
    const result = runCdssEngine([]);
    expect(result.alerts).toHaveLength(0);
    expect(result.contraindicatedDrugs).toHaveLength(0);
    expect(result.highestSeverity).toBe('info');
  });

  it('Multiple poor metabolizers → multiple contraindications in summary', () => {
    const calls: GenotypeCall[] = [
      { gene: 'CYP2D6', allele1: '*4', allele2: '*4', diplotype: '*4/*4', source: 'test' },
      { gene: 'DPYD', allele1: '*2A', allele2: '*2A', diplotype: '*2A/*2A', source: 'test' },
      { gene: 'TPMT', allele1: '*3A', allele2: '*3A', diplotype: '*3A/*3A', source: 'test' },
    ];
    const result = runCdssEngine(calls);
    expect(result.alerts.length).toBeGreaterThan(2);
    expect(result.contraindicatedDrugs.length).toBeGreaterThan(2);
  });

  it('CYP2C9 poor → dose modification recorded for warfarin', () => {
    const calls: GenotypeCall[] = [
      { gene: 'CYP2C9', allele1: '*3', allele2: '*3', diplotype: '*3/*3', source: 'test' },
    ];
    const result = runCdssEngine(calls);
    const warfarinMod = result.doseModifications.find(m => m.drug === 'warfarin');
    expect(warfarinMod).toBeDefined();
  });
});

describe('getCriticalAlerts', () => {
  it('Returns only critical/danger alerts', () => {
    const calls: GenotypeCall[] = [
      { gene: 'CYP2D6', allele1: '*1', allele2: '*1', diplotype: '*1/*1', copyNumber: 3, source: 'test' },
      { gene: 'SLCO1B1', allele1: '*5', allele2: '*5', diplotype: '*5/*5', source: 'test' },
    ];
    const critical = getCriticalAlerts(calls);
    // Every returned alert must be critical or danger
    critical.forEach(a => {
      expect(['critical', 'danger']).toContain(a.severity);
    });
  });
});

describe('checkDrug', () => {
  it('Checks a specific drug against genotype calls', () => {
    const calls: GenotypeCall[] = [
      { gene: 'CYP2D6', allele1: '*4', allele2: '*4', diplotype: '*4/*4', source: 'test' },
    ];
    const codeineAlerts = checkDrug('codeine', calls);
    expect(codeineAlerts.length).toBeGreaterThan(0);
    expect(codeineAlerts[0].drug).toBe('codeine');
  });

  it('Returns empty for a drug with no matching alert', () => {
    const calls: GenotypeCall[] = [
      { gene: 'CYP2D6', allele1: '*1', allele2: '*1', diplotype: '*1/*1', source: 'test' },
    ];
    const alerts = checkDrug('irinotecan', calls);
    // No UGT1A1 call → no alerts for irinotecan
    expect(alerts).toHaveLength(0);
  });
});
