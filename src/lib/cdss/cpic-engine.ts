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
