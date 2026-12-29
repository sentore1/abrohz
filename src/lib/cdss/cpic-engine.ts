/**
 * CPIC (Clinical Pharmacogenetics Implementation Consortium) Engine
 * Deterministic genotype-to-phenotype mapping and dose recommendation rules.
 *
 * Unlike the LLM-based drug_response category, this engine uses coded
 * clinical rules from CPIC guidelines   no probabilistic text generation.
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
    '*3': 0.0,           // No function (non-expressors   most common)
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
    '*28': 0.5,             // Decreased (TA7 allele   Gilbert syndrome)
    '*37': 0.0,             // No function
    '*80': 0.0,             // No function
  },
  // ── CYP3A4   Major drug-metabolising enzyme ───────────────
  // *1 = normal function (most people); *22 and *17 = decreased function
  // Combined CYP3A4 + CYP3A5 genotype predicts tacrolimus dose requirement
  CYP3A4: {
    '*1':   1.0,   // Normal function (reference)
    '*1B':  1.0,   // *1B   no functional change despite promoter SNP
    '*22':  0.5,   // Decreased function (~40-50% expression reduction)
    '*17':  0.5,   // Decreased function (I369T, rare, similar effect to *22)
  },
  // ── CYP4F2   Warfarin (vitamin K oxidation) ───────────────
  // *1 = normal function (most people); *3 (rs2108622) = reduced function
  // Reduced CYP4F2 → less vitamin K1 oxidation → more vitamin K1 available
  // → need HIGHER warfarin doses (counter-intuitive vs CYP2C9)
  CYP4F2: {
    '*1': 1.0,   // Normal function
    '*3': 0.5,   // Reduced function (rs2108622, V433M)   ~30% frequency European
  },
  // ── ABCG2   Statin transport / urate excretion ────────────
  // Q141K (rs2231142) = decreased function allele (most important variant)
  // Reduced ABCG2 → higher statin plasma levels (esp. rosuvastatin)
  // Also reduces renal urate excretion → gout risk
  ABCG2: {
    'normal':   1.0,   // No Q141K
    'Q141K':    0.5,   // One Q141K allele (heterozygous)   decreased function
    'Q141K_hom': 0.0,  // Homozygous Q141K   poor function
  },
  // ── MTHFR   Folate metabolism / methotrexate toxicity ──────
  // C677T (rs1801133): TT genotype → ~70% enzyme activity reduction
  // A1298C (rs1801131): CC genotype → ~40% reduction; compound het 677T/1298C ~50-60%
  MTHFR: {
    'normal':         1.0,   // CC at both loci
    'C677T_het':      0.7,   // CT genotype at rs1801133
    'C677T_hom':      0.3,   // TT genotype at rs1801133   severely reduced
    'A1298C_het':     0.8,   // AC genotype at rs1801131
    'A1298C_hom':     0.6,   // CC genotype at rs1801131
    'compound_het':   0.5,   // CT at rs1801133 + AC at rs1801131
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
      if (score >= 1.0) return 'intermediate';   // (*1/*3)   still expresses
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

    case 'CYP3A4':
      // *1/*1 = normal; *1/*22 or *1/*17 = intermediate; *22/*22 = poor
      if (score >= 2.0) return 'normal';
      if (score >= 1.0) return 'intermediate';
      return 'poor';

    case 'CYP4F2':
      // Higher score = more vitamin K oxidation = need LOWER warfarin dose
      // *3/*3 (score 0.5+0.5=1.0) → needs 25–35% higher warfarin dose
      if (score >= 2.0) return 'normal';
      if (score >= 1.0) return 'intermediate'; // *1/*3   modest warfarin dose increase
      return 'poor'; // *3/*3   significant warfarin dose increase needed

    case 'ABCG2':
      if (score >= 2.0) return 'normal';
      if (score >= 0.5) return 'intermediate';
      return 'poor';

    case 'MTHFR':
      if (score >= 0.9) return 'normal';
      if (score >= 0.5) return 'intermediate';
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

  // ══════════════════════════════════════════════════════════════
  // CYP3A4   TACROLIMUS, MIDAZOLAM, SIMVASTATIN, CYCLOSPORINE
  // CPIC Level A for tacrolimus (combined with CYP3A5)
  // *22 (*1/*22 = intermediate; *22/*22 = poor) → higher substrate levels
  // ══════════════════════════════════════════════════════════════
  {
    drug: 'tacrolimus',
    gene: 'CYP3A4',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021 (tacrolimus/CYP3A4+CYP3A5)',
    recommendations: {
      poor: {
        // CYP3A4 *22/*22   rare but important
        recommendation: 'CYP3A4 poor metabolizer (*22/*22)   reduce tacrolimus starting dose by 30–50%. Significantly higher tacrolimus exposure expected. Use therapeutic drug monitoring (TDM) with target trough levels. Assess in combination with CYP3A5 genotype   combined CYP3A4+CYP3A5 poor function predicts very high tacrolimus levels.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        // CYP3A4 *1/*22   most common actionable genotype (~5-7% Europeans)
        recommendation: 'CYP3A4 intermediate metabolizer (*1/*22 or *1/*17)   reduce tacrolimus starting dose by 15–25%. Higher tacrolimus exposure than CYP3A5 genotype alone predicts. Monitor trough levels closely. This is particularly important when combined with CYP3A5 non-expressor (*3/*3) genotype.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'CYP3A4 normal metabolizer   no CYP3A4-based dose adjustment needed. Use CYP3A5 genotype for tacrolimus dosing guidance.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'midazolam',
    gene: 'CYP3A4',
    evidenceLevel: 'B',
    guidelineRef: 'DPWG 2020 (midazolam/CYP3A4)',
    recommendations: {
      poor: {
        recommendation: 'Reduce midazolam dose by 50% and use lowest effective dose. CYP3A4 poor metabolizer   significantly higher sedation depth and prolonged duration. Risk of respiratory depression. Titrate carefully with monitoring.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Reduce midazolam initial dose by 25%. CYP3A4 intermediate   moderately elevated midazolam levels. Standard monitoring with readiness to reduce subsequent doses.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard midazolam dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'cyclosporine',
    gene: 'CYP3A4',
    evidenceLevel: 'B',
    guidelineRef: 'DPWG 2020 (cyclosporine/CYP3A4)',
    recommendations: {
      poor: {
        recommendation: 'Reduce cyclosporine starting dose by 25–30%. CYP3A4 poor metabolizer   higher cyclosporine trough levels, risk of nephrotoxicity, hypertension, and neurotoxicity at standard doses. TDM mandatory.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Monitor cyclosporine levels more frequently. CYP3A4 intermediate   modestly elevated levels. TDM-guided dosing.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard cyclosporine dosing with routine TDM.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'fentanyl',
    gene: 'CYP3A4',
    evidenceLevel: 'B',
    guidelineRef: 'DPWG 2020 (fentanyl/CYP3A4)',
    recommendations: {
      poor: {
        recommendation: 'Reduce fentanyl dose by 25–50% or use alternative opioid. CYP3A4 poor metabolizer   higher fentanyl plasma levels, prolonged and enhanced sedation, respiratory depression risk.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Reduce fentanyl initial dose by 25% with careful titration. CYP3A4 intermediate   modestly elevated levels.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard fentanyl dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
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

  // ══════════════════════════════════════════════════════════════
  // PSYCHIATRIC DRUGS   CYP2D6, CYP2C19, CYP1A2
  // Source: CPIC guidelines for antidepressants (2020) and
  //         antipsychotics (2021); DPWG guidelines; FDA labels.
  // ══════════════════════════════════════════════════════════════

  // ── Tricyclic antidepressants (TCAs)   CYP2D6 + CYP2C19 ────
  // TCAs have narrow therapeutic windows; genotype-guided dosing
  // is strongly recommended (CPIC Level A).
  {
    drug: 'amitriptyline',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2020 (TCAs)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid amitriptyline. Ultrarapid CYP2D6 metabolizer   markedly reduced drug levels, ineffective at standard doses. Use alternative antidepressant (SSRI, SNRI) with less CYP2D6 dependence.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Avoid amitriptyline or reduce dose by 50% with TDM. Poor CYP2D6 metabolizer   2–5× higher drug levels, increased risk of anticholinergic toxicity, QTc prolongation, and cardiac arrhythmia.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Consider 25% dose reduction. CYP2D6 intermediate metabolizer   moderately elevated amitriptyline levels. Use therapeutic drug monitoring (TDM) if available.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard amitriptyline dosing. Monitor for therapeutic response and tolerability.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'amitriptyline',
    gene: 'CYP2C19',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2020 (TCAs)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid amitriptyline. CYP2C19 ultrarapid metabolizer   reduced active metabolite nortriptyline, inadequate antidepressant effect.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Reduce amitriptyline dose by 50% or switch to alternative. CYP2C19 poor metabolizer   elevated levels of amitriptyline and nortriptyline, increased toxicity risk.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Consider 25% starting dose reduction. Use TDM. CYP2C19 intermediate metabolizer.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
    },
  },
  {
    drug: 'nortriptyline',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2020 (TCAs)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid nortriptyline. Ultrarapid CYP2D6   sub-therapeutic plasma levels expected. Use alternative antidepressant.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Reduce nortriptyline dose by 50% with TDM. Poor CYP2D6   2–5× higher levels, risk of cardiac toxicity (QTc prolongation, arrhythmia) and anticholinergic effects.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Consider 25% dose reduction with TDM. CYP2D6 intermediate metabolizer.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard nortriptyline dosing with routine monitoring.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'clomipramine',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2020 (TCAs)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid clomipramine. Ultrarapid CYP2D6   sub-therapeutic levels, treatment failure likely.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Reduce clomipramine dose by 50% with TDM. CYP2D6 poor metabolizer   high exposure, risk of seizures and cardiac toxicity.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Consider 25% dose reduction. Use TDM.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
    },
  },

  // ── SSRIs   CYP2C19 and CYP2D6 ──────────────────────────────
  {
    drug: 'citalopram',
    gene: 'CYP2C19',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2015 (citalopram/escitalopram)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid citalopram. CYP2C19 ultrarapid metabolizer   markedly reduced plasma levels, inadequate antidepressant effect. Use sertraline or mirtazapine (not CYP2C19-dependent).',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Reduce citalopram to max 20 mg/day (from standard 40 mg). CYP2C19 poor metabolizer   2× higher exposure, increased QTc prolongation risk. FDA warns against >20 mg/day in poor metabolizers.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Initiate at standard dose but monitor QTc. CYP2C19 intermediate metabolizer   modestly elevated levels.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard citalopram dosing up to 40 mg/day.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'escitalopram',
    gene: 'CYP2C19',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2015 (citalopram/escitalopram)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid escitalopram. CYP2C19 ultrarapid metabolizer   sub-therapeutic levels. Use sertraline or mirtazapine instead.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Reduce escitalopram to max 10 mg/day. CYP2C19 poor metabolizer   elevated exposure, QTc risk. FDA label recommends dose reduction.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Initiate at standard dose. Monitor for side effects. CYP2C19 intermediate metabolizer.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard escitalopram dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'sertraline',
    gene: 'CYP2C19',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2015 (sertraline/CYP2C19)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Consider higher sertraline starting dose or alternative. CYP2C19 ultrarapid   modestly reduced levels.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'info',
      },
      poor: {
        recommendation: 'Initiate sertraline at 50% starting dose and titrate carefully. CYP2C19 poor metabolizer   elevated exposure. Generally considered a preferred SSRI in poor metabolizers when needed.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard sertraline dosing. Generally preferred SSRI for CYP2C19 poor metabolizers.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'paroxetine',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2020 (paroxetine/CYP2D6)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid paroxetine. CYP2D6 ultrarapid metabolizer   sub-therapeutic levels. Also: paroxetine is a potent CYP2D6 inhibitor and causes phenoconversion in normal metabolizers.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Reduce paroxetine dose by 50% or use alternative SSRI. CYP2D6 poor metabolizer   very high exposure. Note: paroxetine itself inhibits CYP2D6, creating a drug-gene-drug interaction risk.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Start at low dose and titrate. CYP2D6 intermediate metabolizer   increased exposure expected.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard paroxetine dosing. Note: paroxetine inhibits CYP2D6 and can convert normal metabolizers to functional poor metabolizers for CYP2D6-dependent co-medications.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'fluoxetine',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2020 (fluoxetine/CYP2D6)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid fluoxetine. CYP2D6 ultrarapid   sub-therapeutic levels. Use escitalopram or sertraline.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Reduce fluoxetine dose by 50% or use alternative. CYP2D6 poor metabolizer   2–4× higher exposure. Also: fluoxetine inhibits CYP2D6 (like paroxetine), increasing co-medication risks.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Initiate at lower dose. CYP2D6 intermediate   moderately elevated levels.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard fluoxetine dosing. Note: fluoxetine and its active metabolite norfluoxetine are potent CYP2D6 inhibitors   monitor co-medications metabolized by CYP2D6.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'venlafaxine',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2020 (venlafaxine/CYP2D6)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid venlafaxine or increase dose with monitoring. CYP2D6 ultrarapid   reduced conversion to active metabolite O-desmethylvenlafaxine; consider desvenlafaxine directly.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      poor: {
        recommendation: 'Reduce venlafaxine starting dose by 50% or switch to desvenlafaxine (not CYP2D6-dependent). CYP2D6 poor metabolizer   4× higher parent drug levels, cardiovascular toxicity risk (QTc, hypertension).',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Initiate at lower dose and titrate. CYP2D6 intermediate   modestly elevated levels.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard venlafaxine dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Antipsychotics   CYP2D6 ──────────────────────────────────
  {
    drug: 'risperidone',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021 (risperidone/CYP2D6)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid risperidone or use with TDM. CYP2D6 ultrarapid   sub-therapeutic risperidone + 9-hydroxyrisperidone levels, risk of treatment failure. Consider aripiprazole or quetiapine.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      poor: {
        recommendation: 'Reduce risperidone starting dose by 50% and titrate slowly. CYP2D6 poor metabolizer   2× higher risperidone exposure, increased risk of EPS (extrapyramidal symptoms), tardive dyskinesia, and QTc prolongation.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Initiate at 50–75% of standard dose. CYP2D6 intermediate metabolizer   moderately elevated risperidone levels.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard risperidone dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'haloperidol',
    gene: 'CYP2D6',
    evidenceLevel: 'B',
    guidelineRef: 'DPWG 2019 (haloperidol/CYP2D6)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Consider higher starting dose with TDM. CYP2D6 ultrarapid   sub-therapeutic haloperidol levels and risk of psychotic relapse.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      poor: {
        recommendation: 'Reduce haloperidol dose by 50% or use TDM guidance. CYP2D6 poor metabolizer   2–3× higher levels, increased EPS, tardive dyskinesia, and QTc risk.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Reduce haloperidol dose by 25%. Monitor for EPS. CYP2D6 intermediate metabolizer.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard haloperidol dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'aripiprazole',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021 (aripiprazole/CYP2D6)',
    recommendations: {
      poor: {
        recommendation: 'Reduce aripiprazole dose by 50% (FDA label). CYP2D6 poor metabolizer   2× higher aripiprazole AUC. FDA recommends half the usual dose.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Consider dose reduction of 25%. CYP2D6 intermediate   modestly elevated aripiprazole levels.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard aripiprazole dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Clozapine   CYP1A2 ───────────────────────────────────────
  // CYP1A2 is already mapped via rs762551 (*1F allele)
  {
    drug: 'clozapine',
    gene: 'CYP1A2',
    evidenceLevel: 'B',
    guidelineRef: 'DPWG 2019 (clozapine/CYP1A2)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Increase clozapine dose under TDM guidance. CYP1A2 ultrarapid (*1F)   reduced plasma levels, risk of treatment failure for refractory schizophrenia.',
        doseAdjustment: 'increase',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      poor: {
        recommendation: 'Reduce clozapine starting dose by 50% with mandatory TDM. CYP1A2 poor metabolizer   2–4× higher clozapine levels, seizure risk, agranulocytosis risk, and sedation.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard clozapine dosing with mandatory clozapine TDM and WBC monitoring per protocol.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ══════════════════════════════════════════════════════════════
  // PAIN / ANAESTHESIA   CYP2D6
  // ══════════════════════════════════════════════════════════════

  // ── Hydrocodone (CYP2D6) ─────────────────────────────────────
  {
    drug: 'hydrocodone',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021 (opioids/CYP2D6)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid hydrocodone. CYP2D6 ultrarapid metabolizer   rapid conversion to hydromorphone (active), risk of respiratory depression and opioid toxicity. Use non-opioid or non-CYP2D6-metabolized opioid (e.g., morphine, oxymorphone).',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Avoid hydrocodone. CYP2D6 poor metabolizer   minimal conversion to active hydromorphone, inadequate analgesia. Use morphine or oxymorphone instead.',
        doseAdjustment: 'avoid',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Use with caution. CYP2D6 intermediate   reduced hydromorphone formation, potentially less efficacy. Monitor analgesic response.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard hydrocodone dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ══════════════════════════════════════════════════════════════
  // ANTIEMETICS   CYP2D6
  // ══════════════════════════════════════════════════════════════

  // ── Ondansetron (CYP2D6) ─────────────────────────────────────
  {
    drug: 'ondansetron',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (ondansetron/CYP2D6)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid ondansetron. CYP2D6 ultrarapid metabolizer   markedly reduced plasma levels, inadequate antiemetic effect. Use alternative 5-HT3 antagonist not metabolized by CYP2D6 (e.g., granisetron, palonosetron).',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Use with caution or avoid ondansetron. CYP2D6 poor metabolizer   higher ondansetron exposure, increased QTc prolongation risk. Consider granisetron or palonosetron as alternatives.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Standard ondansetron dosing with ECG monitoring if other QTc risk factors present. CYP2D6 intermediate   modestly elevated levels.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard ondansetron dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Tropisetron (CYP2D6) ──────────────────────────────────────
  {
    drug: 'tropisetron',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'DPWG 2019 (tropisetron/CYP2D6)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid tropisetron. CYP2D6 ultrarapid   sub-therapeutic levels, inadequate antiemesis. Use granisetron or palonosetron.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Use granisetron or palonosetron instead. CYP2D6 poor   elevated tropisetron exposure, QTc risk.',
        doseAdjustment: 'avoid',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard tropisetron dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ══════════════════════════════════════════════════════════════
  // ADHD   CYP2D6
  // ══════════════════════════════════════════════════════════════

  // ── Atomoxetine (CYP2D6) ─────────────────────────────────────
  {
    drug: 'atomoxetine',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2019 (atomoxetine/CYP2D6)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid atomoxetine or use with TDM. CYP2D6 ultrarapid metabolizer   markedly reduced plasma levels (10–20× lower), inadequate therapeutic effect for ADHD. Consider methylphenidate or amphetamine (not CYP2D6-dependent).',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Reduce atomoxetine starting dose by 50%. CYP2D6 poor metabolizer   10–20× higher plasma exposure. High risk of cardiovascular effects (tachycardia, hypertension), appetite suppression, and mood changes. Titrate very slowly.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Initiate atomoxetine at 50–75% of standard dose. CYP2D6 intermediate metabolizer   moderately elevated levels. Monitor BP, HR, and mood.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard atomoxetine dosing. Titrate every 3 days as per label.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ══════════════════════════════════════════════════════════════
  // CARDIOLOGY   CYP2D6
  // ══════════════════════════════════════════════════════════════

  // ── Metoprolol (CYP2D6) ─────────────────────────────────────
  {
    drug: 'metoprolol',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'DPWG 2019 (metoprolol/CYP2D6)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Consider higher metoprolol dose or switch to bisoprolol/atenolol (not CYP2D6-dependent). CYP2D6 ultrarapid metabolizer   metoprolol plasma levels 25–75% lower, inadequate heart rate and BP control.',
        doseAdjustment: 'increase',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      poor: {
        recommendation: 'Reduce metoprolol dose by 50–75% or switch to bisoprolol or atenolol. CYP2D6 poor metabolizer   5× higher metoprolol exposure, risk of bradycardia, hypotension, and fatigue.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Reduce metoprolol starting dose by 25–50%. Monitor HR and BP. CYP2D6 intermediate metabolizer   moderately elevated levels.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard metoprolol dosing. Titrate to target HR/BP.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Propafenone (CYP2D6) ────────────────────────────────────
  {
    drug: 'propafenone',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'DPWG 2019 (propafenone/CYP2D6)',
    recommendations: {
      poor: {
        recommendation: 'Reduce propafenone dose by 50% or avoid. CYP2D6 poor metabolizer   2–3× higher propafenone exposure. Risk of serious ventricular arrhythmias (proarrhythmic effect), CNS toxicity (dizziness, blurred vision). Use flecainide with caution or amiodarone instead.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Reduce propafenone starting dose by 25% and use ECG monitoring. CYP2D6 intermediate metabolizer   elevated levels.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard propafenone dosing with ECG monitoring.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Carvedilol (CYP2D6) ─────────────────────────────────────
  {
    drug: 'carvedilol',
    gene: 'CYP2D6',
    evidenceLevel: 'B',
    guidelineRef: 'DPWG 2019 (carvedilol/CYP2D6)',
    recommendations: {
      poor: {
        recommendation: 'Reduce carvedilol dose by 50%. CYP2D6 poor metabolizer   2–3× higher plasma levels. Increased risk of hypotension, bradycardia, and dizziness. Monitor closely.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard carvedilol dosing. Titrate to target heart rate.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Timolol (CYP2D6) ────────────────────────────────────────
  {
    drug: 'timolol',
    gene: 'CYP2D6',
    evidenceLevel: 'B',
    guidelineRef: 'DPWG 2019 (timolol/CYP2D6)',
    recommendations: {
      poor: {
        recommendation: 'Use lowest timolol dose (topical or systemic). CYP2D6 poor metabolizer   higher systemic exposure from eye drops, risk of bradycardia. Consider betaxolol eye drops (not CYP2D6 metabolized).',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard timolol dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ══════════════════════════════════════════════════════════════
  // ONCOLOGY   CYP2D6
  // ══════════════════════════════════════════════════════════════

  // ── Tamoxifen (CYP2D6) ──────────────────────────────────────
  {
    drug: 'tamoxifen',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2018 (tamoxifen/CYP2D6)',
    recommendations: {
      poor: {
        recommendation: 'Avoid tamoxifen in poor CYP2D6 metabolizers if feasible. CYP2D6 poor   markedly reduced conversion to endoxifen (active metabolite), 4–5× lower endoxifen levels, significantly impaired efficacy for breast cancer prevention/treatment. Consider an aromatase inhibitor (anastrozole, letrozole) in postmenopausal women.',
        doseAdjustment: 'avoid',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Consider increasing tamoxifen dose to 40 mg/day (from 20 mg/day) or switch to aromatase inhibitor. CYP2D6 intermediate   endoxifen levels ~50% of normal metabolizers.',
        doseAdjustment: 'increase',
        classification: 'caution',
        alertLevel: 'warning',
      },
      ultrarapid: {
        recommendation: 'Standard tamoxifen dosing or consider increased dose with TDM. CYP2D6 ultrarapid   endoxifen levels similar to or slightly above normal. Some benefit from higher dose but evidence limited.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
      normal: {
        recommendation: 'Standard tamoxifen 20 mg/day dosing. Avoid concomitant CYP2D6 inhibitors (paroxetine, fluoxetine) which reduce endoxifen levels.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ══════════════════════════════════════════════════════════════
  // ANTIFUNGALS   CYP2C19
  // ══════════════════════════════════════════════════════════════

  // ── Voriconazole (CYP2C19) ───────────────────────────────────
  {
    drug: 'voriconazole',
    gene: 'CYP2C19',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2016 (voriconazole/CYP2C19)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Avoid voriconazole. CYP2C19 ultrarapid metabolizer   plasma levels 50–70% lower than normal, high risk of treatment failure for invasive fungal infection. Use alternative: isavuconazole or liposomal amphotericin B. If no alternative, use IV route and monitor levels.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      poor: {
        recommendation: 'Reduce voriconazole dose by 50% and monitor plasma levels (target 1–5.5 mg/L). CYP2C19 poor metabolizer   4× higher voriconazole exposure. Risk of hepatotoxicity, visual disturbances, and neurotoxicity at standard doses.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Reduce voriconazole dose by 25% or monitor plasma levels. CYP2C19 intermediate   moderately elevated exposure.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard voriconazole loading and maintenance doses. TDM recommended for all patients.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ══════════════════════════════════════════════════════════════
  // PROTON PUMP INHIBITORS   CYP2C19
  // ══════════════════════════════════════════════════════════════

  // ── Omeprazole (CYP2C19) ─────────────────────────────────────
  {
    drug: 'omeprazole',
    gene: 'CYP2C19',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021 (PPIs/CYP2C19)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Double the omeprazole dose (40 mg → 80 mg) or switch to rabeprazole/esomeprazole (less CYP2C19-dependent). CYP2C19 ultrarapid metabolizer   markedly reduced acid suppression, high H. pylori eradication failure rate.',
        doseAdjustment: 'increase',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      rapid: {
        recommendation: 'Increase omeprazole dose by 50% (20 mg → 30 mg). CYP2C19 rapid metabolizer   reduced acid suppression at standard doses.',
        doseAdjustment: 'increase',
        classification: 'caution',
        alertLevel: 'warning',
      },
      poor: {
        recommendation: 'Standard or reduced omeprazole dose (10–20 mg). CYP2C19 poor metabolizer   3–5× higher exposure, superior acid suppression. Reduce dose for maintenance therapy to avoid side effects.',
        doseAdjustment: 'decrease',
        classification: 'normal',
        alertLevel: 'info',
      },
      normal: {
        recommendation: 'Standard omeprazole dosing (20–40 mg). CYP2C19 normal metabolizer.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Pantoprazole (CYP2C19) ────────────────────────────────────
  {
    drug: 'pantoprazole',
    gene: 'CYP2C19',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021 (PPIs/CYP2C19)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Double pantoprazole dose (40 mg → 80 mg twice daily) or switch to rabeprazole. CYP2C19 ultrarapid   inadequate acid suppression, high H. pylori failure rate.',
        doseAdjustment: 'increase',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      poor: {
        recommendation: 'Reduce pantoprazole to 20 mg for maintenance therapy. CYP2C19 poor metabolizer   markedly higher exposure. Standard dose adequate for acute healing; reduce for long-term use.',
        doseAdjustment: 'decrease',
        classification: 'normal',
        alertLevel: 'info',
      },
      normal: {
        recommendation: 'Standard pantoprazole dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Lansoprazole (CYP2C19) ────────────────────────────────────
  {
    drug: 'lansoprazole',
    gene: 'CYP2C19',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021 (PPIs/CYP2C19)',
    recommendations: {
      ultrarapid: {
        recommendation: 'Double lansoprazole dose (30 mg → 60 mg) or switch to rabeprazole. CYP2C19 ultrarapid   reduced acid suppression, H. pylori treatment failure risk.',
        doseAdjustment: 'increase',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      poor: {
        recommendation: 'Reduce lansoprazole for maintenance (15 mg). CYP2C19 poor metabolizer   higher than expected exposure. Standard dose for acute conditions, reduce for maintenance.',
        doseAdjustment: 'decrease',
        classification: 'normal',
        alertLevel: 'info',
      },
      normal: {
        recommendation: 'Standard lansoprazole dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ══════════════════════════════════════════════════════════════
  // STATINS   SLCO1B1
  // ══════════════════════════════════════════════════════════════

  // ── Rosuvastatin (SLCO1B1) ───────────────────────────────────
  {
    drug: 'rosuvastatin',
    gene: 'SLCO1B1',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (statins/SLCO1B1)',
    recommendations: {
      poor: {
        recommendation: 'Maximum rosuvastatin dose 20 mg/day (reduce from 40 mg). SLCO1B1 decreased function   1.6× higher rosuvastatin exposure, increased myopathy risk. Consider pravastatin or fluvastatin instead.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Maximum rosuvastatin dose 20 mg/day. SLCO1B1 intermediate   modestly increased exposure. Monitor for muscle symptoms (CK if needed).',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard rosuvastatin dosing up to 40 mg/day.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Atorvastatin (SLCO1B1) ───────────────────────────────────
  {
    drug: 'atorvastatin',
    gene: 'SLCO1B1',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (statins/SLCO1B1)',
    recommendations: {
      poor: {
        recommendation: 'Maximum atorvastatin dose 20 mg/day or switch to pravastatin/fluvastatin. SLCO1B1 decreased function   higher atorvastatin exposure, increased myopathy risk.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Limit atorvastatin to 40 mg/day. SLCO1B1 intermediate   modestly elevated exposure. Monitor for muscle pain.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard atorvastatin dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Pravastatin (SLCO1B1) ────────────────────────────────────
  {
    drug: 'pravastatin',
    gene: 'SLCO1B1',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2022 (statins/SLCO1B1)',
    recommendations: {
      poor: {
        recommendation: 'Limit pravastatin to 40 mg/day. SLCO1B1 decreased function   higher exposure. Pravastatin is a preferred statin for SLCO1B1 poor metabolizers (lower myopathy risk than simvastatin).',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard pravastatin dosing. Pravastatin has lower SLCO1B1-dependence than simvastatin, making it a good alternative.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Fluvastatin (SLCO1B1) ────────────────────────────────────
  {
    drug: 'fluvastatin',
    gene: 'SLCO1B1',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2022 (statins/SLCO1B1)',
    recommendations: {
      poor: {
        recommendation: 'Standard fluvastatin dosing acceptable. SLCO1B1 poor metabolizers have modest increase in fluvastatin exposure; fluvastatin is preferred over simvastatin/atorvastatin for high-risk SLCO1B1 patients.',
        doseAdjustment: 'monitor',
        classification: 'normal',
        alertLevel: 'info',
      },
      normal: {
        recommendation: 'Standard fluvastatin dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ══════════════════════════════════════════════════════════════
  // ANTIPSYCHOTICS (QTc risk)   CYP2D6
  // ══════════════════════════════════════════════════════════════

  // ── Pimozide (CYP2D6) ────────────────────────────────────────
  {
    drug: 'pimozide',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'FDA label (pimozide) + CPIC 2021 (antipsychotics/CYP2D6)',
    recommendations: {
      poor: {
        recommendation: 'CONTRAINDICATED in CYP2D6 poor metabolizers at doses >4 mg/day. FDA label: poor metabolizers have 2–3× higher pimozide levels, serious QTc prolongation, and risk of sudden cardiac death (Torsades de Pointes). Use alternative antipsychotic.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      intermediate: {
        recommendation: 'Maximum pimozide dose 4 mg/day. CYP2D6 intermediate   elevated levels, QTc risk. Mandatory baseline and follow-up ECG.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      ultrarapid: {
        recommendation: 'May require higher pimozide dose with TDM. CYP2D6 ultrarapid   sub-therapeutic levels. ECG required.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard pimozide dosing (max 10 mg/day) with baseline ECG. FDA requires CYP2D6 genotyping before doses >4 mg/day.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Thioridazine (CYP2D6) ────────────────────────────────────
  {
    drug: 'thioridazine',
    gene: 'CYP2D6',
    evidenceLevel: 'A',
    guidelineRef: 'FDA label (thioridazine) + DPWG 2019',
    recommendations: {
      poor: {
        recommendation: 'CONTRAINDICATED. FDA label: thioridazine is contraindicated in CYP2D6 poor metabolizers. 2–3× higher thioridazine levels cause potentially fatal QTc prolongation and Torsades de Pointes. Use alternative antipsychotic.',
        doseAdjustment: 'avoid',
        classification: 'contraindicated',
        alertLevel: 'danger',
      },
      intermediate: {
        recommendation: 'Avoid thioridazine if possible. Use lower doses with mandatory ECG monitoring. CYP2D6 intermediate   elevated exposure, QTc risk.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard thioridazine dosing with baseline ECG. Note: thioridazine is last-resort antipsychotic due to retinal toxicity and cardiac risk in all patients.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Perphenazine (CYP2D6) ────────────────────────────────────
  {
    drug: 'perphenazine',
    gene: 'CYP2D6',
    evidenceLevel: 'B',
    guidelineRef: 'DPWG 2019 (perphenazine/CYP2D6)',
    recommendations: {
      poor: {
        recommendation: 'Reduce perphenazine dose by 50%. CYP2D6 poor metabolizer   2–3× higher perphenazine exposure, increased EPS (extrapyramidal symptoms), tardive dyskinesia risk, and sedation.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      ultrarapid: {
        recommendation: 'Consider higher perphenazine dose with TDM or use alternative. CYP2D6 ultrarapid   sub-therapeutic levels, risk of treatment failure.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard perphenazine dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ── Zuclopenthixol (CYP2D6) ──────────────────────────────────
  {
    drug: 'zuclopenthixol',
    gene: 'CYP2D6',
    evidenceLevel: 'B',
    guidelineRef: 'DPWG 2019 (zuclopenthixol/CYP2D6)',
    recommendations: {
      poor: {
        recommendation: 'Reduce zuclopenthixol dose by 50%. CYP2D6 poor metabolizer   higher exposure, sedation, and EPS risk.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard zuclopenthixol dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ══════════════════════════════════════════════════════════════
  // PAIN   CYP2D6 (opioid receptor modulation)
  // ══════════════════════════════════════════════════════════════

  // ── Dextromethorphan (CYP2D6) ────────────────────────────────
  {
    drug: 'dextromethorphan',
    gene: 'CYP2D6',
    evidenceLevel: 'B',
    guidelineRef: 'DPWG 2019 (dextromethorphan/CYP2D6)',
    recommendations: {
      poor: {
        recommendation: 'Use with caution. CYP2D6 poor metabolizer   higher dextromethorphan exposure. Increased risk of CNS effects (hallucinations, dizziness) at standard doses. Use lowest effective dose.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      ultrarapid: {
        recommendation: 'Reduced dextromethorphan antitussive effect. CYP2D6 ultrarapid   rapid clearance. Consider alternative cough suppressant.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard dextromethorphan dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ══════════════════════════════════════════════════════════════
  // NEUROLOGY   CYP2D6
  // ══════════════════════════════════════════════════════════════

  // ── Donepezil (CYP2D6) ───────────────────────────────────────
  {
    drug: 'donepezil',
    gene: 'CYP2D6',
    evidenceLevel: 'B',
    guidelineRef: 'DPWG 2019 (donepezil/CYP2D6)',
    recommendations: {
      poor: {
        recommendation: 'Reduce donepezil dose by 25–50% or use lowest effective dose. CYP2D6 poor metabolizer   higher donepezil exposure, increased cholinergic side effects (nausea, bradycardia, diarrhoea).',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard donepezil dosing. Titrate from 5 mg to 10 mg as tolerated.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ══════════════════════════════════════════════════════════════
  // CYP4F2   WARFARIN (vitamin K metabolism)
  // CPIC Level A: third gene in the warfarin algorithm (alongside CYP2C9 + VKORC1)
  // CYP4F2 *3 carriers oxidise vitamin K1 less efficiently → more vitamin K available
  // → need HIGHER warfarin doses to achieve target INR (counter-intuitive)
  // Source: CPIC 2017 warfarin update; Scott SA et al. Clin Pharmacol Ther 2016.
  // ══════════════════════════════════════════════════════════════
  {
    drug: 'warfarin',
    gene: 'CYP4F2',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2017 (warfarin/CYP2C9+VKORC1+CYP4F2)',
    recommendations: {
      poor: {
        // CYP4F2 *3/*3   both alleles reduced function
        recommendation: 'CYP4F2 *3/*3   increase warfarin starting dose by 10–20% above the CYP2C9/VKORC1 predicted dose. Both copies of CYP4F2 are reduced-function (*3), leading to lower vitamin K1 oxidation, more vitamin K available, and therefore higher warfarin requirements. Use the full 3-gene IWPC algorithm. Close INR monitoring essential.',
        doseAdjustment: 'increase',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        // CYP4F2 *1/*3   one reduced function allele (~30% of Europeans)
        recommendation: 'CYP4F2 *1/*3   increase warfarin starting dose by approximately 5–10% above the CYP2C9/VKORC1 predicted dose. Heterozygous *3 carriers have modestly higher warfarin requirements. This adjustment is built into the updated IWPC 3-gene algorithm.',
        doseAdjustment: 'increase',
        classification: 'caution',
        alertLevel: 'info',
      },
      normal: {
        recommendation: 'CYP4F2 *1/*1   no dose adjustment needed beyond CYP2C9 and VKORC1 guidance. Standard IWPC-predicted dose.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ══════════════════════════════════════════════════════════════
  // ABCG2   STATINS (efflux transporter)
  // CPIC Level A: included in statin guidelines alongside SLCO1B1.
  // Q141K (rs2231142): reduces ABCG2 transport function → higher statin plasma levels.
  // Most pronounced effect on rosuvastatin (2–3×), moderate on atorvastatin.
  // Q141K is common in Asian populations (~35%) and European (~10%).
  // Also affects uric acid excretion → allopurinol dosing relevance.
  // Source: CPIC 2022 (statins); CPIC 2015 (allopurinol).
  // ══════════════════════════════════════════════════════════════
  {
    drug: 'rosuvastatin',
    gene: 'ABCG2',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (statins/SLCO1B1+ABCG2)',
    recommendations: {
      poor: {
        recommendation: 'Maximum rosuvastatin 10 mg/day. ABCG2 poor function (Q141K homozygous)   2–3× higher rosuvastatin exposure. Significantly increased myopathy risk. Consider pravastatin or fluvastatin as alternatives.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'Maximum rosuvastatin 20 mg/day. ABCG2 decreased function (Q141K heterozygous)   modestly higher exposure. Monitor for muscle symptoms.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard rosuvastatin dosing. ABCG2 normal function.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'atorvastatin',
    gene: 'ABCG2',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2022 (statins/ABCG2)',
    recommendations: {
      poor: {
        recommendation: 'Limit atorvastatin to 20 mg/day or switch to pravastatin. ABCG2 poor function   modestly higher atorvastatin exposure. Assess alongside SLCO1B1 genotype for cumulative risk.',
        doseAdjustment: 'decrease',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'Standard atorvastatin dosing.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'allopurinol',
    gene: 'ABCG2',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2015 (allopurinol) + Dalbeth 2017',
    recommendations: {
      poor: {
        recommendation: 'ABCG2 Q141K homozygous   reduced renal uric acid excretion (by ~50%). Patients may require higher allopurinol doses or additional uricosuric therapy to reach urate target (<0.36 mmol/L). Titrate to serum urate goal. Note: HLA-B*58:01 screening also mandatory in Asian patients before allopurinol.',
        doseAdjustment: 'increase',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'ABCG2 Q141K heterozygous   modestly reduced uric acid excretion. May require slightly higher allopurinol dose to reach urate target. Titrate based on serum urate levels.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'info',
      },
      normal: {
        recommendation: 'Standard allopurinol dosing. Titrate to serum urate <0.36 mmol/L.',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },

  // ══════════════════════════════════════════════════════════════
  // MTHFR   METHOTREXATE + FOLATE
  // CPIC Level B: MTHFR genotype influences methotrexate toxicity and
  // response in cancer, rheumatoid arthritis, and psoriasis.
  // Also guides folate supplementation (preconception, pregnancy).
  // C677T (rs1801133): TT genotype = most clinically significant.
  // A1298C (rs1801131): CC genotype = moderate effect.
  // Compound heterozygote (677CT + 1298AC) = intermediate-severe.
  // Source: CPIC 2021 (methotrexate/MTHFR); Relling MV et al.
  // ══════════════════════════════════════════════════════════════
  {
    drug: 'methotrexate',
    gene: 'MTHFR',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2021 (methotrexate/MTHFR)',
    recommendations: {
      poor: {
        recommendation: 'MTHFR severely reduced activity (C677T TT or compound heterozygote C677T/A1298C). Higher methotrexate toxicity risk: mucositis, hepatotoxicity, myelosuppression, neurotoxicity. ALWAYS co-prescribe folinic acid (leucovorin) rescue and high-dose folic acid supplementation. Consider dose reduction (10–25%) for initial course. Monitor CBC, LFTs, and renal function more frequently. For RA/psoriasis: 5 mg folic acid daily mandatory.',
        doseAdjustment: 'decrease',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'MTHFR moderately reduced activity (C677T CT, A1298C CC, or A1298C AC). Modestly increased methotrexate toxicity risk. Ensure adequate folate supplementation (5 mg folic acid/day for RA/psoriasis). Standard oncology leucovorin rescue protocols. Monitor for toxicity. No mandatory dose change but heightened vigilance required.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'warning',
      },
      normal: {
        recommendation: 'MTHFR normal function (CC at both loci). Standard methotrexate dosing. Folic acid supplementation still recommended for RA/psoriasis (5 mg/week or 1 mg/day).',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
  {
    drug: 'folic_acid',
    gene: 'MTHFR',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2021 (folate/MTHFR); NICE folate guidelines',
    recommendations: {
      poor: {
        recommendation: 'MTHFR severely reduced function   standard folic acid (vitamin B9) is less efficiently converted to active 5-MTHF. Use methylfolate (5-MTHF, e.g. Metafolin) instead of regular folic acid for supplementation, especially preconception and pregnancy. Higher supplementation doses may be needed. Consider 5 mg/day methylfolate preconception vs standard 400 mcg folic acid.',
        doseAdjustment: 'alternative',
        classification: 'actionable',
        alertLevel: 'warning',
      },
      intermediate: {
        recommendation: 'MTHFR moderately reduced   consider methylfolate over folic acid for optimal folate status. Particularly relevant preconception and in pregnancy (NTD prevention). Standard 400 mcg folic acid may be adequate but 5-MTHF is preferable.',
        doseAdjustment: 'monitor',
        classification: 'caution',
        alertLevel: 'info',
      },
      normal: {
        recommendation: 'Standard folic acid dosing (400 mcg/day for general supplementation, 5 mg/day preconception and pregnancy if high-risk).',
        doseAdjustment: 'none',
        classification: 'normal',
        alertLevel: 'info',
      },
    },
  },
];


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
// EXTENDED GENE COVERAGE   11 Additional Genes
// HLA-B, HLA-A, G6PD, NUDT15, CYP2B6, NAT2, CYP2A6, F5, F2,
// IFNL3 (IL28B), MT-RNR1 (mitochondrial)
// ═══════════════════════════════════════════════════════════════

// ─────────────────────────────────────────────────────────────
// Extended activity score tables
// ─────────────────────────────────────────────────────────────

const EXTENDED_ACTIVITY_SCORES: Record<string, Record<string, number>> = {

  // HLA-B   HLA allele presence/absence model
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

  // G6PD   Glucose-6-phosphate dehydrogenase
  // Activity expressed as % of normal (0-100)
  // Deficient (<10%): hemolytic crisis risk with many drugs
  G6PD: {
    'deficient':          0,    // <10% activity   high risk
    'intermediate':       0.5,  // 10-60% activity
    'normal':             1.0,  // >60% activity
    'A_variant':          0,    // G6PD A- (African variant, most common)
    'Mediterranean':      0,    // G6PD Mediterranean (severe)
    'Canton':             0,    // G6PD Canton (Asian)
  },

  // NUDT15   Thiopurine metabolism (especially in Asian patients)
  // Distinct from TPMT   detects toxicity missed by TPMT testing
  NUDT15: {
    '*1': 1.0,                  // Normal function
    '*2': 0.0, '*3': 0.0,      // No function (most common in Asian populations)
    '*4': 0.0, '*5': 0.0,      // No function
    '*6': 0.5,                  // Decreased function
  },

  // CYP2B6   Efavirenz, bupropion, methadone, cyclophosphamide
  // Critical for HIV treatment in Africa (efavirenz is first-line ARV)
  CYP2B6: {
    '*1': 1.0,                  // Normal
    '*6': 0.5,                  // Decreased (most common variant worldwide   30-40% African populations)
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

  // NAT2   N-acetyltransferase 2   isoniazid, hydralazine, procainamide
  // Slow acetylators: higher isoniazid toxicity (peripheral neuropathy, hepatotoxicity)
  // Fast acetylators: may need higher doses
  // Critical for TB treatment   50% of patients in some African populations are slow
  NAT2: {
    'slow':         0,    // 2 slow alleles   high drug exposure
    'intermediate': 0.5,  // 1 slow + 1 fast allele
    'fast':         1.0,  // 2 fast alleles   normal/rapid clearance
    // Key haplotype alleles
    '*5': 0,   // Slow (most common slow allele in Europeans)
    '*6': 0,   // Slow (most common in Asian/African)
    '*7': 0,   // Slow
    '*14': 0,  // Slow (common in African populations)
    '*4': 1.0, // Fast (reference   wild type)
  },

  // CYP2A6   Nicotine metabolism, coumarin, some anticancer drugs
  // Also metabolizes tegafur (prodrug of 5-FU)
  CYP2A6: {
    '*1': 1.0,                // Normal
    '*2': 0.0, '*20': 0.0,   // No function
    '*4': 0.0,                // Gene deletion   no function
    '*7': 0.5, '*10': 0.5,   // Decreased
    '*9': 0.5,                // Decreased
    '*12': 0.5,               // Decreased
    '*17': 0.5,               // Decreased (common in African)
    '*28': 0.5,               // Decreased
  },

  // F5 (Factor V Leiden)   Thrombophilia
  // Not activity score   presence of R506Q mutation = increased clotting
  F5: {
    'R506Q_homozygous':  0,    // 80x increased thrombosis risk
    'R506Q_heterozygous': 0.5, // 5x increased thrombosis risk
    'wild_type':          1.0, // Normal
  },

  // F2 (Prothrombin G20210A)   Thrombophilia
  F2: {
    'G20210A_homozygous':  0,    // Very high thrombosis risk
    'G20210A_heterozygous': 0.5, // 3x increased risk
    'wild_type':            1.0,
  },

  // IFNL3 / IL28B   Interferon lambda 3   Hepatitis C treatment response
  // Predicts response to pegylated interferon + ribavirin
  IFNL3: {
    'CC': 1.0,   // Favorable   high SVR rate (~80%)
    'CT': 0.5,   // Intermediate response
    'TT': 0.0,   // Unfavorable   low SVR rate (~30%)
  },

  // MT-RNR1   Mitochondrial gene   aminoglycoside-induced hearing loss
  // m.1555A>G mutation: aminoglycosides cause permanent deafness
  'MT-RNR1': {
    'm.1555A>G_present': 0,   // Fatal ototoxicity risk with aminoglycosides
    'wild_type':          1.0,
  },

  // ── SLC6A4   Serotonin Transporter (5-HTTLPR proxy) ─────────
  // Score maps expression level: 1.0 = high (L/L), 0.5 = intermediate (L/S), 0 = low (S/S)
  'SLC6A4': {
    'high_expression':          1.0,   // L/L (La/La)   highest transcription, best SSRI response
    'intermediate_expression':  0.5,   // L/S   moderate transcription
    'low_expression':           0.0,   // S/S or S+Lg   lowest transcription, reduced SSRI response
  },

  // ── HTR2A   Serotonin Receptor 2A ───────────────────────────
  // Score maps receptor expression / response prediction
  'HTR2A': {
    'favorable_response':  1.0,   // rs7997012 A   modest better SSRI response
    'reduced_response':    0.0,   // rs6311 G / rs6313 C   reduced expression, poorer response
  },

  // ── OPRM1   Mu-Opioid Receptor A118G ─────────────────────────
  // Score maps receptor sensitivity
  'OPRM1': {
    'normal_sensitivity':           1.0,   // A/A wild-type   normal opioid sensitivity
    'reduced_sensitivity':          0.5,   // A/G heterozygous   moderately reduced receptor expression
    'markedly_reduced_sensitivity': 0.0,   // G/G homozygous   markedly reduced receptor expression
  },

  // ── ADRB1   Beta-1 Adrenergic Receptor ───────────────────────
  // 2024 CPIC guideline: beta-blocker response
  // Arg389 (C allele at rs1801253) = higher receptor-Gs coupling = better HR/BP response
  // Gly389 (G allele) = reduced coupling, attenuated beta-blocker effect
  'ADRB1': {
    'Arg389_hom':  1.0,   // Arg389/Arg389   high receptor activity (best beta-blocker HR response)
    'Arg389_het':  0.7,   // Arg389/Gly389   intermediate
    'Gly389_hom':  0.4,   // Gly389/Gly389   reduced receptor coupling
    'Ser49':       0.9,   // Ser49 variant   minor modifier
    'Gly49':       0.8,   // Gly49 variant   minor modifier
  },

  // ── ADRB2   Beta-2 Adrenergic Receptor ───────────────────────
  // Affects bronchodilator (beta-2 agonist) response and some beta-blocker interactions
  // Gly16 (rs1042713 G) = receptor downregulation under sustained agonism
  // Glu27 (rs1042714 C) = protective against downregulation
  'ADRB2': {
    'favorable':      1.0,   // Arg16/Arg16 (no Gly16)   no downregulation
    'intermediate':   0.6,   // Arg16/Gly16 or various combinations
    'unfavorable':    0.3,   // Gly16/Gly16   maximal downregulation under sustained agonism
    'Gly16':          0.5,   // Gly16 allele (single)
    'Glu27':          0.9,   // Glu27   protective
  },

  // ── CFTR   Cystic fibrosis transmembrane conductance regulator ──
  'CFTR': {
    'F508del_hom':    0.0,
    'F508del_het':    0.5,
    'G551D':          1.0,
    'R117H':          0.8,
    'other_mutation': 0.3,
    'normal':         2.0,
  },

  // ── RYR1   Ryanodine receptor 1 (malignant hyperthermia) ──
  'RYR1': {
    'MH_risk': 0,
    'normal':  1,
  },

  // ── CACNA1S   Voltage-gated Ca2+ channel (malignant hyperthermia) ──
  'CACNA1S': {
    'MH_risk': 0,
    'normal':  1,
  },

  // ── GRK4   G Protein-Coupled Receptor Kinase 4 ──────────────
  // Gain-of-function variants → constitutive receptor internalization
  // → impaired renal sodium excretion → salt-sensitive hypertension
  // → beta-blockers less effective than diuretics for BP control
  'GRK4': {
    'normal':         1.0,   // No A142V or A486V
    'A142V_het':      0.6,   // Heterozygous A142V   partial gain-of-function
    'A142V_hom':      0.3,   // Homozygous A142V   high gain-of-function
    'A486V_het':      0.7,   // Heterozygous A486V alone
    'compound':       0.3,   // A142V + A486V compound   strongest effect
  },

  // ── GRK5   G Protein-Coupled Receptor Kinase 5 ──────────────
  // Q41L variant → enhanced GRK5 cardiac kinase activity
  // → more efficient beta-1 receptor desensitisation after agonist
  // → cardiac-protective effect similar to beta-blocker (esp. heart failure)
  'GRK5': {
    'normal':  0.0,   // No Q41L   standard receptor desensitisation
    'Q41L':    1.0,   // Q41L present   enhanced GRK5, beta-blocker-like cardiac effect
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

    case 'SLC6A4':
      if (score === 0)   return 'low_expression';
      if (score === 0.5) return 'intermediate_expression';
      return 'high_expression';

    case 'HTR2A':
      return score === 0 ? 'reduced_response' : 'favorable_response';

    case 'OPRM1':
      if (score === 0)   return 'markedly_reduced_sensitivity';
      if (score === 0.5) return 'reduced_sensitivity';
      return 'normal_sensitivity';

    case 'ADRB1':
      // Higher score = stronger receptor coupling = better beta-blocker response
      if (score >= 0.9) return 'high_response';        // Arg389/Arg389
      if (score >= 0.6) return 'intermediate_response'; // Arg389/Gly389
      return 'low_response';                            // Gly389/Gly389

    case 'ADRB2':
      if (score >= 0.85) return 'favorable';
      if (score >= 0.5)  return 'intermediate';
      return 'unfavorable';

    case 'GRK4':
      if (score >= 0.9) return 'normal';
      if (score >= 0.5) return 'gain_of_function_partial';
      return 'gain_of_function_high';

    case 'GRK5':
      // Score 1.0 = Q41L present (enhanced cardiac GRK5 activity)
      return score >= 1.0 ? 'enhanced_activity' : 'normal_activity';

    case 'CFTR':
      if (score >= 2.0) return 'normal';
      if (score >= 0.8) return 'gating_mutation';   // G551D, R117H   ivacaftor responsive
      if (score >= 0.3) return 'compound_mutation';  // F508del het or other
      return 'F508del_hom';                          // F508del/F508del

    case 'RYR1':
      return score === 0 ? 'mh_susceptible' : 'normal';

    case 'CACNA1S':
      return score === 0 ? 'mh_susceptible' : 'normal';

    default:
      return 'unknown';
  }
}

// ─────────────────────────────────────────────────────────────
// Extended drug rules   11 new genes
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
  // HLA-B *57:01   ABACAVIR (HIV)
  // Most critical PGx test globally   FDA requires testing before prescribing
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
  // HLA-B *58:01   ALLOPURINOL (gout)
  // ═══════════════════════════════════════════════════
  {
    drug: 'allopurinol',
    gene: 'HLA-B',
    phenotypes: ['risk_allele_present'],
    recommendation: 'CONTRAINDICATED: HLA-B*58:01 positive. Risk of severe cutaneous adverse reactions (SCAR) including Stevens-Johnson Syndrome (SJS) and Toxic Epidermal Necrolysis (TEN)   mortality up to 30%. Use febuxostat or probenecid instead.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2015 (allopurinol)',
    criticalNote: 'HLA-B*58:01 carrier risk of SCAR: 1.5-3.8%. Highest prevalence in Han Chinese, Thai, Korean populations.',
  },

  // ═══════════════════════════════════════════════════
  // HLA-B *15:02   CARBAMAZEPINE (epilepsy, neuropathic pain)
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
  // HLA-A *31:01   CARBAMAZEPINE (European/Japanese)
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
  // G6PD   Multiple drugs cause hemolytic anemia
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
    criticalNote: 'Dapsone used for leprosy, PCP prophylaxis, malaria   common in Africa.',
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
  // NUDT15   Thiopurines (critical in Asian patients)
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
  // CYP2B6   EFAVIRENZ (HIV treatment   critical in Africa)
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
    criticalNote: 'CYP2B6*6 (rs3745274) is 2-4x more common in African populations. Up to 20% of Africans are CYP2B6 poor metabolizers   the highest efavirenz toxicity burden in the world.',
  },
  {
    drug: 'efavirenz',
    gene: 'CYP2B6',
    phenotypes: ['intermediate'],
    recommendation: 'Monitor for CNS toxicity. CYP2B6 intermediate metabolizer   efavirenz levels modestly elevated. Standard 600 mg dose appropriate but monitor for insomnia, dizziness, and mood changes.',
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
    recommendation: 'Reduce bupropion dose. CYP2B6 poor metabolizer   higher bupropion exposure increases seizure risk. Use lowest effective dose and monitor.',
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
    recommendation: 'Monitor methadone levels closely. CYP2B6 poor metabolizer   higher methadone exposure, risk of QT prolongation. Consider dose reduction.',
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
    recommendation: 'CAUTION: CYP2B6 poor metabolizer   reduced cyclophosphamide activation. May need higher doses for adequate efficacy. Monitor treatment response.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'PharmGKB (cyclophosphamide/CYP2B6)',
    criticalNote: 'Cyclophosphamide is a prodrug activated by CYP2B6. Poor metabolizers may have inadequate therapeutic effect.',
  },

  // ═══════════════════════════════════════════════════
  // NAT2   ISONIAZID (TB treatment   critical in Africa)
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
  // F5 (Factor V Leiden)   ORAL CONTRACEPTIVES, HRT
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
  // F2 (Prothrombin)   Thrombophilia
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
  // IFNL3   PEGYLATED INTERFERON + RIBAVIRIN (Hep C)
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
  // MT-RNR1   AMINOGLYCOSIDES (gentamicin, tobramycin, amikacin)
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
    criticalNote: 'Single aminoglycoside dose can cause irreversible deafness in m.1555A>G carriers. This mutation is maternally inherited   all maternal relatives are also at risk.',
  },
  {
    drug: 'tobramycin',
    gene: 'MT-RNR1',
    phenotypes: ['at_risk'],
    recommendation: 'CONTRAINDICATED: MT-RNR1 m.1555A>G mutation. Avoid tobramycin   permanent deafness risk. Use alternative antibiotics.',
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
    recommendation: 'CONTRAINDICATED: MT-RNR1 m.1555A>G mutation. Avoid amikacin (also used for drug-resistant TB)   permanent deafness risk. Report to patient and family members (maternally inherited).',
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
    recommendation: 'CONTRAINDICATED: MT-RNR1 m.1555A>G mutation. Avoid streptomycin   permanent deafness risk. This includes streptomycin-containing TB regimens.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (aminoglycosides/MT-RNR1)',
    criticalNote: '',
  },

  // ═══════════════════════════════════════════════════
  // CYP2A6   NICOTINE / SMOKING CESSATION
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

  // ══════════════════════════════════════════════════════════════
  // SLC6A4   Serotonin Transporter (5-HTTLPR)
  // Predicts SSRI response and tolerability.
  // Evidence level B–C (pharmacogenomics association, not yet CPIC A).
  // Source: CPIC 2015 (sertraline/SLC6A4), STAR*D trial, multiple meta-analyses.
  // ══════════════════════════════════════════════════════════════
  {
    drug: 'ssri_general',
    gene: 'SLC6A4',
    phenotypes: ['low_expression'],
    recommendation: 'SLC6A4 S/S genotype (low serotonin transporter expression). Meta-analyses suggest reduced SSRI response and higher rates of side effects in S/S carriers. Consider: (1) starting at lower dose and titrating slowly, (2) augmentation strategy if inadequate response after 4–6 weeks, (3) alternative: mirtazapine or bupropion (not dependent on serotonin reuptake). Note: S allele carriers also have higher risk of treatment-emergent anxiety with SSRIs.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2015 (SLC6A4/SSRIs); STAR*D; Fabbri et al. 2013 meta-analysis',
    criticalNote: 'S/S genotype in ~25-30% of Europeans. Association is well-replicated but effect size is moderate   do not withhold SSRIs solely on this basis. Use as one factor in treatment selection.',
  },
  {
    drug: 'ssri_general',
    gene: 'SLC6A4',
    phenotypes: ['intermediate_expression'],
    recommendation: 'SLC6A4 L/S genotype (intermediate serotonin transporter expression). Modest reduction in SSRI response likelihood compared to L/L. Standard SSRI dosing is appropriate; monitor response at 4-week mark and adjust if needed.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'info',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2015 (SLC6A4/SSRIs)',
    criticalNote: '',
  },
  {
    drug: 'ssri_general',
    gene: 'SLC6A4',
    phenotypes: ['high_expression'],
    recommendation: 'SLC6A4 L/L genotype (high serotonin transporter expression). Associated with best SSRI response rates in multiple studies. Standard SSRI dosing is appropriate.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2015 (SLC6A4/SSRIs)',
    criticalNote: '',
  },

  // ══════════════════════════════════════════════════════════════
  // HTR2A   Serotonin Receptor 2A
  // Influences antidepressant response and antipsychotic side effects.
  // Evidence level B–C.
  // Source: STAR*D trial, GWAS studies; DPWG (antipsychotics).
  // ══════════════════════════════════════════════════════════════
  {
    drug: 'antidepressant_general',
    gene: 'HTR2A',
    phenotypes: ['reduced_response'],
    recommendation: 'HTR2A reduced-expression genotype (rs6311 G or rs6313 C). Associated with poorer antidepressant response in STAR*D and multiple GWAS studies. Consider: (1) extended trial period (8–12 weeks before switching), (2) augmentation with lithium, aripiprazole, or quetiapine, (3) alternative: mirtazapine (NaSSA   does not rely on 5-HT2A for primary mechanism). For antipsychotics: associated with increased weight gain and metabolic side effects with olanzapine and clozapine.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'STAR*D trial (McMahon 2006); DPWG (HTR2A/antipsychotics)',
    criticalNote: 'rs6311 G allele frequency ~40-50% in Europeans. Effect is polygenic   HTR2A is one of many factors influencing antidepressant response.',
  },
  {
    drug: 'antidepressant_general',
    gene: 'HTR2A',
    phenotypes: ['favorable_response'],
    recommendation: 'HTR2A rs7997012 A allele   modest association with better SSRI response (citalopram) in the STAR*D trial. Standard antidepressant dosing appropriate.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'C',
    guidelineRef: 'McMahon et al. 2006 (STAR*D HTR2A)',
    criticalNote: 'Evidence level C   single large trial, requires replication across different SSRIs.',
  },

  // ══════════════════════════════════════════════════════════════
  // OPRM1   Mu-Opioid Receptor A118G (rs1799971)
  // Affects opioid dose requirements, side effects, and naltrexone response.
  // Source: CPIC 2012 (opioids); FDA label (naltrexone); multiple RCTs.
  // ══════════════════════════════════════════════════════════════
  {
    drug: 'morphine',
    gene: 'OPRM1',
    phenotypes: ['reduced_sensitivity', 'markedly_reduced_sensitivity'],
    recommendation: 'OPRM1 A118G variant   reduced mu-opioid receptor expression. G allele carriers typically require 15-30% higher opioid doses for equivalent analgesia. Start at standard dose but titrate more aggressively if pain control is inadequate. Monitor pain scores closely in the first 24-48 hours post-surgery or initiation.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2012 (opioids/OPRM1); Campa 2008; Walter 2013 meta-analysis',
    criticalNote: 'G allele frequency ~10-20% European, ~40% East Asian. Effect is consistent across studies but magnitude varies by opioid type (larger effect for morphine than fentanyl).',
  },
  {
    drug: 'oxycodone',
    gene: 'OPRM1',
    phenotypes: ['reduced_sensitivity', 'markedly_reduced_sensitivity'],
    recommendation: 'OPRM1 A118G variant   reduced opioid receptor expression. G allele carriers may require higher oxycodone doses. Titrate to effect. Oxycodone effect is less OPRM1-dependent than morphine but still clinically relevant.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'info',
    evidenceLevel: 'C',
    guidelineRef: 'CPIC 2012 (opioids/OPRM1)',
    criticalNote: '',
  },
  {
    drug: 'naltrexone',
    gene: 'OPRM1',
    phenotypes: ['reduced_sensitivity', 'markedly_reduced_sensitivity'],
    recommendation: 'OPRM1 A118G G allele   BETTER response to naltrexone for alcohol use disorder (AUD) and opioid use disorder (OUD). G allele carriers have significantly higher rates of alcohol abstinence and reduced craving with naltrexone compared to A/A carriers. This is a positive pharmacogenomic finding   prioritise naltrexone over other AUD treatments in G allele carriers.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'B',
    guidelineRef: 'Oslin et al. 2003 (OPRM1/naltrexone AUD); Anton et al. 2008 COMBINE study',
    criticalNote: 'This is one of the best-replicated pharmacogenomic findings for addiction medicine. OPRM1 G carriers show 2-3× better response to naltrexone   consider this genotype when selecting AUD pharmacotherapy.',
  },
  {
    drug: 'fentanyl',
    gene: 'OPRM1',
    phenotypes: ['reduced_sensitivity', 'markedly_reduced_sensitivity'],
    recommendation: 'OPRM1 A118G   modest effect on fentanyl requirements. G allele carriers may need slightly higher fentanyl doses for procedural sedation or post-operative analgesia. Effect is smaller than for morphine. Standard dosing with careful titration.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'info',
    evidenceLevel: 'C',
    guidelineRef: 'CPIC 2012 (opioids/OPRM1); Sia 2008',
    criticalNote: '',
  },

  // ═══════════════════════════════════════════════════════════════
  // ADRB1   BETA-BLOCKERS (2024 CPIC guideline)
  // CYP2D6, ADRB1, ADRB2, ADRA2C, GRK4, GRK5 guideline
  // Clin Pharmacol Ther 2024;116(4):939–947
  // ADRB1 Arg389 = high receptor coupling, better HR/BP response
  // Gly389 = reduced coupling, may need higher doses or alternative
  // ═══════════════════════════════════════════════════════════════
  {
    drug: 'metoprolol',
    gene: 'ADRB1',
    phenotypes: ['high_response'],
    recommendation: 'ADRB1 Arg389/Arg389   highest beta-1 receptor coupling. Best heart rate and blood pressure response to metoprolol. Standard starting doses likely effective; may achieve target HR at lower doses. Continue standard titration protocol.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2024 (beta-blockers/CYP2D6+ADRB1+ADRB2)',
    criticalNote: 'Arg389/Arg389 genotype found in ~55-60% of Europeans. Best response predictor for metoprolol HR effect.',
  },
  {
    drug: 'metoprolol',
    gene: 'ADRB1',
    phenotypes: ['low_response'],
    recommendation: 'ADRB1 Gly389/Gly389   reduced beta-1 receptor coupling. Attenuated heart rate and blood pressure response to metoprolol (~30-40% less HR reduction vs Arg389/Arg389). Consider: (1) higher metoprolol dose titration to target HR, (2) switching to bisoprolol or carvedilol, or (3) adding a second agent. Assess alongside CYP2D6 genotype   CYP2D6 poor metabolizer + Arg389 = adequate response despite low metabolism.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2024 (beta-blockers/ADRB1)',
    criticalNote: 'Gly389/Gly389 found in ~5-10% of Europeans, ~15-20% of Africans. Most impactful ADRB1 genotype for clinical dose decisions.',
  },
  {
    drug: 'metoprolol',
    gene: 'ADRB1',
    phenotypes: ['intermediate_response'],
    recommendation: 'ADRB1 Arg389/Gly389   intermediate beta-1 receptor coupling. Modestly reduced HR response to metoprolol vs Arg389/Arg389. Standard dosing appropriate; titrate to target HR with standard monitoring.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2024 (beta-blockers/ADRB1)',
    criticalNote: '',
  },
  {
    drug: 'bisoprolol',
    gene: 'ADRB1',
    phenotypes: ['high_response'],
    recommendation: 'ADRB1 Arg389/Arg389   excellent bisoprolol response expected. Standard dosing. Bisoprolol is not CYP2D6-dependent, making it a preferred alternative when CYP2D6 is also variant.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2024 (beta-blockers/ADRB1)',
    criticalNote: '',
  },
  {
    drug: 'bisoprolol',
    gene: 'ADRB1',
    phenotypes: ['low_response'],
    recommendation: 'ADRB1 Gly389/Gly389   reduced beta-blocker receptor response. May require higher bisoprolol doses to achieve target HR in heart failure or hypertension. Titrate carefully to clinical endpoint.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2024 (beta-blockers/ADRB1)',
    criticalNote: '',
  },
  {
    drug: 'carvedilol',
    gene: 'ADRB1',
    phenotypes: ['low_response'],
    recommendation: 'ADRB1 Gly389/Gly389   attenuated beta-1 receptor response to carvedilol. The alpha-1 blocking component of carvedilol is unaffected by ADRB1 genotype, but the HR-lowering effect may be diminished. Assess alongside CYP2D6 (carvedilol is also CYP2D6-metabolized). Consider bisoprolol if pure beta-1 blockade is needed.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2024 (beta-blockers/ADRB1)',
    criticalNote: '',
  },
  {
    drug: 'atenolol',
    gene: 'ADRB1',
    phenotypes: ['low_response'],
    recommendation: 'ADRB1 Gly389/Gly389   reduced atenolol HR and BP lowering effect. Atenolol is not CYP2D6-metabolized but its efficacy is determined by ADRB1 receptor coupling. May need higher doses to reach target HR. Consider alternative beta-blocker or class if response is inadequate.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2024 (beta-blockers/ADRB1)',
    criticalNote: 'ADRB1 genotype particularly relevant for atenolol since it is not CYP2D6-dependent   the only source of variation is ADRB1.',
  },

  // ═══════════════════════════════════════════════════════════════
  // ADRB2   BETA-2 AGONISTS / BETA-BLOCKERS
  // Gly16/Gly16   receptor downregulation with regular SABA use
  // Gln27/Glu27   protects against downregulation
  // ═══════════════════════════════════════════════════════════════
  {
    drug: 'salbutamol',
    gene: 'ADRB2',
    phenotypes: ['unfavorable'],
    recommendation: 'ADRB2 Gly16/Gly16   maximal receptor downregulation with regular short-acting beta-2 agonist (SABA) use. Regular salbutamol use leads to tachyphylaxis more rapidly. Avoid regular scheduled SABA use; use as rescue only. Ensure adequate ICS (inhaled corticosteroid) controller therapy. Consider salmeterol or formoterol (long-acting) which may be less affected by Gly16 downregulation.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2024 (beta-blockers/ADRB2); Israel 2004; Bleecker 2007',
    criticalNote: 'Gly16/Gly16 found in ~20-25% of Europeans, ~40-50% of Africans. Regular SABA use in Gly16/Gly16 may paradoxically worsen asthma control due to receptor downregulation.',
  },
  {
    drug: 'salmeterol',
    gene: 'ADRB2',
    phenotypes: ['unfavorable'],
    recommendation: 'ADRB2 Gly16/Gly16   increased receptor downregulation with salmeterol. Regular long-acting beta-agonist (LABA) use may show reduced efficacy. Ensure adequate ICS co-therapy (ICS/LABA combination mandatory per guidelines). Consider switching to indacaterol or vilanterol if inadequate asthma/COPD control.',
    doseAdjustment: 'monitor',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2024 (beta-blockers/ADRB2)',
    criticalNote: '',
  },

  // ═══════════════════════════════════════════════════════════════
  // GRK4   BETA-BLOCKERS / ANTIHYPERTENSIVES (2024 CPIC guideline)
  // Gain-of-function GRK4 variants (A142V, A486V) predict reduced response to
  // beta-blockers for hypertension   these patients respond better to diuretics.
  // ═══════════════════════════════════════════════════════════════
  {
    drug: 'metoprolol',
    gene: 'GRK4',
    phenotypes: ['gain_of_function_high', 'gain_of_function_partial'],
    recommendation: 'GRK4 gain-of-function (A142V and/or A486V)   constitutive beta-adrenergic receptor internalization in renal tubules impairs sodium excretion. This genotype predicts reduced antihypertensive response to beta-blockers. Consider thiazide diuretic (hydrochlorothiazide, chlorthalidone) as first-line or add-on therapy rather than titrating metoprolol. If beta-blocker needed for another indication (heart failure, angina), standard dosing applies but BP response may be suboptimal.',
    doseAdjustment: 'alternative',
    classification: 'actionable',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2024 (beta-blockers/GRK4+GRK5)',
    criticalNote: 'GRK4 A142V found in ~30-40% of Europeans. Patients with both A142V and A486V have the strongest effect. This is an important finding for primary hypertension management.',
  },
  {
    drug: 'atenolol',
    gene: 'GRK4',
    phenotypes: ['gain_of_function_high', 'gain_of_function_partial'],
    recommendation: 'GRK4 gain-of-function   reduced antihypertensive response to atenolol for primary hypertension. Consider adding thiazide diuretic or switching to ACE inhibitor/ARB. If beta-blocker essential (e.g. post-MI), use with appropriate dose titration.',
    doseAdjustment: 'alternative',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2024 (beta-blockers/GRK4)',
    criticalNote: '',
  },
  {
    drug: 'bisoprolol',
    gene: 'GRK4',
    phenotypes: ['gain_of_function_high'],
    recommendation: 'GRK4 high gain-of-function (A142V homozygous or A142V+A486V)   significantly reduced beta-blocker antihypertensive effect for primary hypertension. Bisoprolol is not CYP2D6-dependent, so the only source of reduced efficacy is GRK4. Add or switch to thiazide diuretic, ACE inhibitor, or ARB for blood pressure control.',
    doseAdjustment: 'alternative',
    classification: 'caution',
    alertLevel: 'warning',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2024 (beta-blockers/GRK4)',
    criticalNote: '',
  },

  // ═══════════════════════════════════════════════════════════════
  // GRK5   BETA-BLOCKERS / HEART FAILURE (2024 CPIC guideline)
  // GRK5 Q41L (Leu41) → enhanced cardiac GRK5 kinase activity
  // → beta-1 receptor desensitisation similar to pharmacological beta-blockade
  // → Q41L carriers get enhanced benefit from beta-blocker therapy in HF
  // Most prevalent in African ancestry (~40%)   largest clinical impact there.
  // ═══════════════════════════════════════════════════════════════
  {
    drug: 'carvedilol',
    gene: 'GRK5',
    phenotypes: ['enhanced_activity'],
    recommendation: 'GRK5 Q41L   enhanced cardiac GRK5 kinase activity mimics some beta-blocker effects at baseline. In heart failure, GRK5 Q41L carriers show greater reduction in mortality with beta-blocker therapy (similar effect to adding a second beta-blocker layer). Standard carvedilol dosing   the Q41L variant enhances rather than reduces efficacy. This genotype is a positive predictor of beta-blocker benefit in HF.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2024 (beta-blockers/GRK5); Liggett 2008 Lancet',
    criticalNote: 'GRK5 Q41L (rs2230345 T allele) found in ~40% of African-Americans vs ~5% Europeans. The survival benefit from beta-blocker therapy in HF is significantly higher in Q41L carriers.',
  },
  {
    drug: 'metoprolol',
    gene: 'GRK5',
    phenotypes: ['enhanced_activity'],
    recommendation: 'GRK5 Q41L   predicts enhanced beta-blocker efficacy in heart failure. Standard metoprolol succinate (MERIT-HF) dosing. GRK5 Q41L carriers derive greater benefit from beta-blockade in HF than non-carriers. Particularly significant in patients of African ancestry where Q41L frequency is high.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2024 (beta-blockers/GRK5)',
    criticalNote: '',
  },
  {
    drug: 'bisoprolol',
    gene: 'GRK5',
    phenotypes: ['enhanced_activity'],
    recommendation: 'GRK5 Q41L   enhanced cardiac GRK5 activity predicts superior beta-blocker benefit in heart failure. Standard bisoprolol dosing. Use as a positive biomarker for beta-blocker initiation in HF.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'B',
    guidelineRef: 'CPIC 2024 (beta-blockers/GRK5)',
    criticalNote: '',
  },

  // ═══════════════════════════════════════════════════════════════
  // CFTR   CYSTIC FIBROSIS MODULATORS
  // CPIC Level A: CFTR genotype determines CFTR modulator eligibility.
  // Ivacaftor: G551D, R117H, and other gating mutations (FDA-approved).
  // Lumacaftor-ivacaftor: F508del homozygous.
  // Elexacaftor-tezacaftor-ivacaftor (Trikafta): F508del het + any second mutation.
  // ═══════════════════════════════════════════════════════════════
  {
    drug: 'ivacaftor',
    gene: 'CFTR',
    phenotypes: ['gating_mutation'],
    recommendation: 'CFTR gating mutation (G551D or R117H) detected   IVACAFTOR INDICATED. FDA-approved for G551D (age 6 months+), R117H (age 18+), and 30+ other gating/conductance mutations. Ivacaftor potentiates CFTR channel opening. Check FDA label for age indication and specific mutation eligibility. Requires clinical diagnosis of cystic fibrosis.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (CFTR modulators); FDA label (Kalydeco)',
    criticalNote: 'G551D is the most common ivacaftor-responsive mutation (~4% of CF alleles). R117H is a milder form   ivacaftor approved but benefit may be less. Genetic counselling recommended.',
  },
  {
    drug: 'lumacaftor-ivacaftor',
    gene: 'CFTR',
    phenotypes: ['F508del_hom'],
    recommendation: 'CFTR F508del/F508del (homozygous) detected   LUMACAFTOR-IVACAFTOR (Orkambi) INDICATED. FDA-approved for F508del homozygous patients age 2+. Lumacaftor corrects F508del protein folding, ivacaftor potentiates channel function. Combination therapy. Also eligible for elexacaftor-tezacaftor-ivacaftor (Trikafta)   preferred for superior efficacy.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (CFTR modulators); FDA label (Orkambi)',
    criticalNote: 'F508del is the most common CF mutation (~70% of CF alleles worldwide). Lumacaftor-ivacaftor has modest effect; Trikafta is now first-line for F508del homozygous.',
  },
  {
    drug: 'elexacaftor-tezacaftor-ivacaftor',
    gene: 'CFTR',
    phenotypes: ['F508del_hom', 'compound_mutation'],
    recommendation: 'CFTR F508del detected (homozygous or compound heterozygous)   ELEXACAFTOR-TEZACAFTOR-IVACAFTOR (Trikafta) INDICATED. FDA-approved for F508del homozygous OR F508del + any second CF-causing mutation (age 6+). Most effective CFTR modulator combination   triple therapy targeting F508del processing, gating, and stability. Standard of care for eligible CF patients.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (CFTR modulators); FDA label (Trikafta)',
    criticalNote: 'Trikafta transformed CF outcomes since 2019   predicted 10-year survival gain of ~4 years. Eligibility: at least one F508del allele.',
  },
  {
    drug: 'ivacaftor',
    gene: 'CFTR',
    phenotypes: ['normal'],
    recommendation: 'No CFTR mutations detected. CFTR modulator therapy is not indicated. Ivacaftor, lumacaftor-ivacaftor, and Trikafta are only for patients with confirmed CFTR mutations.',
    doseAdjustment: 'none',
    classification: 'normal',
    alertLevel: 'info',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2022 (CFTR modulators)',
    criticalNote: '',
  },

  // ═══════════════════════════════════════════════════════════════
  // RYR1   MALIGNANT HYPERTHERMIA SUSCEPTIBILITY
  // CPIC Level A: RYR1 pathogenic variant = malignant hyperthermia susceptible (MHS).
  // CONRAINDICATED: volatile anaesthetics (halothane, sevoflurane, isoflurane,
  //   desflurane, enflurane) and succinylcholine.
  // Use TIVA (total intravenous anaesthesia with propofol, remifentanil, etc.)
  // ═══════════════════════════════════════════════════════════════
  {
    drug: 'sevoflurane',
    gene: 'RYR1',
    phenotypes: ['mh_susceptible'],
    recommendation: 'CONTRAINDICATED: RYR1 pathogenic variant detected   malignant hyperthermia susceptible (MHS). AVOID ALL VOLATILE ANAESTHETICS (sevoflurane, isoflurane, desflurane, halothane, enflurane) AND SUCCINYLCHOLINE. Use TIVA (total intravenous anaesthesia) with propofol, remifentanil, fentanyl. Have dantrolene immediately available. Alert anaesthetist, surgeon, and recovery room staff. Wear medical alert bracelet.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021 (RYR1/CACNA1S MH); MHAUS protocol',
    criticalNote: 'Malignant hyperthermia is fatal if untreated (~10% mortality) but treatable with dantrolene if recognised early. RYR1 accounts for ~80% of MH cases. Autosomal dominant   one pathogenic variant = at risk.',
  },
  {
    drug: 'succinylcholine',
    gene: 'RYR1',
    phenotypes: ['mh_susceptible'],
    recommendation: 'CONTRAINDICATED: RYR1 pathogenic variant   malignant hyperthermia susceptible. AVOID SUCCINYLCHOLINE AND ALL VOLATILE ANAESTHETICS. Use non-depolarising muscle relaxants (rocuronium, vecuronium) instead of succinylcholine. TIVA only. Dantrolene must be immediately available.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021 (RYR1/CACNA1S MH)',
    criticalNote: 'Succinylcholine is a potent MH trigger   avoid in all MHS patients. Rocuronium is the preferred alternative for rapid sequence induction.',
  },
  {
    drug: 'isoflurane',
    gene: 'RYR1',
    phenotypes: ['mh_susceptible'],
    recommendation: 'CONTRAINDICATED: RYR1 pathogenic variant   malignant hyperthermia susceptible. Avoid isoflurane and all volatile anaesthetics. Use TIVA. Dantrolene immediately available.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021 (RYR1/CACNA1S MH)',
    criticalNote: '',
  },
  {
    drug: 'desflurane',
    gene: 'RYR1',
    phenotypes: ['mh_susceptible'],
    recommendation: 'CONTRAINDICATED: RYR1 pathogenic variant   malignant hyperthermia susceptible. Avoid desflurane and all volatile anaesthetics. Use TVA. Dantrolene immediately available.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021 (RYR1/CACNA1S MH)',
    criticalNote: '',
  },

  // ═══════════════════════════════════════════════════════════════
  // CACNA1S   MALIGNANT HYPERTHERMIA SUSCEPTIBILITY (MHS5)
  // Second locus for MH (~20% of cases). Same clinical protocol as RYR1.
  // CONRAINDICATED: volatile anaesthetics and succinylcholine. TIVA only.
  // ═══════════════════════════════════════════════════════════════
  {
    drug: 'sevoflurane',
    gene: 'CACNA1S',
    phenotypes: ['mh_susceptible'],
    recommendation: 'CONTRAINDICATED: CACNA1S pathogenic variant detected   malignant hyperthermia susceptible (MHS5). AVOID ALL VOLATILE ANAESTHETICS AND SUCCINYLCHOLINE. Use TIVA. Have dantrolene immediately available. Alert anaesthetist and surgical team. CACNA1S accounts for ~20% of MH cases.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021 (RYR1/CACNA1S MH); MHAUS protocol',
    criticalNote: 'CACNA1S-associated MH is clinically identical to RYR1 but rarer. Same avoidance protocol   all volatiles and succinylcholine contraindicated.',
  },
  {
    drug: 'succinylcholine',
    gene: 'CACNA1S',
    phenotypes: ['mh_susceptible'],
    recommendation: 'CONTRAINDICATED: CACNA1S pathogenic variant   malignant hyperthermia susceptible. AVOID succinylcholine and all volatile anaesthetics. Use non-depolarising muscle relaxants (rocuronium). TIVA only.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021 (RYR1/CACNA1S MH)',
    criticalNote: '',
  },
  {
    drug: 'isoflurane',
    gene: 'CACNA1S',
    phenotypes: ['mh_susceptible'],
    recommendation: 'CONTRAINDICATED: CACNA1S pathogenic variant   malignant hyperthermia susceptible. Avoid isoflurane and all volatile anaesthetics. TIVA only. Dantrolene available.',
    doseAdjustment: 'avoid',
    classification: 'contraindicated',
    alertLevel: 'danger',
    evidenceLevel: 'A',
    guidelineRef: 'CPIC 2021 (RYR1/CACNA1S MH)',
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
export const DRUG_RULES_EXPORT                = DRUG_RULES;

// ─────────────────────────────────────────────────────────────
// DRUG_CATALOG   flat searchable list of every drug-gene rule
// Used by the drug search UI.
// ─────────────────────────────────────────────────────────────

export interface DrugCatalogEntry {
  drug:         string;
  gene:         string;
  evidenceLevel: string;
  guidelineRef: string;
  source:       "cpic" | "extended";
  /** Most severe action level across any phenotype */
  maxSeverity:  "contraindicated" | "actionable" | "caution" | "normal";
  phenotypesAffected: string[];
  /** One-line summary of the most critical recommendation */
  criticalSummary?: string;
  /** Drug class / therapeutic area (derived from guidelineRef) */
  drugClass?:   string;
}

function deriveClass(guidelineRef: string, drug: string): string {
  const ref = guidelineRef.toLowerCase() + " " + drug.toLowerCase();
  if (ref.includes("opioid") || ref.includes("codeine") || ref.includes("tramadol") || ref.includes("oxycodone") || ref.includes("hydrocodone") || ref.includes("morphine") || ref.includes("fentanyl") || ref.includes("methadone")) return "Opioid analgesic";
  if (ref.includes("ssri") || ref.includes("sertraline") || ref.includes("citalopram") || ref.includes("escitalopram") || ref.includes("fluoxetine") || ref.includes("paroxetine")) return "SSRI antidepressant";
  if (ref.includes("tca") || ref.includes("amitriptyline") || ref.includes("nortriptyline") || ref.includes("clomipramine") || ref.includes("imipramine") || ref.includes("desipramine") || ref.includes("doxepin")) return "TCA antidepressant";
  if (ref.includes("snri") || ref.includes("venlafaxine") || ref.includes("duloxetine")) return "SNRI antidepressant";
  if (ref.includes("antipsychotic") || ref.includes("risperidone") || ref.includes("haloperidol") || ref.includes("aripiprazole") || ref.includes("clozapine") || ref.includes("pimozide") || ref.includes("thioridazine") || ref.includes("perphenazine") || ref.includes("zuclopenthixol")) return "Antipsychotic";
  if (ref.includes("statin") || ref.includes("simvastatin") || ref.includes("rosuvastatin") || ref.includes("atorvastatin") || ref.includes("pravastatin") || ref.includes("fluvastatin")) return "Statin (lipid-lowering)";
  if (ref.includes("antiplatelet") || ref.includes("clopidogrel")) return "Antiplatelet";
  if (ref.includes("anticoagul") || ref.includes("warfarin")) return "Anticoagulant";
  if (ref.includes("thiopurine") || ref.includes("azathioprine") || ref.includes("mercaptopurine") || ref.includes("thioguanine")) return "Thiopurine immunosuppressant";
  if (ref.includes("fluorouracil") || ref.includes("capecitabine") || ref.includes("irinotecan") || ref.includes("tamoxifen")) return "Oncology";
  if (ref.includes("tacrolimus") || ref.includes("transplant")) return "Transplant immunosuppressant";
  if (ref.includes("antifungal") || ref.includes("voriconazole")) return "Antifungal";
  if (ref.includes("ppi") || ref.includes("omeprazole") || ref.includes("pantoprazole") || ref.includes("lansoprazole")) return "Proton pump inhibitor";
  if (ref.includes("adhd") || ref.includes("atomoxetine")) return "ADHD medication";
  if (ref.includes("antiemetic") || ref.includes("ondansetron") || ref.includes("tropisetron")) return "Antiemetic";
  if (ref.includes("beta") || ref.includes("metoprolol") || ref.includes("propafenone") || ref.includes("carvedilol") || ref.includes("timolol") || ref.includes("bisoprolol") || ref.includes("atenolol") || ref.includes("adrb1") || ref.includes("adrb2")) return "Cardiovascular";
  if (ref.includes("abacavir") || ref.includes("efavirenz") || ref.includes("hiv") || ref.includes("arv")) return "HIV antiviral";
  if (ref.includes("allopurinol") || ref.includes("gout") || ref.includes("uric")) return "Gout treatment";
  if (ref.includes("carbamazepine") || ref.includes("hla")) return "Anticonvulsant";
  if (ref.includes("donepezil") || ref.includes("alzheimer")) return "Dementia treatment";
  if (ref.includes("mthfr") || ref.includes("methotrexate") || ref.includes("folate")) return "Folate/methotrexate";
  if (ref.includes("abcg2") || ref.includes("cyp4f2")) return "Statin (lipid-lowering)";
  if (ref.includes("salbutamol") || ref.includes("salmeterol") || ref.includes("broncho") || ref.includes("asthma")) return "Bronchodilator";
  return "Other";
}

function buildCatalog(): DrugCatalogEntry[] {
  const entries: DrugCatalogEntry[] = [];
  const severityOrder = ["contraindicated", "actionable", "caution", "normal"];

  // Core DRUG_RULES
  for (const rule of DRUG_RULES) {
    const recs = Object.entries(rule.recommendations);
    const phenotypes = recs.map(([phenotype]) => phenotype);
    let maxSeverity: DrugCatalogEntry["maxSeverity"] = "normal";
    let criticalSummary = "";

    for (const [, rec] of recs) {
      const idx = severityOrder.indexOf(rec.classification);
      if (idx < severityOrder.indexOf(maxSeverity)) {
        maxSeverity = rec.classification as DrugCatalogEntry["maxSeverity"];
        criticalSummary = rec.recommendation.slice(0, 120) + (rec.recommendation.length > 120 ? "…" : "");
      }
    }

    entries.push({
      drug:               rule.drug,
      gene:               rule.gene,
      evidenceLevel:      rule.evidenceLevel,
      guidelineRef:       rule.guidelineRef,
      source:             "cpic",
      maxSeverity,
      phenotypesAffected: phenotypes,
      criticalSummary,
      drugClass:          deriveClass(rule.guidelineRef, rule.drug),
    });
  }

  // Extended DRUG_RULES
  for (const rule of EXTENDED_DRUG_RULES) {
    const severity: DrugCatalogEntry["maxSeverity"] =
      rule.classification === "contraindicated" ? "contraindicated" :
      rule.classification === "actionable"       ? "actionable" :
      rule.classification === "caution"          ? "caution" : "normal";

    entries.push({
      drug:               rule.drug,
      gene:               rule.gene,
      evidenceLevel:      rule.evidenceLevel,
      guidelineRef:       rule.guidelineRef,
      source:             "extended",
      maxSeverity:        severity,
      phenotypesAffected: rule.phenotypes,
      criticalSummary:    (rule.criticalNote || rule.recommendation).slice(0, 120) + "…",
      drugClass:          deriveClass(rule.guidelineRef + " " + rule.drug, rule.drug),
    });
  }

  return entries;
}

export const DRUG_CATALOG: DrugCatalogEntry[] = buildCatalog();

// ═════════════════════════════════════════════════════════════
// WARFARIN DOSING CALCULATOR   IWPC Algorithm
// ═════════════════════════════════════════════════════════════
//
// Source: International Warfarin Pharmacogenetics Consortium (IWPC)
// Published: NEJM 2009; 360:753-764 (doi: 10.1056/NEJMoa0809329)
// FDA-recognised pharmacogenomic dosing algorithm for warfarin.
//
// Formula: √(weekly_dose_mg) = β₀ + β_age + β_height + β_weight
//          + β_VKORC1_AG + β_VKORC1_AA + β_VKORC1_unknown
//          + β_CYP2C9_12 + β_CYP2C9_13 + β_CYP2C9_22 + β_CYP2C9_23
//          + β_CYP2C9_33 + β_CYP2C9_other
//          + β_asian + β_black + β_missing_race
//          + β_amiodarone + β_enzyme_inducer + β_smoker
//
// Coefficients from Table 1, IWPC 2009.
// ═════════════════════════════════════════════════════════════

export interface WarfarinInput {
  // Patient demographics
  ageDecades:        number;   // age in decades, e.g. 65 → 6.5
  heightCm:          number;
  weightKg:          number;
  race:              'white' | 'asian' | 'black' | 'other' | 'unknown';

  // Genotypes   pass the diplotype strings from GenotypeCall
  cyp2c9Diplotype:   string;   // e.g. '*1/*1', '*1/*3', '*2/*3'
  vkorc1Genotype:    'GG' | 'AG' | 'AA' | 'unknown'; // rs9923231 or rs9934438
  /** CYP4F2 genotype   third gene in full CPIC warfarin algorithm (optional) */
  cyp4f2Genotype?:   '*1/*1' | '*1/*3' | '*3/*3' | 'unknown';

  // Co-medications
  onAmiodarone:      boolean;
  onEnzymeInducer:   boolean;  // rifampin, carbamazepine, phenytoin
  smoker:            boolean;
}

export interface WarfarinResult {
  // Primary output
  predictedWeeklyDoseMg:  number;    // e.g. 35
  predictedDailyDoseMg:   number;    // weekly / 7, rounded to nearest 0.5
  doseRangeLow:           number;    // −15 % of weekly dose
  doseRangeHigh:          number;    // +15 % of weekly dose

  // Classification
  doseCategory:  'very_low' | 'low' | 'standard' | 'high' | 'very_high';

  // Drivers   which factors pushed the dose up or down
  drivers: Array<{
    factor:    string;
    direction: 'lower' | 'higher' | 'neutral';
    detail:    string;
  }>;

  // Clinical flags
  flags: string[];

  // Source
  algorithm: 'IWPC_2009';
  disclaimer: string;
}

/**
 * Map CYP2C9 diplotype string to IWPC coefficient group.
 * Groups: *1/*2, *1/*3, *2/*2, *2/*3, *3/*3, other_reduced
 */
function cyp2c9Group(diplotype: string): string {
  const d = diplotype.toLowerCase().replace(/\s/g, '');
  if (d === '*1/*1') return 'normal';
  if (d === '*1/*2' || d === '*2/*1') return '1_2';
  if (d === '*1/*3' || d === '*3/*1') return '1_3';
  if (d === '*2/*2') return '2_2';
  if (d === '*2/*3' || d === '*3/*2') return '2_3';
  if (d === '*3/*3') return '3_3';
  // Any other reduced-function diplotype (*1/*8, *1/*11, etc.)
  if (!d.includes('*1/*1')) return 'other';
  return 'normal';
}

/**
 * Calculate predicted stable warfarin dose using the IWPC algorithm.
 *
 * Returns weekly dose in mg (most useful for clinical communication)
 * plus a rounded daily dose and ±15 % uncertainty range.
 */
export function calculateWarfarinDose(input: WarfarinInput): WarfarinResult {
  // ── IWPC coefficients (Table 1, NEJM 2009) ────────────────
  const B = {
    intercept:          5.6044,
    ageDecades:        -0.2614,
    heightCm:           0.0087,
    weightKg:           0.0128,
    // VKORC1 (rs9923231 genotype vs GG reference)
    vkorc1_AG:         -0.8677,
    vkorc1_AA:         -1.6974,
    vkorc1_unknown:    -0.4854,
    // CYP2C9 (vs *1/*1 reference)
    cyp2c9_1_2:        -0.5211,
    cyp2c9_1_3:        -0.9357,
    cyp2c9_2_2:        -1.0616,
    cyp2c9_2_3:        -1.9206,
    cyp2c9_3_3:        -2.3312,
    cyp2c9_other:      -0.2188,
    // Race
    asian:             -0.1092,
    black:             -0.2760,
    race_unknown:      -0.1032,
    // CYP4F2   Scott SA et al. Clin Pharmacol Ther 2016; CPIC 2017 update
    // *3 allele carriers need HIGHER doses (reduced vitamin K1 oxidation)
    // Coefficients from updated 3-gene IWPC model
    cyp4f2_1_3:        +0.1174,   // *1/*3   modest dose increase
    cyp4f2_3_3:        +0.2352,   // *3/*3   meaningful dose increase (~10-20%)
    // Co-medications
    amiodarone:        -0.5503,
    enzyme_inducer:     0.3922,
    smoker:             0.0000,   // Not in core IWPC but set to 0
  };

  // ── Build linear predictor ─────────────────────────────────
  let lp = B.intercept;
  lp += B.ageDecades   * input.ageDecades;
  lp += B.heightCm     * input.heightCm;
  lp += B.weightKg     * input.weightKg;

  // VKORC1
  if      (input.vkorc1Genotype === 'AG')      lp += B.vkorc1_AG;
  else if (input.vkorc1Genotype === 'AA')      lp += B.vkorc1_AA;
  else if (input.vkorc1Genotype === 'unknown') lp += B.vkorc1_unknown;

  // CYP2C9
  const cyp = cyp2c9Group(input.cyp2c9Diplotype);
  if      (cyp === '1_2')  lp += B.cyp2c9_1_2;
  else if (cyp === '1_3')  lp += B.cyp2c9_1_3;
  else if (cyp === '2_2')  lp += B.cyp2c9_2_2;
  else if (cyp === '2_3')  lp += B.cyp2c9_2_3;
  else if (cyp === '3_3')  lp += B.cyp2c9_3_3;
  else if (cyp === 'other') lp += B.cyp2c9_other;

  // CYP4F2   3-gene update (CPIC 2017; *3 carriers need HIGHER dose)
  if (input.cyp4f2Genotype === '*1/*3')   lp += (B as any).cyp4f2_1_3;
  else if (input.cyp4f2Genotype === '*3/*3') lp += (B as any).cyp4f2_3_3;

  // Race
  if      (input.race === 'asian')   lp += B.asian;
  else if (input.race === 'black')   lp += B.black;
  else if (input.race === 'unknown') lp += B.race_unknown;

  // Co-medications
  if (input.onAmiodarone)    lp += B.amiodarone;
  if (input.onEnzymeInducer) lp += B.enzyme_inducer;

  // ── Back-transform: weekly dose = lp² ─────────────────────
  const weeklyRaw = Math.pow(Math.max(lp, 0), 2);
  const weekly    = Math.round(weeklyRaw);        // round to nearest 1 mg
  const daily     = Math.round((weeklyRaw / 7) * 2) / 2;  // round to 0.5 mg
  const rangeLow  = Math.round(weeklyRaw * 0.85);
  const rangeHigh = Math.round(weeklyRaw * 1.15);

  // ── Dose category ─────────────────────────────────────────
  let doseCategory: WarfarinResult['doseCategory'];
  if      (weekly < 21) doseCategory = 'very_low';
  else if (weekly < 28) doseCategory = 'low';
  else if (weekly < 49) doseCategory = 'standard';
  else if (weekly < 70) doseCategory = 'high';
  else                  doseCategory = 'very_high';

  // ── Drivers ───────────────────────────────────────────────
  const drivers: WarfarinResult['drivers'] = [];

  // VKORC1
  if (input.vkorc1Genotype === 'AA') {
    drivers.push({ factor: 'VKORC1 AA', direction: 'lower',
      detail: 'Homozygous VKORC1 variant: enzyme very sensitive to warfarin, dose markedly reduced (−1.70 coefficient).' });
  } else if (input.vkorc1Genotype === 'AG') {
    drivers.push({ factor: 'VKORC1 AG', direction: 'lower',
      detail: 'Heterozygous VKORC1 variant: moderate warfarin sensitivity, dose moderately reduced (−0.87 coefficient).' });
  } else if (input.vkorc1Genotype === 'GG') {
    drivers.push({ factor: 'VKORC1 GG', direction: 'neutral',
      detail: 'Wild-type VKORC1: normal warfarin sensitivity, no VKORC1 dose adjustment.' });
  }

  // CYP2C9
  const cyp2c9DriverMap: Record<string, { direction: WarfarinResult['drivers'][0]['direction']; detail: string }> = {
    '1_2':  { direction: 'lower',  detail: 'CYP2C9 *1/*2: 20–25 % reduced clearance, modest dose reduction needed.' },
    '1_3':  { direction: 'lower',  detail: 'CYP2C9 *1/*3: ~35 % reduced clearance, significant dose reduction needed.' },
    '2_2':  { direction: 'lower',  detail: 'CYP2C9 *2/*2: ~40 % reduced clearance, significant dose reduction needed.' },
    '2_3':  { direction: 'lower',  detail: 'CYP2C9 *2/*3: ~65 % reduced clearance, major dose reduction needed.' },
    '3_3':  { direction: 'lower',  detail: 'CYP2C9 *3/*3: ~90 % reduced clearance   extremely low dose required. High bleeding risk.' },
    'other': { direction: 'lower', detail: 'Reduced-function CYP2C9 allele detected: some reduction in warfarin clearance.' },
    'normal': { direction: 'neutral', detail: 'CYP2C9 *1/*1: normal warfarin metabolism, no CYP2C9 dose adjustment.' },
  };
  const cypDriver = cyp2c9DriverMap[cyp] || cyp2c9DriverMap['normal'];
  drivers.push({ factor: `CYP2C9 ${input.cyp2c9Diplotype}`, ...cypDriver });

  // Age
  if (input.ageDecades >= 7) {
    drivers.push({ factor: 'Age ≥70', direction: 'lower',
      detail: 'Older patients require lower warfarin doses (reduced clearance and increased sensitivity).' });
  }

  // Weight
  if (input.weightKg < 50) {
    drivers.push({ factor: 'Low body weight', direction: 'lower',
      detail: 'Lower body weight reduces warfarin volume of distribution   lower dose needed.' });
  } else if (input.weightKg > 100) {
    drivers.push({ factor: 'High body weight', direction: 'higher',
      detail: 'Higher body weight increases warfarin distribution volume   higher dose may be needed.' });
  }

  // Amiodarone
  if (input.onAmiodarone) {
    drivers.push({ factor: 'Amiodarone', direction: 'lower',
      detail: 'Amiodarone inhibits CYP2C9, significantly increasing warfarin exposure. Dose reduction of 30–50 % typically required.' });
  }

  // Enzyme inducer
  if (input.onEnzymeInducer) {
    drivers.push({ factor: 'Enzyme inducer', direction: 'higher',
      detail: 'CYP2C9 inducers (rifampin, carbamazepine, phenytoin) increase warfarin clearance   higher dose needed.' });
  }

  // Race
  if (input.race === 'asian') {
    drivers.push({ factor: 'Asian ancestry', direction: 'lower',
      detail: 'Asian patients typically require lower warfarin doses (higher VKORC1 AA frequency, different baseline sensitivity).' });
  }

  // ── Clinical flags ────────────────────────────────────────
  const flags: string[] = [];
  if (doseCategory === 'very_low') {
    flags.push('Very low predicted dose (<3 mg/day)   confirm genotype quality and monitor INR closely at initiation.');
  }
  if (doseCategory === 'very_high') {
    flags.push('High predicted dose (>10 mg/day)   verify no enzyme-inducing comedications are missing from the input.');
  }
  if (cyp === '3_3') {
    flags.push('CYP2C9 *3/*3: extremely low dose predicted. Start at 1–2 mg/day and titrate slowly with daily INR for 7–14 days.');
  }
  if (input.vkorc1Genotype === 'AA' && (cyp === '1_3' || cyp === '2_3' || cyp === '3_3')) {
    flags.push('Combined high-sensitivity genotype (VKORC1 AA + reduced CYP2C9): extreme bleeding risk at standard doses.');
  }
  if (input.onAmiodarone) {
    flags.push('Amiodarone co-administration: effect on warfarin persists for weeks to months after amiodarone discontinuation.');
  }
  if (input.ageDecades >= 8) {
    flags.push('Age ≥80: increased fall and bleeding risk. Consider time-in-therapeutic-range (TTR) targets and direct oral anticoagulant (DOAC) alternatives.');
  }

  return {
    predictedWeeklyDoseMg: weekly,
    predictedDailyDoseMg:  daily,
    doseRangeLow:          rangeLow,
    doseRangeHigh:         rangeHigh,
    doseCategory,
    drivers,
    flags,
    algorithm:   'IWPC_2009',
    disclaimer:  'Predicted dose is a starting estimate only. INR monitoring and clinical titration are mandatory. ' +
                 'This calculator implements the IWPC 2009 algorithm (NEJM 360:753-764). ' +
                 'Not a substitute for clinical judgement or therapeutic drug monitoring.',
  };
}
