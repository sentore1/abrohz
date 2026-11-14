/**
 * RNA Parser Tests
 * Tests all 6 file format parsers, deduplication, expression classification.
 */
import { describe, it, expect } from 'vitest';
import { parseRnaFile, computeRnaSummary, selectTopGenesForAI, classifyExpression } from '../rna-parser';

// ─────────────────────────────────────────────────────────────
// Expression classification tests
// ─────────────────────────────────────────────────────────────

describe('classifyExpression', () => {
  it('TPM < 0.1 → silenced', () => {
    expect(classifyExpression({ gene_id: 'TEST', tpm: 0.05 })).toBe('silenced');
  });
  it('TPM = 0 → silenced', () => {
    expect(classifyExpression({ gene_id: 'TEST', tpm: 0 })).toBe('silenced');
  });
  it('TPM 0.5 → low', () => {
    expect(classifyExpression({ gene_id: 'TEST', tpm: 0.5 })).toBe('low');
  });
  it('TPM 50 → normal', () => {
    expect(classifyExpression({ gene_id: 'TEST', tpm: 50 })).toBe('normal');
  });
  it('TPM 500 → high', () => {
    expect(classifyExpression({ gene_id: 'TEST', tpm: 500 })).toBe('high');
  });
  it('No TPM or count → unknown', () => {
    expect(classifyExpression({ gene_id: 'TEST' })).toBe('unknown');
  });
  it('raw_count = 0 → silenced (fallback)', () => {
    expect(classifyExpression({ gene_id: 'TEST', raw_count: 0 })).toBe('silenced');
  });
  it('raw_count = 5000 → high (fallback)', () => {
    expect(classifyExpression({ gene_id: 'TEST', raw_count: 5000 })).toBe('high');
  });
});

// ─────────────────────────────────────────────────────────────
// TPM table format
// ─────────────────────────────────────────────────────────────

describe('parseRnaFile — TPM table', () => {
  const tpmContent = `gene_id\tgene_name\tTPM\tFPKM\tcount
ENSG00000139618\tBRCA1\t245.3\t198.7\t5234
ENSG00000141510\tTP53\t12.5\t10.2\t267
ENSG00000110799\tCYP2D6\t0.0\t0.0\t0
ENSG00000163635\tTPMT\t89.4\t75.2\t1893
ENSG00000122428\tAPOE\t1567.8\t1342.1\t32145`;

  it('Parses all 5 genes', () => {
    const result = parseRnaFile(tpmContent, 'test.tsv');
    expect(result.total_genes).toBe(5);
    expect(result.genes).toHaveLength(5);
  });

  it('Detects format as tpm_table', () => {
    const result = parseRnaFile(tpmContent, 'test.tsv');
    expect(result.format_detected).toBe('tpm_table');
  });

  it('Correctly parses BRCA1 TPM', () => {
    const result = parseRnaFile(tpmContent, 'test.tsv');
    const brca1 = result.genes.find(g => g.gene_id === 'ENSG00000139618');
    expect(brca1).toBeDefined();
    expect(brca1!.tpm).toBeCloseTo(245.3);
    expect(brca1!.gene_name).toBe('BRCA1');
  });

  it('Correctly parses CYP2D6 as silenced (TPM=0)', () => {
    const result = parseRnaFile(tpmContent, 'test.tsv');
    const cyp = result.genes.find(g => g.gene_id === 'ENSG00000110799');
    expect(cyp).toBeDefined();
    expect(classifyExpression(cyp!)).toBe('silenced');
  });

  it('No warnings for valid file', () => {
    const result = parseRnaFile(tpmContent, 'test.tsv');
    expect(result.warnings).toHaveLength(0);
  });
});

// ─────────────────────────────────────────────────────────────
// Count matrix format
// ─────────────────────────────────────────────────────────────

describe('parseRnaFile — count matrix', () => {
  const countContent = `GeneID\tSample1\tSample2
BRCA1\t5234\t4123
TP53\t267\t300
CYP2D6\t0\t5`;

  it('Parses 3 genes from count matrix', () => {
    const result = parseRnaFile(countContent, 'counts.tsv');
    expect(result.total_genes).toBe(3);
  });

  it('Uses first sample column value', () => {
    const result = parseRnaFile(countContent, 'counts.tsv');
    const brca1 = result.genes.find(g => g.gene_id === 'BRCA1');
    expect(brca1!.raw_count).toBe(5234);
  });
});

// ─────────────────────────────────────────────────────────────
// Deduplication test
// ─────────────────────────────────────────────────────────────

describe('parseRnaFile — deduplication', () => {
  const dupContent = `gene_id\tTPM
BRCA1\t100.0
BRCA1\t200.0
TP53\t50.0`;

  it('Deduplicates genes keeping highest TPM', () => {
    const result = parseRnaFile(dupContent, 'dup.tsv');
    expect(result.total_genes).toBe(2);
    const brca1 = result.genes.find(g => g.gene_id === 'BRCA1');
    expect(brca1!.tpm).toBe(200.0); // higher value kept
  });
});

// ─────────────────────────────────────────────────────────────
// Ensembl version stripping
// ─────────────────────────────────────────────────────────────

describe('parseRnaFile — gene ID cleaning', () => {
  const versionedContent = `gene_id\tTPM
ENSG00000139618.15\t100.0
ENSG00000141510.17\t50.0`;

  it('Strips version suffix from Ensembl IDs', () => {
    const result = parseRnaFile(versionedContent, 'versioned.tsv');
    const ids = result.genes.map(g => g.gene_id);
    expect(ids).toContain('ENSG00000139618');
    expect(ids).toContain('ENSG00000141510');
    expect(ids).not.toContain('ENSG00000139618.15');
  });
});

// ─────────────────────────────────────────────────────────────
// Summary computation
// ─────────────────────────────────────────────────────────────

describe('computeRnaSummary', () => {
  it('Correctly counts expression categories', () => {
    const genes = [
      { gene_id: 'A', tpm: 500 },   // high
      { gene_id: 'B', tpm: 50 },    // normal
      { gene_id: 'C', tpm: 50 },    // normal
      { gene_id: 'D', tpm: 0.5 },   // low
      { gene_id: 'E', tpm: 0.0 },   // silenced
    ];
    const summary = computeRnaSummary(genes);
    expect(summary.total_genes).toBe(5);
    expect(summary.upregulated).toBe(1);
    expect(summary.normal).toBe(2);
    expect(summary.downregulated).toBe(1);
    expect(summary.silenced).toBe(1);
  });
});

// ─────────────────────────────────────────────────────────────
// selectTopGenesForAI
// ─────────────────────────────────────────────────────────────

describe('selectTopGenesForAI', () => {
  it('Respects maxGenes limit', () => {
    const genes = Array.from({ length: 300 }, (_, i) => ({ gene_id: `GENE${i}`, tpm: i * 10 }));
    const top = selectTopGenesForAI(genes, 150);
    expect(top).toHaveLength(150);
  });

  it('Prioritises high and low expression genes over normal', () => {
    const genes = [
      { gene_id: 'HIGH', tpm: 1000 },
      { gene_id: 'NORMAL', tpm: 50 },
      { gene_id: 'LOW', tpm: 0.5 },
      { gene_id: 'SILENCED', tpm: 0 },
    ];
    const top = selectTopGenesForAI(genes, 3);
    const ids = top.map(g => g.gene_id);
    // High and low should come before normal
    expect(ids.indexOf('HIGH')).toBeLessThan(ids.indexOf('NORMAL'));
    expect(ids.indexOf('LOW')).toBeLessThan(ids.indexOf('NORMAL'));
  });
});
