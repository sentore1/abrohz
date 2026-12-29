/**
 * PharmCAT Result Parser
 * ==========================================================================
 * Converts the raw PharmCAT JSON output into the GenotypeCall[] format
 * that the existing cpic-engine already reads. This is the bridge between
 * PharmCAT and the rest of the 4DNA PGx pipeline   nothing downstream needs
 * to know PharmCAT was involved.
 *
 * PharmCAT produces two distinct JSON files depending on flags used:
 *
 *   match.json  (Named Allele Matcher output)
 *   Structure:
 *     { results: [ { gene, diplotypes: [ { name, allele1, allele2 } ] } ] }
 *   This is the most reliable source for diplotype strings.
 *
 *   report.json (Reporter output   requires -reporterJson flag)
 *   Structure:
 *     { genes: { CYP2D6: { ... }, CYP2C19: { ... }, ... } }
 *     Each gene entry has: { diplotypes, phenotypes, activityScore }
 *
 * This parser handles both shapes. It tries the reporter format first
 * (richer data   includes phenotype + activity score), then falls back
 * to the matcher format.
 *
 * The GenotypeCall interface lives in the Next.js project
 * (src/lib/cdss/cpic-engine.ts). We reproduce its shape here rather
 * than importing across projects.
 * ==========================================================================
 */

// ─────────────────────────────────────────────────────────────
// GenotypeCall   mirrors src/lib/cdss/cpic-engine.ts
// (reproduced here to avoid cross-project imports)
// ─────────────────────────────────────────────────────────────

export interface GenotypeCall {
  gene:            string;
  allele1:         string;
  allele2:         string;
  diplotype:       string;
  copyNumber?:     number;
  source:          string;
  callConfidence?: 'high' | 'reduced';
  qcFlags?:        string[];
}

// ─────────────────────────────────────────────────────────────
// Parsed PharmCAT gene result (intermediate type)
// ─────────────────────────────────────────────────────────────

interface PharmCatGeneResult {
  gene:          string;
  diplotype:     string;         // e.g. "*1/*4"
  allele1:       string;         // e.g. "*1"
  allele2:       string;         // e.g. "*4"
  phenotype:     string | null;
  activityScore: string | null;
  reportable:    boolean;
  source:        'reporter' | 'matcher' | 'unknown';
}

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

/**
 * Split a diplotype string into allele1 and allele2.
 * Handles:  "*1/*4"  →  ["*1", "*4"]
 *           "*2×N"   →  ["*2×N", "*2×N"]   (duplication notation)
 *           "*1"     →  ["*1", "*1"]        (haploid / single call)
 */
function splitDiplotype(dip: string): [string, string] {
  if (!dip) return ['*1', '*1'];
  const sep = dip.indexOf('/');
  if (sep === -1) return [dip.trim(), dip.trim()];
  return [dip.substring(0, sep).trim(), dip.substring(sep + 1).trim()];
}

/**
 * Normalise a diplotype string from PharmCAT.
 * PharmCAT sometimes emits things like "No Result", "Indeterminate",
 * or empty strings. We map those to *1/*1 with a qcFlag.
 */
function normaliseDiplotype(raw: string | null | undefined): {
  diplotype: string;
  allele1: string;
  allele2: string;
  indeterminate: boolean;
} {
  const INDETERMINATE_PATTERNS = [
    'no result', 'indeterminate', 'n/a', 'unknown', 'not called', '',
  ];
  const s = (raw || '').trim().toLowerCase();
  if (INDETERMINATE_PATTERNS.some(p => s === p || s.includes(p))) {
    return { diplotype: '*1/*1', allele1: '*1', allele2: '*1', indeterminate: true };
  }
  const [a1, a2] = splitDiplotype(raw!);
  return { diplotype: `${a1}/${a2}`, allele1: a1, allele2: a2, indeterminate: false };
}

// ─────────────────────────────────────────────────────────────
// Parser A: Reporter JSON  (data.genes or data.geneReports)
// ─────────────────────────────────────────────────────────────

/**
 * Reporter JSON top-level shapes seen in the wild:
 *
 * Shape 1 (PharmCAT < 2.x):
 *   { genes: { CYP2D6: { diplotypes: [{ label, haplotype1, haplotype2 }],
 *                         phenotype: { ... }, activityScore: "..." } } }
 *
 * Shape 2 (PharmCAT 2.x+):
 *   { geneReports: [ { gene, diplotypes: [ { label } ],
 *                       phenotypes: ["Poor Metabolizer"],
 *                       activityScore: 0 } ] }
 *
 * Shape 3 (PharmCAT 3.x):
 *   { results: [ { gene, genotypeSummary, phenotypeSummary,
 *                  diplotypes: [ { label, allele1, allele2 } ] } ] }
 */
function parseReporterJson(raw: any): PharmCatGeneResult[] | null {
  // ── Shape 3 (top-level results array, also used by matcher) ──
  if (Array.isArray(raw?.results)) {
    return parseResultsArray(raw.results, 'reporter');
  }

  // ── Shape 2 (geneReports array) ──────────────────────────
  if (Array.isArray(raw?.geneReports)) {
    return raw.geneReports
      .map((entry: any): PharmCatGeneResult | null => {
        const gene = entry.gene || entry.geneSymbol;
        if (!gene) return null;

        const dipLabel = Array.isArray(entry.diplotypes) && entry.diplotypes[0]
          ? (entry.diplotypes[0].label || entry.diplotypes[0].name || '')
          : '';

        const { diplotype, allele1, allele2, indeterminate } = normaliseDiplotype(dipLabel);
        const phenotype = Array.isArray(entry.phenotypes) && entry.phenotypes[0]
          ? String(entry.phenotypes[0])
          : (typeof entry.phenotype === 'string' ? entry.phenotype : null);

        const activityScore = entry.activityScore != null
          ? String(entry.activityScore) : null;

        return {
          gene, diplotype, allele1, allele2, phenotype, activityScore,
          reportable: !indeterminate,
          source: 'reporter',
        };
      })
      .filter((x: PharmCatGeneResult | null): x is PharmCatGeneResult => x !== null);
  }

  // ── Shape 1 (genes object) ────────────────────────────────
  if (raw?.genes && typeof raw.genes === 'object' && !Array.isArray(raw.genes)) {
    const results: PharmCatGeneResult[] = [];
    for (const [gene, entry] of Object.entries(raw.genes)) {
      const e = entry as any;
      const dipArray = Array.isArray(e.diplotypes) ? e.diplotypes : [];
      const dipLabel = dipArray[0]?.label || dipArray[0]?.name || '';
      const { diplotype, allele1, allele2, indeterminate } = normaliseDiplotype(dipLabel);

      const phenotype: string | null =
        (typeof e.phenotype === 'string' ? e.phenotype : null) ||
        (typeof e.phenotype?.info === 'string' ? e.phenotype.info : null);

      results.push({
        gene, diplotype, allele1, allele2, phenotype,
        activityScore: e.activityScore != null ? String(e.activityScore) : null,
        reportable: !indeterminate,
        source: 'reporter',
      });
    }
    return results.length > 0 ? results : null;
  }

  return null;
}

// ─────────────────────────────────────────────────────────────
// Parser B: Matcher JSON  (data.results array)
// ─────────────────────────────────────────────────────────────

function parseResultsArray(results: any[], source: 'reporter' | 'matcher'): PharmCatGeneResult[] {
  return results
    .map((r: any): PharmCatGeneResult | null => {
      const gene = r.gene || r.geneSymbol;
      if (!gene) return null;

      // diplotypes is an array; take the first (highest-scoring) call
      const dipArray = Array.isArray(r.diplotypes) ? r.diplotypes : [];
      const dip0     = dipArray[0] || {};

      // Name/label can be "CYP2D6:*1/*4" or just "*1/*4"
      let rawDip = dip0.name || dip0.label || dip0.diplotype || r.genotypeSummary || '';
      if (rawDip.includes(':')) rawDip = rawDip.split(':').slice(1).join(':');

      // allele1 / allele2 may be explicit on the matcher result
      let a1 = dip0.allele1 || dip0.haplotype1?.name || '';
      let a2 = dip0.allele2 || dip0.haplotype2?.name || '';

      if (!a1 || !a2) {
        const { allele1, allele2, diplotype, indeterminate } = normaliseDiplotype(rawDip);
        const { reportable } = { reportable: !indeterminate };
        a1 = allele1; a2 = allele2;
        rawDip = diplotype;
      }

      const { diplotype, indeterminate } = normaliseDiplotype(rawDip);

      const phenotype: string | null =
        r.phenotypeSummary ||
        (Array.isArray(r.phenotypes) && r.phenotypes[0]
          ? String(r.phenotypes[0])
          : null) ||
        null;

      return {
        gene,
        diplotype,
        allele1: a1 || normaliseDiplotype(rawDip).allele1,
        allele2: a2 || normaliseDiplotype(rawDip).allele2,
        phenotype,
        activityScore: r.activityScore != null ? String(r.activityScore) : null,
        reportable:    !indeterminate,
        source,
      };
    })
    .filter((x): x is PharmCatGeneResult => x !== null);
}

// ─────────────────────────────────────────────────────────────
// Main export
// ─────────────────────────────────────────────────────────────

/**
 * Convert a raw PharmCAT JSON report into GenotypeCall[].
 *
 * Tries the reporter format first (richer), then the matcher format.
 * CYP2D6 always gets a reduced-confidence flag because Phase 1 does
 * not include Cyrius (BAM-based CNV calling)   structural variants
 * (*5 deletion, duplications) are not assessed from VCF SNPs alone.
 */
export function parsePharmCatReport(rawReport: any): GenotypeCall[] {
  if (!rawReport || typeof rawReport !== 'object') return [];

  // Try reporter format first, then matcher format
  const geneResults: PharmCatGeneResult[] =
    parseReporterJson(rawReport) ||
    (Array.isArray(rawReport.results)
      ? parseResultsArray(rawReport.results, 'matcher')
      : []);

  if (geneResults.length === 0) {
    console.warn('[PharmCAT] Could not extract gene results from report JSON');
    return [];
  }

  return geneResults.map((r): GenotypeCall => {
    // CYP2D6 is still reduced-confidence in Phase 1   Cyrius (BAM-based
    // CNV) is not run, so *5 deletions and duplications are not detected.
    const isCyp2d6 = r.gene === 'CYP2D6';
    const qcFlags  = isCyp2d6 ? ['structural_variants_not_assessed'] : undefined;

    return {
      gene:            r.gene,
      allele1:         r.allele1,
      allele2:         r.allele2,
      diplotype:       r.diplotype,
      source:          `pharmcat-${r.source}`,
      callConfidence:  isCyp2d6 ? 'reduced' : (r.reportable ? 'high' : 'reduced'),
      qcFlags,
    };
  });
}

/**
 * Quick sanity check   returns true if the raw object looks like
 * something PharmCAT would produce (has at least one of the known keys).
 */
export function isPharmCatReport(raw: any): boolean {
  if (!raw || typeof raw !== 'object') return false;
  return (
    Array.isArray(raw.results)     ||
    Array.isArray(raw.geneReports) ||
    (raw.genes && typeof raw.genes === 'object')
  );
}
