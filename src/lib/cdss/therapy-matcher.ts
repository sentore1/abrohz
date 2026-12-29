/**
 * Therapy Matching Engine
 * Matches genetic variants and biomarkers to targeted therapies,
 * immunotherapy eligibility, and clinical trial categories.
 *
 * Based on FDA approvals, NCCN guidelines, and OncoKB precision oncology levels.
 */

import type { ParsedVariant } from '../vcf-parser';
import type { CnvVariant } from '../bioinformatics/cnv-parser';
import type { BiomarkerResult } from '../bioinformatics/biomarker-scoring';
import { annotateVariant, getTopTreatments, isFdaApproved, ONCOKB_LEVEL_LABELS } from './oncokb-client';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export type TherapyLevel =
  | 'FDA-Approved'      // FDA-approved for this indication
  | 'NCCN-Recommended'  // NCCN guideline recommended
  | 'Clinical-Trial'    // Available via clinical trial
  | 'Investigational'   // Pre-clinical / early evidence
  | 'Not-Indicated';    // No matching therapy

export interface TherapyMatch {
  gene:              string;
  variant:            string;      // rsID or protein change
  alteration:        string;      // e.g., "BRCA1 pathogenic", "EGFR L858R"
  therapy:           string;      // drug name
  therapyClass:      string;      // e.g., "PARP inhibitor", "TKI"
  level:             TherapyLevel;
  indication:        string;      // cancer type / condition
  evidence:          string;      // evidence description
  fdaApproved:       boolean;
  oncokbLevel?:      string;      // OncoKB level (1-4, R1-R3)
  notes:             string;
}

export interface TherapyResult {
  matches:           TherapyMatch[];
  immunotherapyEligible: boolean;
  immunotherapyRationale: string;
  parpInhibitorCandidate: boolean;
  parpRationale:    string;
  clinicalTrialCategories: string[];
  summary:           string;
}

// ─────────────────────────────────────────────────────────────
// Known actionable variant → therapy mapping
// ─────────────────────────────────────────────────────────────

interface VariantTherapyRule {
  gene:           string;
  variantPattern: RegExp;        // matches rsID or gene+variant
  alteration:     string;
  therapies:      Array<{
    drug:          string;
    drugClass:     string;
    level:         TherapyLevel;
    indication:    string;
    evidence:      string;
    fdaApproved:   boolean;
    oncokbLevel?:  string;
    notes:          string;
  }>;
}

const THERAPY_RULES: VariantTherapyRule[] = [
  // ── BRCA1/BRCA2 → PARP inhibitors ────────────────────────
  {
    gene: 'BRCA1',
    variantPattern: /rs80357906|rs80357069|rs28897672|rs1799966/i,
    alteration: 'BRCA1 pathogenic variant',
    therapies: [
      {
        drug: 'olaparib',
        drugClass: 'PARP inhibitor',
        level: 'FDA-Approved',
        indication: 'Ovarian, breast, pancreatic, prostate cancer (BRCA-mutated)',
        evidence: 'FDA-approved for germline BRCA-mutated cancers. SOLO-1, OlympiAD, POLO trials.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: 'Approved for HER2-negative metastatic breast cancer with germline BRCA mutation.',
      },
      {
        drug: 'rucaparib',
        drugClass: 'PARP inhibitor',
        level: 'FDA-Approved',
        indication: 'Ovarian cancer (BRCA-mutated)',
        evidence: 'ARIEL3 trial. FDA-approved for BRCA-mutated ovarian cancer.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: '',
      },
      {
        drug: 'niraparib',
        drugClass: 'PARP inhibitor',
        level: 'FDA-Approved',
        indication: 'Ovarian, breast, prostate cancer (BRCA-mutated or HRD-positive)',
        evidence: 'NOVA, PRIMA trials. FDA-approved.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: 'Also approved for HRD-positive regardless of BRCA status.',
      },
    ],
  },
  {
    gene: 'BRCA2',
    variantPattern: /rs80359550|rs28897700/i,
    alteration: 'BRCA2 pathogenic variant',
    therapies: [
      {
        drug: 'olaparib',
        drugClass: 'PARP inhibitor',
        level: 'FDA-Approved',
        indication: 'Breast, ovarian, pancreatic, prostate cancer (BRCA2-mutated)',
        evidence: 'FDA-approved. OlympiAD, PROfound trials.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: 'PROfound: metastatic castration-resistant prostate cancer with BRCA2 mutation.',
      },
      {
        drug: 'talazoparib',
        drugClass: 'PARP inhibitor',
        level: 'FDA-Approved',
        indication: 'HER2-negative breast cancer (BRCA-mutated)',
        evidence: 'EMBRACA trial. FDA-approved.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: '',
      },
    ],
  },

  // ── EGFR → TKIs ──────────────────────────────────────────
  {
    gene: 'EGFR',
    variantPattern: /rs121913429|rs121913430|rs121913431/i, // L858R, T790M, exon 19
    alteration: 'EGFR activating mutation',
    therapies: [
      {
        drug: 'osimertinib',
        drugClass: 'EGFR TKI (3rd gen)',
        level: 'FDA-Approved',
        indication: 'Non-small cell lung cancer (EGFR-mutated)',
        evidence: 'FLAURA trial. First-line for EGFR-mutated NSCLC.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: 'Also active against T790M resistance mutation.',
      },
      {
        drug: 'erlotinib',
        drugClass: 'EGFR TKI (1st gen)',
        level: 'FDA-Approved',
        indication: 'Non-small cell lung cancer (EGFR-mutated)',
        evidence: 'FDA-approved. First/second-line for EGFR-mutated NSCLC.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: '',
      },
    ],
  },

  // ── BRAF V600E → BRAF/MEK inhibitors ─────────────────────
  {
    gene: 'BRAF',
    variantPattern: /rs113488022|V600E/i,
    alteration: 'BRAF V600E mutation',
    therapies: [
      {
        drug: 'dabrafenib + trametinib',
        drugClass: 'BRAF + MEK inhibitor',
        level: 'FDA-Approved',
        indication: 'Melanoma, NSCLC, anaplastic thyroid cancer (BRAF V600E)',
        evidence: 'FDA-approved combination. COLUMBUS, COMBI-d trials.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: 'Combination improves survival over single agent.',
      },
      {
        drug: 'vemurafenib',
        drugClass: 'BRAF inhibitor',
        level: 'FDA-Approved',
        indication: 'Melanoma (BRAF V600E)',
        evidence: 'BRIM-3 trial. FDA-approved.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: '',
      },
      {
        drug: 'encorafenib + binimetinib',
        drugClass: 'BRAF + MEK inhibitor',
        level: 'FDA-Approved',
        indication: 'Melanoma (BRAF V600E/K)',
        evidence: 'COLUMBUS trial. FDA-approved.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: '',
      },
    ],
  },

  // ── KRAS G12C → KRAS G12C inhibitors ────────────────────
  {
    gene: 'KRAS',
    variantPattern: /rs121913529|G12C/i,
    alteration: 'KRAS G12C mutation',
    therapies: [
      {
        drug: 'sotorasib',
        drugClass: 'KRAS G12C inhibitor',
        level: 'FDA-Approved',
        indication: 'Non-small cell lung cancer (KRAS G12C)',
        evidence: 'CodeBreaK100 trial. FDA-approved 2021.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: 'Previously considered "undruggable" target.',
      },
      {
        drug: 'adagrasib',
        drugClass: 'KRAS G12C inhibitor',
        level: 'FDA-Approved',
        indication: 'Non-small cell lung cancer, colorectal cancer (KRAS G12C)',
        evidence: 'KRYSTAL-1 trial. FDA-approved 2022.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: '',
      },
    ],
  },

  // ── HER2/ERBB2 → HER2-targeted therapy ──────────────────
  {
    gene: 'ERBB2',
    variantPattern: /rs121913483|rs121913494|HER2.*amplif|ERBB2.*amplif/i,
    alteration: 'HER2 amplification/mutation',
    therapies: [
      {
        drug: 'trastuzumab',
        drugClass: 'HER2 monoclonal antibody',
        level: 'FDA-Approved',
        indication: 'HER2-positive breast, gastric cancer',
        evidence: 'Standard of care for HER2+ breast cancer. Trastuzumab + chemotherapy.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: '',
      },
      {
        drug: 'trastuzumab deruxtecan',
        drugClass: 'HER2 antibody-drug conjugate',
        level: 'FDA-Approved',
        indication: 'HER2-low breast cancer, HER2+ gastric',
        evidence: 'DESTINY-Breast04 trial. FDA-approved.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: 'Active in HER2-low (IHC 1+ or 2+/ISH-).',
      },
    ],
  },

  // ── ALK → ALK inhibitors ────────────────────────────────
  {
    gene: 'ALK',
    variantPattern: /rs1057519695|ALK.*rearr/i,
    alteration: 'ALK rearrangement',
    therapies: [
      {
        drug: 'alectinib',
        drugClass: 'ALK inhibitor (2nd gen)',
        level: 'FDA-Approved',
        indication: 'Non-small cell lung cancer (ALK-rearranged)',
        evidence: 'ALEX trial. First-line for ALK+ NSCLC.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: 'CNS activity   crosses blood-brain barrier.',
      },
      {
        drug: 'lorlatinib',
        drugClass: 'ALK inhibitor (3rd gen)',
        level: 'FDA-Approved',
        indication: 'Non-small cell lung cancer (ALK-rearranged)',
        evidence: 'CROWN trial. FDA-approved.',
        fdaApproved: true,
        oncokbLevel: '1',
        notes: 'Active against resistance mutations.',
      },
    ],
  },

  // ── APOE → Alzheimer's risk (no targeted therapy, but clinical) ─
  {
    gene: 'APOE',
    variantPattern: /rs429358|rs7412/i,
    alteration: 'APOE variant',
    therapies: [
      {
        drug: 'N/A   clinical monitoring',
        drugClass: 'Risk management',
        level: 'Not-Indicated',
        indication: 'Alzheimer\'s disease risk assessment',
        evidence: 'APOE e4 increases Alzheimer risk 3-15x. No targeted therapy currently FDA-approved, but informs clinical monitoring.',
        fdaApproved: false,
        oncokbLevel: '',
        notes: 'Aducanumab (Aduhelm) FDA-approved for Alzheimer\'s   efficacy debated. APOE4 carriers have higher ARIA risk.',
      },
    ],
  },

  // ── CYP2D6 → codeine/tramadol (contraindication) ────────
  {
    gene: 'CYP2D6',
    variantPattern: /rs3892097|rs5030655|rs5030855|rs1061282/i,
    alteration: 'CYP2D6 poor metabolizer',
    therapies: [
      {
        drug: 'codeine',
        drugClass: 'Opioid analgesic',
        level: 'FDA-Approved',
        indication: 'Pain management   AVOID in poor metabolizers',
        evidence: 'FDA Boxed Warning. CYP2D6 poor metabolizers cannot activate codeine.',
        fdaApproved: true,
        oncokbLevel: '',
        notes: 'CONTRAINDICATED for CYP2D6 poor metabolizers.',
      },
    ],
  },
];

// ─────────────────────────────────────────────────────────────
// Engine
// ─────────────────────────────────────────────────────────────

/**
 * Match variants to targeted therapies.
 */
export function matchTherapies(
  variants: ParsedVariant[],
  cnvs: CnvVariant[] = [],
  biomarkers?: BiomarkerResult,
): TherapyResult {
  const matches: TherapyMatch[] = [];
  const clinicalTrialCategories: Set<string> = new Set();

  // Check each variant against therapy rules
  for (const variant of variants) {
    for (const rule of THERAPY_RULES) {
      // Match by rsID
      if (!rule.variantPattern.test(variant.rsid) &&
          !rule.variantPattern.test(variant.original_rsid)) {
        continue;
      }

      for (const therapy of rule.therapies) {
        matches.push({
          gene:         rule.gene,
          variant:      variant.rsid,
          alteration:   rule.alteration,
          therapy:      therapy.drug,
          therapyClass: therapy.drugClass,
          level:        therapy.level,
          indication:   therapy.indication,
          evidence:      therapy.evidence,
          fdaApproved:   therapy.fdaApproved,
          oncokbLevel:   therapy.oncokbLevel,
          notes:        therapy.notes,
        });

        // Add clinical trial category if investigational
        if (therapy.level === 'Clinical-Trial' || therapy.level === 'Investigational') {
          clinicalTrialCategories.add(therapy.indication);
        }
      }
    }
  }

  // Check CNVs for gene amplifications/deletions
  for (const cnv of cnvs) {
    for (const gene of cnv.genes) {
      const geneUpper = gene.toUpperCase();
      for (const rule of THERAPY_RULES) {
        if (rule.gene.toUpperCase() === geneUpper &&
            rule.variantPattern.source.includes('amplif')) {
          for (const therapy of rule.therapies) {
            matches.push({
              gene:         rule.gene,
              variant:      `${cnv.chromosome}:${cnv.start} (${cnv.svType})`,
              alteration:   `${geneUpper} ${cnv.svType === 'DUP' ? 'amplification' : cnv.svType}`,
              therapy:      therapy.drug,
              therapyClass: therapy.drugClass,
              level:        therapy.level,
              indication:   therapy.indication,
              evidence:      therapy.evidence,
              fdaApproved:   therapy.fdaApproved,
              oncokbLevel:   therapy.oncokbLevel,
              notes:        therapy.notes,
            });
          }
        }
      }
    }
  }

  // Immunotherapy eligibility from biomarkers
  const immunotherapyEligible = biomarkers?.immunotherapyEligible || false;
  const immunotherapyRationale = immunotherapyEligible
    ? `TMB ${biomarkers?.tmb.classification} and/or ${biomarkers?.msi.status}   eligible for checkpoint inhibitor therapy (pembrolizumab, nivolumab).`
    : 'No immunotherapy biomarkers identified (TMB-Low, MSS).';

  // PARP inhibitor
  const parpInhibitorCandidate = biomarkers?.parpInhibitorCandidate || false;
  const parpRationale = parpInhibitorCandidate
    ? `HRD ${biomarkers?.hrd.status}   candidate for PARP inhibitor therapy.`
    : 'No HRD biomarkers identified.';

  // Summary
  const fdaApproved = matches.filter(m => m.level === 'FDA-Approved').length;
  const nccn = matches.filter(m => m.level === 'NCCN-Recommended').length;
  const trials = matches.filter(m => m.level === 'Clinical-Trial').length;

  const summaryParts: string[] = [];
  if (fdaApproved > 0) summaryParts.push(`${fdaApproved} FDA-approved therapy match(es)`);
  if (nccn > 0) summaryParts.push(`${nccn} NCCN guideline recommendation(s)`);
  if (trials > 0) summaryParts.push(`${trials} clinical trial option(s)`);
  if (immunotherapyEligible) summaryParts.push('immunotherapy eligible');
  if (parpInhibitorCandidate) summaryParts.push('PARP inhibitor candidate');
  if (summaryParts.length === 0) summaryParts.push('No targeted therapy matches found');

  return {
    matches,
    immunotherapyEligible,
    immunotherapyRationale,
    parpInhibitorCandidate,
    parpRationale,
    clinicalTrialCategories: Array.from(clinicalTrialCategories),
    summary: summaryParts.join(', ') + '.',
  };
}

/**
 * Get only FDA-approved therapy matches.
 */
export function getFdaApprovedTherapies(
  variants: ParsedVariant[],
  cnvs: CnvVariant[] = [],
  biomarkers?: BiomarkerResult,
): TherapyMatch[] {
  return matchTherapies(variants, cnvs, biomarkers).matches.filter(m => m.fdaApproved);
}

/**
 * Enrich therapy matches with live OncoKB data.
 * Queries OncoKB API for each variant with a known cancer gene.
 * Non-fatal   returns hardcoded results if OncoKB is unavailable.
 *
 * Call this after matchTherapies() to add OncoKB-sourced matches
 * on top of the hardcoded rules.
 */
export async function enrichWithOncoKb(
  base: TherapyResult,
  variants: ParsedVariant[],
  tumorType?: string,
): Promise<TherapyResult> {
  // Known cancer genes worth querying OncoKB for
  const CANCER_GENES = new Set([
    'BRCA1','BRCA2','TP53','KRAS','EGFR','BRAF','PIK3CA','PTEN',
    'APC','RB1','CDKN2A','VHL','MLH1','MSH2','MSH6','PALB2',
    'ATM','CHEK2','CDH1','STK11','SMAD4','NF1','NF2','MEN1',
    'RET','MET','ROS1','NTRK1','NTRK2','NTRK3','ALK','FGFR1',
    'FGFR2','FGFR3','IDH1','IDH2','FLT3','KIT','PDGFRA','ABL1',
    'JAK2','MPL','CALR','NPM1','CEBPA','DNMT3A','TET2','ASXL1',
    'EZH2','ARID1A','CREBBP','EP300','KDM5A','KDM6A','SETD2',
    'HER2','ERBB2','CDK4','CDK6','MDM2','MCL1','BCL2','CCND1',
    'MYC','MYCN','AR','ESR1','HDAC1','HDAC2','MTOR','TSC1','TSC2',
  ]);

  const enrichedMatches = [...base.matches];
  const existingKeys = new Set(base.matches.map(m => `${m.gene}:${m.therapy}`));

  for (const variant of variants) {
    // Find gene for this variant from existing matches or known cancer genes
    const existingMatch = base.matches.find(m => m.variant === variant.rsid);
    const gene = existingMatch?.gene || '';
    if (!gene || !CANCER_GENES.has(gene.toUpperCase())) continue;

    try {
      const annotation = await annotateVariant(gene, variant.rsid, tumorType);
      if (!annotation || !annotation.variantExist) continue;

      const treatments = getTopTreatments(annotation, 5);
      for (const treatment of treatments) {
        const drugKey = `${gene}:${treatment.drugs.join('+')}`;
        if (existingKeys.has(drugKey)) continue; // Don't duplicate

        existingKeys.add(drugKey);
        const level = treatment.level;
        const therapyLevel: TherapyLevel =
          ['LEVEL_1', 'LEVEL_2'].includes(level) ? 'FDA-Approved' :
          ['LEVEL_3A', 'LEVEL_3B'].includes(level) ? 'NCCN-Recommended' :
          level === 'LEVEL_4' ? 'Investigational' : 'Clinical-Trial';

        enrichedMatches.push({
          gene,
          variant:      variant.rsid,
          alteration:   annotation.oncogenic !== 'Unknown' ? annotation.oncogenic : variant.rsid,
          therapy:      treatment.drugs.join(' + '),
          therapyClass: 'Targeted therapy',
          level:        therapyLevel,
          indication:   treatment.indication || tumorType || '',
          evidence:     ONCOKB_LEVEL_LABELS[level] || level,
          fdaApproved:  treatment.fdaApproved,
          oncokbLevel:  level.replace('LEVEL_', ''),
          notes:        `OncoKB: ${annotation.oncogenic}   ${annotation.mutationEffect}`,
        });
      }
    } catch {
      // Non-fatal   continue without OncoKB enrichment for this variant
    }
  }

  // Recalculate summary with enriched matches
  const fdaCount  = enrichedMatches.filter(m => m.fdaApproved).length;
  const otherCount = enrichedMatches.filter(m => !m.fdaApproved).length;
  const parts: string[] = [];
  if (fdaCount > 0) parts.push(`${fdaCount} FDA-approved therapy match(es)`);
  if (otherCount > 0) parts.push(`${otherCount} investigational/trial option(s)`);
  if (base.immunotherapyEligible) parts.push('immunotherapy eligible');
  if (base.parpInhibitorCandidate) parts.push('PARP inhibitor candidate');
  if (parts.length === 0) parts.push('No targeted therapy matches found');

  return {
    ...base,
    matches: enrichedMatches,
    summary: parts.join(', ') + '.',
  };
}
