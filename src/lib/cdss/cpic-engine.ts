/**
 * CPIC (Clinical Pharmacogenetics Implementation Consortium) Engine
 * Deterministic genotype-to-phenotype mapping and dose recommendation rules.
 *
 * Unlike the LLM-based drug_response category, this engine uses coded
 * clinical rules from CPIC guidelines — no probabilistic text generation.
 *
 * Source: https://cpicpgx.org/guidelines/
 * Data is hardcoded from published CPIC guideline tables.
 */

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export type MetabolizerType =
  | 'ultrarapid'
  | 'rapid'
  | 'normal'
  | 'intermediate'
  | 'poor'
  | 'unknown';

export interface GenotypeCall {
  gene:        string;
  allele1:     string;     // e.g. "*1", "*4", "reference"
  allele2:     string;
  diplotype:   string;     // e.g. "*1/*4"
  copyNumber?: number;     // For CYP2D6 CNV
  source:      string;     // rsID or CNV
  /**
   * Confidence of the call.
   * - 'high' (default): based on defining SNPs that were actually present.
   * - 'reduced': the call was made without a full typing method, so a
   *   clinically relevant variant class could be missed. Example: CYP2D6
   *   called from SNPs alone with no copy-number data cannot see whole-gene
   *   deletions (*5) or duplications.
   */
  callConfidence?: 'high' | 'reduced';
  /** QC caveats, e.g. ['structural_variants_not_assessed']. */
  qcFlags?: string[];
}

export interface CpicRecommendation {
  gene:              string;
  drug:              string;
  diplotype:         string;
  phenotype:         MetabolizerType;
  activityScore:     number;
  recommendation:    string;
  doseAdjustment:    'none' | 'increase' | 'decrease' | 'avoid' | 'alternative' | 'monitor';
  classification:    'normal' | 'actionable' | 'caution' | 'contraindicated';
  evidenceLevel:    'A' | 'B' | 'C' | 'D';
  guidelineRef:     string;
  alertLevel:        'info' | 'warning' | 'danger';
}

// ─────────────────────────────────────────────────────────────
// Star allele → activity score mappings (CPIC)
// ─────────────────────────────────────────────────────────────

const ACTIVITY_SCORES: Record<string, Record<string, number>> = {
  CYP2D6: {
    '*1': 1.0, '*2': 1.0, '*33': 1.0, '*35': 1.0,  // Normal function
    '*9': 0.5, '*10': 0.5, '*17': 0.5, '*29': 0.5, '*41': 0.5, // Decreased
    '*3': 0, '*4': 0, '*5': 0, '*6': 0, '*7': 0, '*8': 0, // No function
    '*11': 0, '*12': 0, '*14': 0, '*15': 0, '*19': 0,
    '*20': 0, '*21': 0, '*31': 0, '*36': 0, '*38': 0,
    '*40': 0, '*42': 0, '*56': 0,
  },
  CYP2C19: {
    '*1': 1.0,                        // Normal
    '*2': 0.0, '*3': 0.0, '*4': 0.0, '*5': 0.0, '*6': 0.0, '*7': 0.0, '*8': 0.0, // No function
    '*9': 0.5, '*11': 0.5, '*13': 0.5, '*15': 0.5, // Decreased
    '*17': 1.5,                       // Increased (ultrarapid)
  },
  CYP2C9: {
    '*1': 1.0,           // Normal
    '*2': 0.5, '*8': 0.5, '*9': 0.5, '*13': 0.5, '*14': 0.5, // Decreased
    '*3': 0.0, '*4': 0.0, '*5': 0.0, '*6': 0.0, '*7': 0.0, // No function
    '*11': 0.5,           // Decreased
  },
  CYP3A5: {
    '*1': 1.0,           // Normal (expressor)
    '*3': 0.0,           // No function (non-expressors — most common)
    '*6': 0.0, '*7': 0.0, // No function
  },
  DPYD: {
    '*1': 1.0,             // Normal
    '*2A': 0.0, '*13': 0.0, // No function
    '*5': 0.0, '*6': 0.0,  // No function
    '*9': 0.5,              // Decreased
    '*7': 0.5,              // Decreased (Y186C)
  },
  TPMT: {
    '*1': 1.0,             // Normal (also *4, *5 etc. are no function but less common)
    '*2': 0.0, '*3A': 0.0, '*3B': 0.0, '*3C': 0.0, '*4': 0.0, // No function
  },
  SLCO1B1: {
    '*1': 1.0,             // Normal function
    '*5': 0.0, '*15': 0.0, '*17': 0.0, // Decreased/low function
  },
  UGT1A1: {
    '*1': 1.0,             // Normal
    '*28': 0.5,             // Decreased (TA7 allele — Gilbert syndrome)
    '*37': 0.0,             // No function
    '*80': 0.0,             // No function
  },
};

// ─────────────────────────────────────────────────────────────
// Activity score → phenotype mapping
// ─────────────────────────────────────────────────────────────

function scoreToPhenotype(gene: string, score: number, copyNumber?: number): MetabolizerType {
  switch (gene) {
    case 'CYP2D6':
      if (copyNumber !== undefined) {
        if (copyNumber >= 3) return score > 2.0 ? 'ultrarapid' : 'rapid';
      }
      if (score >= 2.0) return 'normal';
      if (score >= 1.0) return 'intermediate';
      return 'poor';

    case 'CYP2C19':
      if (score >= 2.5) return 'ultrarapid';
      if (score >= 2.0) return 'normal';
      if (score >= 1.0) return 'intermediate';
      return 'poor';

    case 'CYP2C9':
      if (score >= 2.0) return 'normal';
      if (score >= 1.0) return 'intermediate';
      return 'poor';

    case 'CYP3A5':
      if (score >= 2.0) return 'normal';       // Expressor (*1/*1)
      if (score >= 1.0) return 'intermediate';   // (*1/*3) — still expresses
      return 'poor';                             // Non-expressor (*3/*3)

    case 'DPYD':
      if (score >= 2.0) return 'normal';
      if (score >= 1.0) return 'intermediate';
      return 'poor';

    case 'TPMT':
      if (score >= 2.0) return 'normal';
      if (score >= 1.0) return 'intermediate';
      return 'poor';

    case 'SLCO1B1':
      if (score >= 2.0) return 'normal';
      if (score >= 1.0) return 'intermediate';
      return 'poor';

    case 'UGT1A1':
      if (score >= 2.0) return 'normal';
      if (score >= 1.0) return 'intermediate';
      return 'poor';

    default:
      return 'unknown';
  }
}

// ─────────────────────────────────────────────────────────────
// Drug-specific recommendation rules
// ─────────────────────────────────────────────────────────────

interface DrugRule {
  drug:           string;
  gene:           string;
  recommendations: Partial<Record<MetabolizerType, {
    recommendation:  string;
    doseAdjustment:  CpicRecommendation['doseAdjustment'];
    classification:  CpicRecommendation['classification'];
    alertLevel:      CpicRecommendation['alertLevel'];
  }>>;
  evidenceLevel:  CpicRecommendation['evidenceLevel'];
  guidelineRef:   string;
}

const DRUG_RULES: DrugRule[] = [
  // ── Codeine & Tramadol (CYP2D6) ─────────────────────────
  {
    drug: 'codeine',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2014 (codeine), 2021 (tramadol)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid codeine. Increased conversion to morphine may cause fatal respiratory depression. Use non-opioid analgesics.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Avoid codeine. Inability to convert to morphine results in inadequate pain relief. Use non-opioid analgesics or morphine/oxycodone.',
        doseAdjustment: 'avoid',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Reduced codeine efficacy possible. If poor response, consider alternative analgesic.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Use standard codeine dosing. Monitor for efficacy and adverse effects.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'tramadol',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid tramadol. Increased conversion to active O-desmethyltramadol may cause respiratory depression.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Avoid tramadol. Inadequate analgesia expected. Consider non-opioid alternatives.',
        doseAdjustment: 'avoid',
        classification: 'actionable',
        alertLevel: 'warning',
      },
    },
  },

  // ── Clopidogrel (CYP2C19) ────────────────────────────────
  {
    drug: 'clopidogrel',
    gene: 'CYP2C19',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022',
    recommendations: {
      poor: {
        recommendation: 'Avoid clopidogrel. Reduced activation increases risk for major adverse cardiovascular events. Use prasugrel or ticagrelor instead.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      intermediate: {
        recommendation: 'Avoid clopidogrel in ACS/PCI patients if possible. Consider prasugrel or ticagrelor.',
        doseAdjustment: 'alternative',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      ultrarapid: {
        recommendation: 'Increased clopidogrel activation may increase bleeding risk. Monitor closely.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'info',
      },
      normal: {
        recommendation: 'Standard clopidogrel dosing appropriate.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Warfarin (CYP2C9 + VKORC1) ───────────────────────────
  {
    drug: 'warfarin',
    gene: 'CYP2C9',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2017',
    recommendations: {
      poor: {
        recommendation: 'Reduce warfarin dose by 30-50% from standard. Monitor INR closely. Extended time to stable dose expected.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Reduce warfarin dose by 20-30% from standard. Monitor INR closely.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard warfarin dosing. Continue INR monitoring.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Caffeine (CYP1A2) ────────────────────────────────────
  {
    drug: 'caffeine',
    gene: 'CYP1A2',
    evidenceLevel: 'C',
    guidelineRef: 'CPIC 2020 (caffeine is dietary, included for consumer relevance)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Rapid caffeine metabolism. May tolerate higher intake without sleep disruption.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
      poor: {
        recommendation: 'Slow caffeine metabolism. Limit caffeine intake, especially in afternoon/evening. Risk of sleep disruption and hypertension.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
    },
  },

  // ── 5-Fluorouracil/Capecitabine (DPYD) ──────────────────
  {
    drug: 'fluorouracil',
    gene: 'DPYD',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2017 (fluoropyrimidines)',
    recommendations: {
      poor: {
        recommendation: 'CONTRADICATED: Avoid fluorouracil and capecitabine. Severe toxicity (neutropenia, neurotoxicity, mucositis) likely. If treatment necessary, reduce dose by 75-100%.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      intermediate: {
        recommendation: 'Reduce starting dose by 25-50%. Monitor closely for severe toxicity.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard fluorouracil dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'capecitabine',
    gene: 'DPYD',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2017 (fluoropyrimidines)',
    recommendations: {
      poor: {
        recommendation: 'CONTRADICATED: Avoid capecitabine. Severe toxicity likely. If treatment necessary, reduce dose by 75-100%.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
    },
  },

  // ── Tacrolimus (CYP3A5) ─────────────────────────────────
  {
    drug: 'tacrolimus',
    gene: 'CYP3A5',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2015 (tacrolimus)',
    recommendations: {
      normal: {
        recommendation: 'Increase tacrolimus dose by 1.5-2x starting dose. CYP3A5 expressors require higher doses. Monitor trough levels.',
        doseAdjustment: 'increase',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Increase tacrolimus dose by 1.5x. Monitor trough levels closely.',
        doseAdjustment: 'increase',
        classification: 'caution',
        alertLevel: 'warning',
      },
      poor: {
        recommendation: 'Standard tacrolimus dosing appropriate.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Simvastatin (SLCO1B1) ───────────────────────────────
  {
    drug: 'simvastatin',
    gene: 'SLCO1B1',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (statins)',
    recommendations: {
      poor: {
        recommendation: 'Prescribe lower simvastatin dose or consider alternative statin (rosuvastatin, pravastatin). Increased myopathy risk.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Prescribe lower simvastatin dose or consider alternative statin. Monitor for myopathy.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
    },
  },

  // ── Irinotecan (UGT1A1) ─────────────────────────────────
  {
    drug: 'irinotecan',
    gene: 'UGT1A1',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (UGT1A1)',
    recommendations: {
      poor: {
        recommendation: 'Reduce irinotecan starting dose by 25-50%. High risk of severe neutropenia and diarrhea due to reduced SN-38 glucuronidation.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
    },
  },

  // ── Thiopurines (TPMT) ──────────────────────────────────
  {
    drug: 'azathioprine',
    gene: 'TPMT',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2018 (thiopurines)',
    recommendations: {
      poor: {
        recommendation: 'Avoid azathioprine. Severe myelosuppression likely. If treatment necessary, reduce dose by 90% and monitor CBC frequently.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      intermediate: {
        recommendation: 'Reduce azathioprine starting dose by 30-80%. Monitor CBC frequently.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
    },
  },
  {
    drug: 'mercaptopurine',
    gene: 'TPMT',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2018 (thiopurines)',
    recommendations: {
      poor: {
        recommendation: 'Avoid mercaptopurine. Severe myelosuppression. If treatment necessary, reduce dose by 90%.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
    },
  },
];

// ─────────────────────────────────────────────────────────────
// Engine — the main entry point
// ─────────────────────────────────────────────────────────────

/**
 * Map a genotype call (allele1 + allele2) to an activity score
 */
export function calculateActivityScore(call: GenotypeCall): number {
  const scores = ACTIVITY_SCORES[call.gene];
  if (!scores) return -1; // Gene not supported

  const score1 = scores[call.allele1];
  const score2 = scores[call.allele2];

  if (score1 === undefined || score2 === undefined) return -1;

  let total = score1 + score2;

  // CYP2D6 copy number: multiply by copies
  if (call.gene === 'CYP2D6' && call.copyNumber !== undefined) {
    if (call.copyNumber > 2) {
      // Gene duplication: add extra normal allele scores
      total += (call.copyNumber - 2) * 1.0;
    } else if (call.copyNumber < 2) {
      // Gene deletion: subtract
      total = Math.max(0, total - (2 - call.copyNumber) * 0.5);
    }
  }

  return Math.round(total * 100) / 100;
}

/**
 * Get phenotype from a genotype call
 */
export function getPhenotype(call: GenotypeCall): MetabolizerType {
  const score = calculateActivityScore(call);
  if (score < 0) return 'unknown';
  return scoreToPhenotype(call.gene, score, call.copyNumber);
}

/**
 * Get CPIC recommendations for a genotype call.
 * Returns all drug recommendations that apply to the gene.
 */
export function getCpicRecommendations(call: GenotypeCall): CpicRecommendation[] {
  const score = calculateActivityScore(call);
  const phenotype = score >= 0
    ? scoreToPhenotype(call.gene, score, call.copyNumber)
    : 'unknown';

  const matchingRules = DRUG_RULES.filter(r => r.gene === call.gene);
  const recommendations: CpicRecommendation[] = [];

  for (const rule of matchingRules) {
    const rec = rule.recommendations[phenotype];
    if (!rec) continue;

    recommendations.push({
      gene:           call.gene,
      drug:           rule.drug,
      diplotype:      call.diplotype,
      phenotype,
      activityScore:   score,
      recommendation:  rec.recommendation,
      doseAdjustment:  rec.doseAdjustment,
      classification:  rec.classification,
      evidenceLevel:   rule.evidenceLevel,
      guidelineRef:    rule.guidelineRef,
      alertLevel:      rec.alertLevel,
    });
  }

  return recommendations;
}

/**
 * Get all CPIC recommendations from a list of genotype calls.
 */
export function getAllCpicRecommendations(calls: GenotypeCall[]): CpicRecommendation[] {
  return calls.flatMap(call => getCpicRecommendations(call));
}

/**
 * Get only actionable or dangerous recommendations.
 */
export function getActionableRecommendations(calls: GenotypeCall[]): CpicRecommendation[] {
  return getAllCpicRecommendations(calls).filter(
    r => r.classification === 'actionable' ||
         r.classification === 'contraindicated' ||
         r.classification === 'caution'
  );
}

/**
 * Check if any contraindicated drugs exist.
 */
export function getContraindicatedDrugs(calls: GenotypeCall[]): string[] {
  return getAllCpicRecommendations(calls)
    .filter(r => r.classification === 'contraindicated')
    .map(r => r.drug);
}

// ═══════════════════════════════════════════════════════════════
// EXTENDED GENE COVERAGE — 11 Additional Genes
// HLA-B, HLA-A, G6PD, NUDT15, CYP2B6, NAT2, CYP2A6, F5, F2,
// IFNL3 (IL28B), MT-RNR1 (mitochondrial)
// ═══════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────
// Extended activity score tables
// ─────────────────────────────────────────────────────────────

const EXTENDED_ACTIVITY_SCORES: Record<string, Record<string, number>> = {

  // HLA-B — HLA allele presence/absence model
  // Not activity-score based: allele present = 1, absent = 0
  // Key alleles and their drug associations:
  //   *57:01 → abacavir hypersensitivity (fatal)
  //   *58:01 → allopurinol severe cutaneous reactions (SJS/TEN)
  //   *15:02 → carbamazepine SJS/TEN (Southeast Asian populations)
  //   *31:01 → carbamazepine hypersensitivity (European populations)
  'HLA-B': {
    '*57:01_present': 1,   // Abacavir hypersensitivity risk
    '*57:01_absent':  0,
    '*58:01_present': 1,   // Allopurinol SJS/TEN risk
    '*58:01_absent':  0,
    '*15:02_present': 1,   // Carbamazepine SJS/TEN risk (Asian)
    '*15:02_absent':  0,
    '*31:01_present': 1,   // Carbamazepine hypersensitivity (European)
    '*31:01_absent':  0,
  },

  // HLA-A
  //   *31:01 → carbamazepine hypersensitivity
  //   *33:03 → carbamazepine SJS/TEN
  'HLA-A': {
    '*31:01_present': 1,
    '*31:01_absent':  0,
    '*33:03_present': 1,
    '*33:03_absent':  0,
  },

  // G6PD — Glucose-6-phosphate dehydrogenase
  // Activity expressed as % of normal (0-100)
  // Deficient (<10%): hemolytic crisis risk with many drugs
  G6PD: {
    'deficient':          0,    // <10% activity — high risk
    'intermediate':       0.5,  // 10-60% activity
    'normal':             1.0,  // >60% activity
    'A_variant':          0,    // G6PD A- (African variant, most common)
    'Mediterranean':      0,    // G6PD Mediterranean (severe)
    'Canton':             0,    // G6PD Canton (Asian)
  },

  // NUDT15 — Thiopurine metabolism (especially in Asian patients)
  // Distinct from TPMT — detects toxicity missed by TPMT testing
  NUDT15: {
    '*1': 1.0,                  // Normal function
    '*2': 0.0, '*3': 0.0,      // No function (most common in Asian populations)
    '*4': 0.0, '*5': 0.0,      // No function
    '*6': 0.5,                  // Decreased function
  },

  // CYP2B6 — Efavirenz, bupropion, methadone, cyclophosphamide
  // Critical for HIV treatment in Africa (efavirenz is first-line ARV)
  CYP2B6: {
    '*1': 1.0,                  // Normal
    '*6': 0.5,                  // Decreased (most common variant worldwide — 30-40% African populations)
    '*7': 0.5,                  // Decreased
    '*9': 0.5,                  // Decreased
    '*11': 0.5,                 // Decreased
    '*13': 0.5,                 // Decreased
    '*16': 0.5,                 // Decreased (common in African populations)
    '*18': 0.5,                 // Decreased (common in African populations)
    '*26': 0.5,                 // Decreased
    '*4': 1.0,                  // Normal/increased
    '*22': 0.0,                 // No function
    '*28': 0.0,                 // No function
  },

  // NAT2 — N-acetyltransferase 2 — isoniazid, hydralazine, procainamide
  // Slow acetylators: higher isoniazid toxicity (peripheral neuropathy, hepatotoxicity)
  // Fast acetylators: may need higher doses
  // Critical for TB treatment — 50% of patients in some African populations are slow
  NAT2: {
    'slow':         0,    // 2 slow alleles — high drug exposure
    'intermediate': 0.5,  // 1 slow + 1 fast allele
    'fast':         1.0,  // 2 fast alleles — normal/rapid clearance
    // Key haplotype alleles
    '*5': 0,   // Slow (most common slow allele in Europeans)
    '*6': 0,   // Slow (most common in Asian/African)
    '*7': 0,   // Slow
    '*14': 0,  // Slow (common in African populations)
    '*4': 1.0, // Fast (reference — wild type)
  },

  // CYP2A6 — Nicotine metabolism, coumarin, some anticancer drugs
  // Also metabolizes tegafur (prodrug of 5-FU)
  CYP2A6: {
    '*1': 1.0,                // Normal
    '*2': 0.0, '*20': 0.0,   // No function
    '*4': 0.0,                // Gene deletion — no function
    '*7': 0.5, '*10': 0.5,   // Decreased
    '*9': 0.5,                // Decreased
    '*12': 0.5,               // Decreased
    '*17': 0.5,               // Decreased (common in African)
    '*28': 0.5,               // Decreased
  },

  // F5 (Factor V Leiden) — Thrombophilia
  // Not activity score — presence of R506Q mutation = increased clotting
  F5: {
    'R506Q_homozygous':  0,    // 80x increased thrombosis risk
    'R506Q_heterozygous': 0.5, // 5x increased thrombosis risk
    'wild_type':          1.0, // Normal
  },

  // F2 (Prothrombin G20210A) — Thrombophilia
  F2: {
    'G20210A_homozygous':  0,    // Very high thrombosis risk
    'G20210A_heterozygous': 0.5, // 3x increased risk
    'wild_type':            1.0,
  },

  // IFNL3 / IL28B — Interferon lambda 3 — Hepatitis C treatment response
  // Predicts response to pegylated interferon + ribavirin
  IFNL3: {
    'CC': 1.0,   // Favorable — high SVR rate (~80%)
    'CT': 0.5,   // Intermediate response
    'TT': 0.0,   // Unfavorable — low SVR rate (~30%)
  },

  // MT-RNR1 — Mitochondrial gene — aminoglycoside-induced hearing loss
  // m.1555A>G mutation: aminoglycosides cause permanent deafness
  'MT-RNR1': {
    'm.1555A>G_present': 0,   // Fatal ototoxicity risk with aminoglycosides
    'wild_type':          1.0,
  },
};

// ─────────────────────────────────────────────────────────────
// Extended phenotype mapping
// ─────────────────────────────────────────────────────────────

function scoreToExtendedPhenotype(gene: string, score: number): MetabolizerType | string {
  switch (gene) {
    case 'HLA-B':
    case 'HLA-A':
      return score === 1 ? 'risk_allele_present' : 'normal';

    case 'G6PD':
      if (score === 0) return 'deficient';
      if (score === 0.5) return 'intermediate';
      return 'normal';

    case 'NUDT15':
      if (score === 0) return 'poor';
      if (score === 0.5) return 'intermediate';
      return 'normal';

    case 'CYP2B6':
      if (score === 0) return 'poor';
      if (score < 1.0) return 'intermediate';
      return 'normal';

    case 'NAT2':
      if (score === 0) return 'poor';     // Slow acetylator
      if (score === 0.5) return 'intermediate';
      return 'normal';                     // Fast/rapid acetylator

    case 'CYP2A6':
      if (score === 0) return 'poor';
      if (score < 1.0) return 'intermediate';
      return 'normal';

    case 'F5':
    case 'F2':
      if (score === 0) return 'high_risk';
      if (score === 0.5) return 'moderate_risk';
      return 'normal';

    case 'IFNL3':
      if (score === 0) return 'poor_response';
      if (score === 0.5) return 'intermediate_response';
      return 'favorable_response';

    case 'MT-RNR1':
      return score === 0 ? 'at_risk' : 'normal';

    default:
      return 'unknown';
  }
}

// ─────────────────────────────────────────────────────────────
// Extended drug rules — 11 new genes
// ─────────────────────────────────────────────────────────────

interface ExtendedDrugRule {
  drug:           string;
  gene:           string;
  phenotypes:     string[];        // Extended phenotype strings
  recommendation: string;
  doseAdjustment: CpicRecommendation['doseAdjustment'];
  classification: CpicRecommendation['classification'];
  alertLevel:     CpicRecommendation['alertLevel'];
  evidenceLevel:  CpicRecommendation['evidenceLevel'];
  guidelineRef:   string;
  criticalNote:   string;         // Clinical urgency note
}

const EXTENDED_DRUG_RULES: ExtendedDrugRule[] = [

  // ═══════════════════════════════════════════════════
  // HLA-B *57:01 — ABACAVIR (HIV)
  // Most critical PGx test globally — FDA requires testing before prescribing
  // ═══════════════════════════════════════════════════
  {
    drug: 'abacavir',
    gene: 'HLA-B',
    phenotypes: ['risk_allele_present'],
    recommendation: 'CONTRAINDICATED: HLA-B*57:01 positive. Do NOT prescribe abacavir. Risk of severe, potentially fatal hypersensitivity reaction (HSR) with fever, rash, nausea, and multi-organ failure. Use alternative ARV regimen (e.g., tenofovir-based).',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2014 (abacavir), FDA label, PREDICT-1 trial',
    criticalNote: 'FDA requires HLA-B*57:01 testing before initiating abacavir. 55-61% of HLA-B*57:01 carriers develop HSR.',
  },

  // ═══════════════════════════════════════════════════
  // HLA-B *58:01 — ALLOPURINOL (gout)
  // ═══════════════════════════════════════════════════
  {
    drug: 'allopurinol',
    gene: 'HLA-B',
    phenotypes: ['risk_allele_present'],
    recommendation: 'CONTRAINDICATED: HLA-B*58:01 positive. Risk of severe cutaneous adverse reactions (SCAR) including Stevens-Johnson Syndrome (SJS) and Toxic Epidermal Necrolysis (TEN) — mortality up to 30%. Use febuxostat or probenecid instead.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2015 (allopurinol)',
    criticalNote: 'HLA-B*58:01 carrier risk of SCAR: 1.5-3.8%. Highest prevalence in Han Chinese, Thai, Korean populations.',
  },

  // ═══════════════════════════════════════════════════
  // HLA-B *15:02 — CARBAMAZEPINE (epilepsy, neuropathic pain)
  // ═══════════════════════════════════════════════════
  {
    drug: 'carbamazepine',
    gene: 'HLA-B',
    phenotypes: ['risk_allele_present'],
    recommendation: 'CONTRAINDICATED: HLA-B*15:02 positive. High risk of carbamazepine-induced Stevens-Johnson Syndrome (SJS) and Toxic Epidermal Necrolysis (TEN). Use alternative anticonvulsant (oxcarbazepine, levetiracetam, valproate).',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2013 (carbamazepine), FDA label (Asian patients)',
    criticalNote: 'FDA recommends HLA-B*15:02 screening in patients of Asian ancestry before carbamazepine. >98% sensitivity in Han Chinese.',
  },
  {
    drug: 'oxcarbazepine',
    gene: 'HLA-B',
    phenotypes: ['risk_allele_present'],
    recommendation: 'CAUTION: HLA-B*15:02 positive. Oxcarbazepine carries lower but non-zero risk of SJS/TEN. Consider alternative if possible.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2013 (carbamazepine crossreactivity)',
    criticalNote: 'Cross-reactivity with carbamazepine possible.',
  },
  {
    drug: 'phenytoin',
    gene: 'HLA-B',
    phenotypes: ['risk_allele_present'],
    recommendation: 'CAUTION: HLA-B*15:02 positive. Some cross-reactivity with phenytoin reported. Consider levetiracetam as alternative.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2020 (phenytoin and HLA)',
    criticalNote: '',
  },

  // ═══════════════════════════════════════════════════
  // HLA-A *31:01 — CARBAMAZEPINE (European/Japanese)
  // ═══════════════════════════════════════════════════
  {
    drug: 'carbamazepine',
    gene: 'HLA-A',
    phenotypes: ['risk_allele_present'],
    recommendation: 'CAUTION: HLA-A*31:01 positive. Increased risk of carbamazepine-induced drug reaction with eosinophilia and systemic symptoms (DRESS) and maculopapular exanthema (MPE). Consider alternative anticonvulsant.',
    doseAdjustment: 'alternative',
    classification: 'actionable',
    alertLevel: 'warning',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2013 (carbamazepine)',
    criticalNote: 'HLA-A*31:01 is more common in European and Japanese populations. OR for DRESS = 25.9.',
  },

  // ═══════════════════════════════════════════════════
  // G6PD — Multiple drugs cause hemolytic anemia
  // ═══════════════════════════════════════════════════
  {
    drug: 'rasburicase',
    gene: 'G6PD',
    phenotypes: ['deficient', 'intermediate'],
    recommendation: 'CONTRAINDICATED: G6PD deficient/intermediate. Rasburicase causes severe hemolytic anemia in G6PD-deficient patients. Use alternative uric acid management (allopurinol, febuxostat).',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2014 (rasburicase), FDA label (Black Box Warning)',
    criticalNote: 'FDA Black Box Warning: G6PD testing required before rasburicase. Can cause methemoglobinemia and acute hemolysis.',
  },
  {
    drug: 'primaquine',
    gene: 'G6PD',
    phenotypes: ['deficient'],
    recommendation: 'CONTRAINDICATED: G6PD deficient. Primaquine causes acute hemolytic anemia in G6PD deficiency. Use alternative malaria prophylaxis/radical cure.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2014 (primaquine), WHO guidelines',
    criticalNote: 'G6PD deficiency is most prevalent in malaria-endemic regions of Africa, Mediterranean, and Asia. Screen before primaquine.',
  },
  {
    drug: 'primaquine',
    gene: 'G6PD',
    phenotypes: ['intermediate'],
    recommendation: 'CAUTION: G6PD intermediate. Weekly dosing of primaquine (not daily) is safer. Monitor for hemolysis.',
    doseAdjustment: 'decrease',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2014 (primaquine)',
    criticalNote: '',
  },
  {
    drug: 'dapsone',
    gene: 'G6PD',
    phenotypes: ['deficient'],
    recommendation: 'CAUTION: G6PD deficient. Dapsone can cause hemolytic anemia. Monitor hemoglobin and reticulocyte count. Consider alternative for PCP prophylaxis (trimethoprim-sulfamethoxazole).',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2014 (dapsone)',
    criticalNote: 'Dapsone used for leprosy, PCP prophylaxis, malaria — common in Africa.',
  },
  {
    drug: 'nitrofurantoin',
    gene: 'G6PD',
    phenotypes: ['deficient'],
    recommendation: 'AVOID: G6PD deficient. Nitrofurantoin can trigger hemolytic anemia. Use alternative for UTI treatment (trimethoprim, cephalexin).',
    doseAdjustment: 'avoid',
    classification: 'actionable',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'FDA label',
    criticalNote: '',
  },
  {
    drug: 'chloroquine',
    gene: 'G6PD',
    phenotypes: ['deficient'],
    recommendation: 'CAUTION: G6PD deficient. Chloroquine rarely causes hemolysis in G6PD-deficient patients at standard doses, but monitor for signs of hemolysis. Benefit often outweighs risk in malaria-endemic regions.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'WHO guidelines on G6PD and antimalarials',
    criticalNote: 'Malaria risk in Africa makes chloroquine benefit usually > hemolysis risk in mild G6PD deficiency.',
  },

  // ═══════════════════════════════════════════════════
  // NUDT15 — Thiopurines (critical in Asian patients)
  // ═══════════════════════════════════════════════════
  {
    drug: 'azathioprine',
    gene: 'NUDT15',
    phenotypes: ['poor'],
    recommendation: 'CONTRAINDICATED: NUDT15 poor metabolizer. Severe thiopurine toxicity (myelosuppression) expected. Even with normal TPMT, NUDT15 deficiency causes toxicity in Asian patients. Reduce dose by 50-90% or use alternative immunosuppressant.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2018 (thiopurines with NUDT15)',
    criticalNote: 'NUDT15*3 allele found in 10-20% of East Asian and 2% of South Asian patients. Standard TPMT testing misses this toxicity.',
  },
  {
    drug: 'mercaptopurine',
    gene: 'NUDT15',
    phenotypes: ['poor'],
    recommendation: 'CONTRAINDICATED: NUDT15 poor metabolizer. Fatal myelosuppression possible at standard doses. Reduce starting dose by 50-90%.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2018 (thiopurines with NUDT15)',
    criticalNote: 'Most common PGx adverse event in pediatric leukemia treatment in Asian populations.',
  },
  {
    drug: 'thioguanine',
    gene: 'NUDT15',
    phenotypes: ['poor'],
    recommendation: 'CONTRAINDICATED: NUDT15 poor metabolizer. Severe myelosuppression risk. Use alternative or reduce dose by 50-90%.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2018 (thiopurines with NUDT15)',
    criticalNote: '',
  },
  {
    drug: 'azathioprine',
    gene: 'NUDT15',
    phenotypes: ['intermediate'],
    recommendation: 'Reduce azathioprine starting dose by 30-50%. NUDT15 intermediate metabolizer. Monitor CBC more frequently.',
    doseAdjustment: 'decrease',
    classification: 'actionable',
    alertLevel: 'warning',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2018',
    criticalNote: '',
  },

  // ═══════════════════════════════════════════════════
  // CYP2B6 — EFAVIRENZ (HIV treatment — critical in Africa)
  // ═══════════════════════════════════════════════════
  {
    drug: 'efavirenz',
    gene: 'CYP2B6',
    phenotypes: ['poor'],
    recommendation: 'DOSE REDUCTION: CYP2B6 poor metabolizer. Efavirenz plasma levels 2-4x higher than expected. High risk of central nervous system toxicity (vivid dreams, dizziness, hallucinations, suicidal ideation). Reduce dose to 400 mg/day or switch to alternative ARV (dolutegravir).',
    doseAdjustment: 'decrease',
    classification: 'actionable',
    alertLevel: 'warning',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2019 (efavirenz)',
    criticalNote: 'CYP2B6*6 (rs3745274) is 2-4x more common in African populations. Up to 20% of Africans are CYP2B6 poor metabolizers — the highest efavirenz toxicity burden in the world.',
  },
  {
    drug: 'efavirenz',
    gene: 'CYP2B6',
    phenotypes: ['intermediate'],
    recommendation: 'Monitor for CNS toxicity. CYP2B6 intermediate metabolizer — efavirenz levels modestly elevated. Standard 600 mg dose appropriate but monitor for insomnia, dizziness, and mood changes.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2019 (efavirenz)',
    criticalNote: '',
  },
  {
    drug: 'bupropion',
    gene: 'CYP2B6',
    phenotypes: ['poor'],
    recommendation: 'Reduce bupropion dose. CYP2B6 poor metabolizer — higher bupropion exposure increases seizure risk. Use lowest effective dose and monitor.',
    doseAdjustment: 'decrease',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC (bupropion/CYP2B6)',
    criticalNote: '',
  },
  {
    drug: 'methadone',
    gene: 'CYP2B6',
    phenotypes: ['poor'],
    recommendation: 'Monitor methadone levels closely. CYP2B6 poor metabolizer — higher methadone exposure, risk of QT prolongation. Consider dose reduction.',
    doseAdjustment: 'decrease',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC (methadone/CYP2B6)',
    criticalNote: '',
  },
  {
    drug: 'cyclophosphamide',
    gene: 'CYP2B6',
    phenotypes: ['poor'],
    recommendation: 'CAUTION: CYP2B6 poor metabolizer — reduced cyclophosphamide activation. May need higher doses for adequate efficacy. Monitor treatment response.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'PharmGKB (cyclophosphamide/CYP2B6)',
    criticalNote: 'Cyclophosphamide is a prodrug activated by CYP2B6. Poor metabolizers may have inadequate therapeutic effect.',
  },

  // ═══════════════════════════════════════════════════
  // NAT2 — ISONIAZID (TB treatment — critical in Africa)
  // ═══════════════════════════════════════════════════
  {
    drug: 'isoniazid',
    gene: 'NAT2',
    phenotypes: ['poor'],    // Slow acetylator
    recommendation: 'DOSE ADJUSTMENT: NAT2 slow acetylator. Higher isoniazid plasma levels increase risk of peripheral neuropathy (up to 50% without pyridoxine supplementation) and hepatotoxicity. Always co-prescribe pyridoxine (vitamin B6) 25-50 mg/day. Consider dose reduction in slow acetylators with signs of toxicity.',
    doseAdjustment: 'monitor',
    classification: 'actionable',
    alertLevel: 'warning',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2020 (isoniazid/NAT2)',
    criticalNote: 'Slow acetylators represent 50-60% of East Africans. Peripheral neuropathy in 10-20% of slow acetylators without B6. This is the most clinically significant PGx finding for TB treatment.',
  },
  {
    drug: 'isoniazid',
    gene: 'NAT2',
    phenotypes: ['normal'],  // Fast acetylator
    recommendation: 'NAT2 fast acetylator. Isoniazid is cleared rapidly. Standard TB dosing generally adequate. Some evidence that fast acetylators may benefit from higher doses or more frequent dosing for adequate drug exposure.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'info',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2020 (isoniazid/NAT2)',
    criticalNote: '',
  },
  {
    drug: 'hydralazine',
    gene: 'NAT2',
    phenotypes: ['poor'],
    recommendation: 'Slow acetylator. Higher hydralazine exposure increases lupus-like syndrome risk. Consider alternative antihypertensive (amlodipine, lisinopril). If hydralazine necessary, use lowest effective dose.',
    doseAdjustment: 'decrease',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC (hydralazine/NAT2)',
    criticalNote: '',
  },
  {
    drug: 'procainamide',
    gene: 'NAT2',
    phenotypes: ['poor'],
    recommendation: 'Slow acetylator. Procainamide accumulates at higher levels, increasing drug-induced lupus risk. Monitor ANA titers and lupus symptoms.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'PharmGKB (procainamide/NAT2)',
    criticalNote: '',
  },
  {
    drug: 'sulfamethoxazole',
    gene: 'NAT2',
    phenotypes: ['poor'],
    recommendation: 'Slow acetylator. Elevated sulfonamide metabolites increase risk of hypersensitivity reactions. Monitor for rash, fever, and hepatotoxicity with sulfonamide antibiotics.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'info',
    evidenceLevel: 'C',
    guidelineRef: 'PharmGKB (sulfonamides/NAT2)',
    criticalNote: '',
  },

  // ═══════════════════════════════════════════════════
  // F5 (Factor V Leiden) — ORAL CONTRACEPTIVES, HRT
  // ═══════════════════════════════════════════════════
  {
    drug: 'oral_contraceptives',
    gene: 'F5',
    phenotypes: ['high_risk'],
    recommendation: 'HIGH RISK: Factor V Leiden homozygous. Oral contraceptives increase VTE risk 50-100x in homozygous carriers. Avoid estrogen-containing contraceptives. Use progestin-only pill, IUD, or barrier methods.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'ACOG guidelines, CPIC (thrombophilia)',
    criticalNote: 'Homozygous Factor V Leiden: 80x baseline VTE risk. Combined with OCP: 50-100x risk. DVT/PE risk extremely high.',
  },
  {
    drug: 'oral_contraceptives',
    gene: 'F5',
    phenotypes: ['moderate_risk'],
    recommendation: 'CAUTION: Factor V Leiden heterozygous. Oral contraceptives increase VTE risk 7-10x. Consider non-estrogen alternatives (progestin-only, IUD). If OCP is prescribed, counsel on VTE symptoms and anticoagulation.',
    doseAdjustment: 'alternative',
    classification: 'actionable',
    alertLevel: 'warning',
    evidenceLevel: 'A',
    guidelineRef: 'ACOG guidelines',
    criticalNote: 'Heterozygous Factor V Leiden: 5x baseline VTE risk. Combined with OCP: 7-10x risk.',
  },
  {
    drug: 'hormone_replacement_therapy',
    gene: 'F5',
    phenotypes: ['high_risk', 'moderate_risk'],
    recommendation: 'CAUTION: Factor V Leiden + HRT significantly increases VTE risk. Consider non-hormonal alternatives for menopause symptoms. If HRT is necessary, use transdermal (not oral) formulation which carries lower VTE risk.',
    doseAdjustment: 'alternative',
    classification: 'actionable',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'ACOG/NAMS guidelines',
    criticalNote: '',
  },

  // ═══════════════════════════════════════════════════
  // F2 (Prothrombin) — Thrombophilia
  // ═══════════════════════════════════════════════════
  {
    drug: 'oral_contraceptives',
    gene: 'F2',
    phenotypes: ['high_risk', 'moderate_risk'],
    recommendation: 'Prothrombin G20210A mutation detected. Oral contraceptives significantly increase VTE risk. Avoid estrogen-containing contraceptives. Consider progestin-only or non-hormonal methods.',
    doseAdjustment: 'avoid',
    classification: 'actionable',
    alertLevel: 'warning',
    evidenceLevel: 'A',
    guidelineRef: 'ACOG guidelines',
    criticalNote: 'Prothrombin G20210A: 3x baseline VTE risk. Combined with OCP: 15x risk.',
  },

  // ═══════════════════════════════════════════════════
  // IFNL3 — PEGYLATED INTERFERON + RIBAVIRIN (Hep C)
  // ═══════════════════════════════════════════════════
  {
    drug: 'peginterferon_alpha',
    gene: 'IFNL3',
    phenotypes: ['favorable_response'],
    recommendation: 'Favorable response predicted (IL28B CC genotype). High likelihood of sustained virologic response (SVR ~80%) with pegylated interferon + ribavirin treatment. Consider this regimen if DAA access is limited.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2012 (peginterferon)',
    criticalNote: 'IL28B CC is most common in East Asian populations. Provides context for treatment decision when direct-acting antivirals (DAAs) are unavailable.',
  },
  {
    drug: 'peginterferon_alpha',
    gene: 'IFNL3',
    phenotypes: ['poor_response'],
    recommendation: 'Unfavorable response predicted (IL28B TT genotype). Low likelihood of SVR (~30%) with pegylated interferon + ribavirin. Strongly prefer direct-acting antivirals (sofosbuvir/ledipasvir, glecaprevir/pibrentasvir) if accessible.',
    doseAdjustment: 'alternative',
    classification: 'actionable',
    alertLevel: 'warning',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2012 (peginterferon)',
    criticalNote: '',
  },

  // ═══════════════════════════════════════════════════
  // MT-RNR1 — AMINOGLYCOSIDES (gentamicin, tobramycin, amikacin)
  // ═══════════════════════════════════════════════════
  {
    drug: 'gentamicin',
    gene: 'MT-RNR1',
    phenotypes: ['at_risk'],
    recommendation: 'CONTRAINDICATED: MT-RNR1 m.1555A>G mutation present. Any exposure to aminoglycoside antibiotics (gentamicin, tobramycin, amikacin, streptomycin) can cause permanent, profound bilateral deafness. Use alternative antibiotics (fluoroquinolones, beta-lactams, vancomycin).',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (aminoglycosides/MT-RNR1)',
    criticalNote: 'Single aminoglycoside dose can cause irreversible deafness in m.1555A>G carriers. This mutation is maternally inherited — all maternal relatives are also at risk.',
  },
  {
    drug: 'tobramycin',
    gene: 'MT-RNR1',
    phenotypes: ['at_risk'],
    recommendation: 'CONTRAINDICATED: MT-RNR1 m.1555A>G mutation. Avoid tobramycin — permanent deafness risk. Use alternative antibiotics.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (aminoglycosides/MT-RNR1)',
    criticalNote: '',
  },
  {
    drug: 'amikacin',
    gene: 'MT-RNR1',
    phenotypes: ['at_risk'],
    recommendation: 'CONTRAINDICATED: MT-RNR1 m.1555A>G mutation. Avoid amikacin (also used for drug-resistant TB) — permanent deafness risk. Report to patient and family members (maternally inherited).',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (aminoglycosides/MT-RNR1)',
    criticalNote: 'Amikacin is used for drug-resistant TB. MT-RNR1 screening is especially important in TB-endemic regions.',
  },
  {
    drug: 'streptomycin',
    gene: 'MT-RNR1',
    phenotypes: ['at_risk'],
    recommendation: 'CONTRAINDICATED: MT-RNR1 m.1555A>G mutation. Avoid streptomycin — permanent deafness risk. This includes streptomycin-containing TB regimens.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (aminoglycosides/MT-RNR1)',
    criticalNote: '',
  },

  // ═══════════════════════════════════════════════════
  // CYP2A6 — NICOTINE / SMOKING CESSATION
  // ═══════════════════════════════════════════════════
  {
    drug: 'nicotine_replacement',
    gene: 'CYP2A6',
    phenotypes: ['poor'],
    recommendation: 'CYP2A6 poor metabolizer (slow nicotine metabolizer). Lower nicotine replacement therapy (NRT) dose may be adequate. Benefit from NRT is similar to normal metabolizers but patch may be more effective than gum.',
    doseAdjustment: 'decrease',
    classification: 'caution',
    alertLevel: 'info',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC (nicotine/CYP2A6)',
    criticalNote: 'CYP2A6 slow metabolizers naturally smoke fewer cigarettes and are easier to treat for smoking cessation.',
  },
  {
    drug: 'varenicline',
    gene: 'CYP2A6',
    phenotypes: ['poor'],
    recommendation: 'CYP2A6 poor metabolizer. Varenicline (Chantix) may be particularly effective as nicotine replacement is less needed due to slow nicotine clearance. Standard dosing appropriate.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC (smoking cessation/CYP2A6)',
    criticalNote: '',
  },
];

// ─────────────────────────────────────────────────────────────
// Extended engine entry point
// ─────────────────────────────────────────────────────────────

export interface ExtendedGenotypeCall {
  gene:      string;
  allele:    string;    // For HLA: '*57:01_present', '*57:01_absent'
                        // For G6PD: 'deficient', 'normal'
                        // For NAT2: 'slow', 'fast', 'intermediate'
                        // For F5/F2: 'R506Q_heterozygous', 'wild_type' etc.
  source:    string;    // rsID that determined this call
}

export interface ExtendedCpicRecommendation {
  gene:          string;
  drug:          string;
  phenotype:     string;
  allele:        string;
  recommendation: string;
  doseAdjustment: CpicRecommendation['doseAdjustment'];
  classification: CpicRecommendation['classification'];
  alertLevel:    CpicRecommendation['alertLevel'];
  evidenceLevel: CpicRecommendation['evidenceLevel'];
  guidelineRef:  string;
  criticalNote:  string;
  source:        string;
}

/**
 * Get CPIC recommendations for extended gene calls (HLA, G6PD, etc.)
 */
export function getExtendedCpicRecommendations(calls: ExtendedGenotypeCall[]): ExtendedCpicRecommendation[] {
  const results: ExtendedCpicRecommendation[] = [];

  for (const call of calls) {
    const scores = EXTENDED_ACTIVITY_SCORES[call.gene];
    if (!scores) continue;

    const score = scores[call.allele];
    if (score === undefined) continue;

    const phenotype = scoreToExtendedPhenotype(call.gene, score);

    const matchingRules = EXTENDED_DRUG_RULES.filter(
      r => r.gene === call.gene && r.phenotypes.includes(phenotype)
    );

    for (const rule of matchingRules) {
      results.push({
        gene:           call.gene,
        drug:           rule.drug,
        phenotype,
        allele:         call.allele,
        recommendation: rule.recommendation,
        doseAdjustment: rule.doseAdjustment,
        classification: rule.classification,
        alertLevel:     rule.alertLevel,
        evidenceLevel:  rule.evidenceLevel,
        guidelineRef:   rule.guidelineRef,
        criticalNote:   rule.criticalNote,
        source:         call.source,
      });
    }
  }

  return results;
}

/**
 * Combined: get recommendations from both standard CPIC engine
 * and the extended gene engine.
 */
export function getAllPgxRecommendations(
  standardCalls: GenotypeCall[],
  extendedCalls: ExtendedGenotypeCall[],
): {
  standard:  CpicRecommendation[];
  extended:  ExtendedCpicRecommendation[];
  combined:  Array<CpicRecommendation | ExtendedCpicRecommendation>;
} {
  const standard  = getAllCpicRecommendations(standardCalls);
  const extended  = getExtendedCpicRecommendations(extendedCalls);
  const combined  = [...standard, ...extended];
  return { standard, extended, combined };
}

export const EXTENDED_ACTIVITY_SCORES_EXPORT = EXTENDED_ACTIVITY_SCORES;
export const EXTENDED_DRUG_RULES_EXPORT       = EXTENDED_DRUG_RULES;
