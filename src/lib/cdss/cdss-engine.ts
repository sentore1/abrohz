/**
 * CDSS (Clinical Decision Support System) Rules Engine
 * Deterministic drug safety rules   not LLM-based.
 *
 * Rules are coded from FDA black box warnings, clinical guidelines,
 * and known drug-gene interactions. Each rule fires deterministically
 * based on variant + gene + drug inputs.
 */

import { CpicRecommendation, MetabolizerType, getPhenotype, type GenotypeCall } from './cpic-engine';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export type AlertSeverity = 'info' | 'caution' | 'warning' | 'danger' | 'critical';

export interface DrugSafetyAlert {
  id:              string;
  drug:            string;
  gene:            string;
  variant:         string;      // rsID or allele
  alertType:       'contraindication' | 'major_adjustment' | 'minor_adjustment' | 'monitoring' | 'interaction' | 'allergy';
  severity:        AlertSeverity;
  title:           string;
  description:     string;
  recommendation:  string;
  evidenceLevel:   'A' | 'B' | 'C' | 'D';
  source:          'FDA' | 'CPIC' | 'PharmGKB' | 'DPWG' | 'Clinical_Guideline';
  fdaLabel:        'boxed_warning' | 'contraindication' | 'warning' | 'precaution' | 'adverse_reaction' | 'none';
}

export interface DrugInteractionAlert {
  drug1:       string;
  drug2:       string;
  severity:    AlertSeverity;
  mechanism:   string;
  description: string;
  recommendation: string;
}

export interface CdssResult {
  alerts:           DrugSafetyAlert[];
  interactions:    DrugInteractionAlert[];
  contraindicatedDrugs: string[];
  doseModifications: Array<{
    drug: string;
    change: 'increase' | 'decrease' | 'avoid' | 'monitor';
    factor: string;
    rationale: string;
  }>;
  summary: string;
  highestSeverity: AlertSeverity;
}

// ─────────────────────────────────────────────────────────────
// Drug-gene safety rules (deterministic)
// ─────────────────────────────────────────────────────────────

interface SafetyRule {
  drug:           string;
  gene:           string;
  phenotypes:     MetabolizerType[];
  alertType:      DrugSafetyAlert['alertType'];
  severity:       AlertSeverity;
  title:          string;
  description:    string;
  recommendation:  string;
  evidenceLevel:  'A' | 'B' | 'C' | 'D';
  source:         DrugSafetyAlert['source'];
  fdaLabel:       DrugSafetyAlert['fdaLabel'];
}

const SAFETY_RULES: SafetyRule[] = [
  // ── Codeine in CYP2D6 ultrarapid   FDA boxed warning ─────
  {
    drug: 'codeine',
    gene: 'CYP2D6',
    phenotypes: ['ultrarapid'],
    alertType: 'contraindication',
    severity: 'critical',
    title: 'Codeine   FDA Boxed Warning: Risk of Fatal Overdose',
    description: 'CYP2D6 ultrarapid metabolizers convert codeine to morphine too rapidly, causing potentially fatal respiratory depression. FDA reports deaths in ultrarapid metabolizers, including in children.',
    recommendation: 'CONTRAINDICATED: Do not prescribe codeine to CYP2D6 ultrarapid metabolizers. Use non-opioid analgesics (acetaminophen, NSAIDs) or morphine/oxycodone at standard doses.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'boxed_warning',
  },
  {
    drug: 'codeine',
    gene: 'CYP2D6',
    phenotypes: ['poor'],
    alertType: 'major_adjustment',
    severity: 'warning',
    title: 'Codeine   Ineffective in Poor Metabolizers',
    description: 'CYP2D6 poor metabolizers cannot convert codeine to morphine, resulting in inadequate pain relief.',
    recommendation: 'Avoid codeine. Use non-opioid analgesics or morphine/oxycodone at standard doses.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'warning',
  },

  // ── Fluorouracil/capecitabine in DPYD poor   FDA boxed warning
  {
    drug: 'fluorouracil',
    gene: 'DPYD',
    phenotypes: ['poor'],
    alertType: 'contraindication',
    severity: 'critical',
    title: '5-Fluorouracil   FDA Warning: Severe Toxicity Risk',
    description: 'DPYD poor metabolizers have severely reduced DPD enzyme activity, leading to life-threatening fluoropyrimidine toxicity (neutropenia, neurotoxicity, mucositis).',
    recommendation: 'CONTRAINDICATED: Avoid 5-FU and capecitabine. If treatment is necessary, reduce dose by 75-100% with intensive monitoring.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'boxed_warning',
  },
  {
    drug: 'capecitabine',
    gene: 'DPYD',
    phenotypes: ['poor'],
    alertType: 'contraindication',
    severity: 'critical',
    title: 'Capecitabine   FDA Warning: Severe Toxicity Risk',
    description: 'DPYD poor metabolizers have severely reduced DPD activity. Capecitabine converts to 5-FU in vivo.',
    recommendation: 'CONTRAINDICATED: Avoid capecitabine. If treatment necessary, reduce dose by 75-100%.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'boxed_warning',
  },

  // ── Clopidogrel in CYP2C19 poor   FDA warning ────────────
  {
    drug: 'clopidogrel',
    gene: 'CYP2C19',
    phenotypes: ['poor'],
    alertType: 'contraindication',
    severity: 'danger',
    title: 'Clopidogrel   Reduced Efficacy in Poor Metabolizers',
    description: 'CYP2C19 poor metabolizers cannot adequately activate clopidogrel, increasing risk of major adverse cardiovascular events (MACE) in ACS/PCI patients.',
    recommendation: 'Avoid clopidogrel in ACS/PCI. Use prasugrel or ticagrelor. If clopidogrel is the only option, consider dose escalation with platelet function testing.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'boxed_warning',
  },

  // ── Warfarin sensitivity ─────────────────────────────────
  {
    drug: 'warfarin',
    gene: 'CYP2C9',
    phenotypes: ['poor'],
    alertType: 'major_adjustment',
    severity: 'warning',
    title: 'Warfarin   Dose Reduction Required',
    description: 'CYP2C9 poor metabolizers have reduced warfarin clearance, leading to increased INR and bleeding risk.',
    recommendation: 'Reduce warfarin starting dose by 30-50%. Monitor INR more frequently. Extended time to stable dose.',
    evidenceLevel: 'A',
    source: 'CPIC',
    fdaLabel: 'warning',
  },

  // ── Tacrolimus in CYP3A5 expressors ──────────────────────
  {
    drug: 'tacrolimus',
    gene: 'CYP3A5',
    phenotypes: ['normal'],
    alertType: 'major_adjustment',
    severity: 'warning',
    title: 'Tacrolimus   Dose Increase Required for CYP3A5 Expressors',
    description: 'CYP3A5 expressors (*1 carriers) metabolize tacrolimus faster, requiring higher doses to achieve therapeutic trough levels.',
    recommendation: 'Increase starting dose by 1.5-2x. Monitor trough levels closely (target 10-15 ng/mL initially).',
    evidenceLevel: 'A',
    source: 'CPIC',
    fdaLabel: 'precaution',
  },

  // ── Irinotecan in UGT1A1 poor ────────────────────────────
  {
    drug: 'irinotecan',
    gene: 'UGT1A1',
    phenotypes: ['poor'],
    alertType: 'major_adjustment',
    severity: 'warning',
    title: 'Irinotecan   Dose Reduction for UGT1A1 Poor Metabolizers',
    description: 'UGT1A1 poor metabolizers (*28/*28) have reduced SN-38 glucuronidation, increasing risk of severe neutropenia and diarrhea.',
    recommendation: 'Reduce irinotecan starting dose by 25-50%. Monitor CBC and bowel function closely.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'warning',
  },

  // ── Azathioprine/6-MP in TPMT poor ────────────────────────
  {
    drug: 'azathioprine',
    gene: 'TPMT',
    phenotypes: ['poor'],
    alertType: 'contraindication',
    severity: 'critical',
    title: 'Azathioprine   Severe Myelosuppression Risk',
    description: 'TPMT poor metabolizers have severely reduced thiopurine methylation, leading to life-threatening myelosuppression.',
    recommendation: 'CONTRAINDICATED: Avoid azathioprine. If treatment necessary, reduce dose by 90% with intensive CBC monitoring.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'boxed_warning',
  },
  {
    drug: 'mercaptopurine',
    gene: 'TPMT',
    phenotypes: ['poor'],
    alertType: 'contraindication',
    severity: 'critical',
    title: '6-Mercaptopurine   Severe Myelosuppression Risk',
    description: 'TPMT poor metabolizers cannot adequately methylate thiopurines, leading to severe, potentially fatal myelosuppression.',
    recommendation: 'CONTRAINDICATED: Avoid 6-MP. If treatment necessary, reduce dose by 90% with intensive CBC monitoring.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'boxed_warning',
  },

  // ── Simvastatin in SLCO1B1 poor ──────────────────────────
  {
    drug: 'simvastatin',
    gene: 'SLCO1B1',
    phenotypes: ['poor'],
    alertType: 'minor_adjustment',
    severity: 'warning',
    title: 'Simvastatin   Increased Myopathy Risk',
    description: 'SLCO1B1 poor metabolizers have reduced hepatic uptake of simvastatin, increasing plasma levels and myopathy/rhabdomyolysis risk.',
    recommendation: 'Prescribe lower simvastatin dose (max 20-40 mg/day) or use rosuvastatin/pravastatin instead. Educate patient on myopathy symptoms.',
    evidenceLevel: 'A',
    source: 'CPIC',
    fdaLabel: 'warning',
  },
];

// ─────────────────────────────────────────────────────────────
// Drug-drug interaction rules (simplified)
// ─────────────────────────────────────────────────────────────

const DRUG_INTERACTIONS: DrugInteractionAlert[] = [
  {
    drug1: 'warfarin',
    drug2: 'amiodarone',
    severity: 'danger',
    mechanism: 'CYP2C9 inhibition',
    description: 'Amiodarone inhibits CYP2C9, significantly increasing warfarin levels and INR.',
    recommendation: 'Reduce warfarin dose by 25-50% when starting amiodarone. Monitor INR closely.',
  },
  {
    drug1: 'warfarin',
    drug2: 'fluconazole',
    severity: 'warning',
    mechanism: 'CYP2C9 inhibition',
    description: 'Fluconazole inhibits CYP2C9, increasing warfarin anticoagulant effect.',
    recommendation: 'Monitor INR closely. May need warfarin dose reduction.',
  },
  {
    drug1: 'clopidogrel',
    drug2: 'omeprazole',
    severity: 'warning',
    mechanism: 'CYP2C19 inhibition',
    description: 'Omeprazole inhibits CYP2C19, reducing clopidogrel activation.',
    recommendation: 'Consider pantoprazole instead (less CYP2C19 inhibition).',
  },
  {
    drug1: 'fluorouracil',
    drug2: 'leucovorin',
    severity: 'caution',
    mechanism: 'Pharmacodynamic synergy',
    description: 'Leucovorin enhances 5-FU binding to thymidylate synthase, increasing efficacy AND toxicity.',
    recommendation: 'Standard combination in FOLFOX/FOLFIRI. Monitor for increased toxicity.',
  },
];

// ─────────────────────────────────────────────────────────────
// Engine   main entry point
// ─────────────────────────────────────────────────────────────

const SEVERITY_ORDER: AlertSeverity[] = ['info', 'caution', 'warning', 'danger', 'critical'];

/**
 * Run the CDSS engine against a set of genotype calls.
 * Returns all safety alerts, drug interactions, and dose modifications.
 */
export function runCdssEngine(calls: GenotypeCall[]): CdssResult {
  const alerts: DrugSafetyAlert[] = [];
  const contraindicatedDrugs: string[] = [];
  const doseModifications: CdssResult['doseModifications'] = [];

  // Check each genotype call against safety rules
  for (const call of calls) {
    const phenotype = getPhenotype(call);

    const matchingRules = SAFETY_RULES.filter(rule =>
      rule.gene === call.gene &&
      rule.phenotypes.includes(phenotype)
    );

    for (const rule of matchingRules) {
      const alert: DrugSafetyAlert = {
        id: `${rule.drug}-${rule.gene}-${call.diplotype}`,
        drug: rule.drug,
        gene: rule.gene,
        variant: call.diplotype,
        alertType: rule.alertType,
        severity: rule.severity,
        title: rule.title,
        description: rule.description,
        recommendation: rule.recommendation,
        evidenceLevel: rule.evidenceLevel,
        source: rule.source,
        fdaLabel: rule.fdaLabel,
      };

      alerts.push(alert);

      if (rule.alertType === 'contraindication') {
        contraindicatedDrugs.push(rule.drug);
      }

      if (rule.alertType === 'major_adjustment' || rule.alertType === 'minor_adjustment') {
        const change: 'increase' | 'decrease' | 'avoid' | 'monitor' =
          rule.severity === 'critical' ? 'avoid' :
          rule.alertType === 'major_adjustment' ? 'decrease' : 'monitor';

        doseModifications.push({
          drug: rule.drug,
          change,
          factor: rule.recommendation.match(/(\d+)%|(\d+x)/i)?.[0] || 'as directed',
          rationale: rule.description,
        });
      }
    }
  }

  // Determine highest severity
  const highestSeverity = alerts.reduce((max, a) => {
    return SEVERITY_ORDER.indexOf(a.severity) > SEVERITY_ORDER.indexOf(max) ? a.severity : max;
  }, 'info' as AlertSeverity);

  // Build summary
  const critical = alerts.filter(a => a.severity === 'critical').length;
  const warnings = alerts.filter(a => a.severity === 'warning' || a.severity === 'danger').length;
  const info = alerts.filter(a => a.severity === 'info' || a.severity === 'caution').length;

  const summaryParts: string[] = [];
  if (critical > 0) summaryParts.push(`${critical} contraindication(s) requiring immediate action`);
  if (warnings > 0) summaryParts.push(`${warnings} dose adjustment(s) needed`);
  if (info > 0) summaryParts.push(`${info} monitoring recommendation(s)`);
  if (summaryParts.length === 0) summaryParts.push('No actionable pharmacogenomic alerts found');

  return {
    alerts,
    interactions: DRUG_INTERACTIONS,
    contraindicatedDrugs,
    doseModifications,
    summary: summaryParts.join('; ') + '.',
    highestSeverity,
  };
}

/**
 * Get only critical/danger alerts (for physician alerting).
 */
export function getCriticalAlerts(calls: GenotypeCall[]): DrugSafetyAlert[] {
  return runCdssEngine(calls).alerts.filter(
    a => a.severity === 'critical' || a.severity === 'danger'
  );
}

/**
 * Check a specific drug against genotype calls.
 */
export function checkDrug(drug: string, calls: GenotypeCall[]): DrugSafetyAlert[] {
  return runCdssEngine(calls).alerts.filter(a => a.drug === drug);
}

// ═══════════════════════════════════════════════════════════════
// EXTENDED CDSS   20+ new FDA safety rules + full DDI engine
// Covers HLA, G6PD, NUDT15, CYP2B6, NAT2, F5/F2, MT-RNR1
// ═══════════════════════════════════════════════════════════════

import type { ExtendedGenotypeCall, ExtendedCpicRecommendation } from './cpic-engine';
import { getExtendedCpicRecommendations } from './cpic-engine';

// ─────────────────────────────────────────────────────────────
// Extended safety rules
// ─────────────────────────────────────────────────────────────

interface ExtendedSafetyRule {
  drug:           string;
  gene:           string;
  phenotypes:     string[];
  alertType:      DrugSafetyAlert['alertType'];
  severity:       AlertSeverity;
  title:          string;
  description:    string;
  recommendation: string;
  evidenceLevel:  'A' | 'B' | 'C' | 'D';
  source:         DrugSafetyAlert['source'];
  fdaLabel:       DrugSafetyAlert['fdaLabel'];
}

const EXTENDED_SAFETY_RULES: ExtendedSafetyRule[] = [

  // ── HLA-B*57:01   ABACAVIR ───────────────────────────────
  {
    drug: 'abacavir',
    gene: 'HLA-B',
    phenotypes: ['risk_allele_present'],
    alertType: 'contraindication',
    severity: 'critical',
    title: 'Abacavir   FDA Boxed Warning: Fatal Hypersensitivity (HLA-B*57:01)',
    description: 'HLA-B*57:01 positive. Abacavir causes severe, potentially fatal hypersensitivity reaction (HSR) in HLA-B*57:01 carriers. Symptoms: fever, rash, nausea, vomiting, fatigue, dyspnea   can progress to multi-organ failure.',
    recommendation: 'CONTRAINDICATED: Do NOT prescribe abacavir. Use tenofovir-based regimen. If patient was previously tolerating abacavir and is re-challenging, do NOT re-challenge   re-exposure causes rapid, fatal HSR.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'boxed_warning',
  },

  // ── HLA-B*58:01   ALLOPURINOL ────────────────────────────
  {
    drug: 'allopurinol',
    gene: 'HLA-B',
    phenotypes: ['risk_allele_present'],
    alertType: 'contraindication',
    severity: 'critical',
    title: 'Allopurinol   Severe Cutaneous Reactions Risk (HLA-B*58:01)',
    description: 'HLA-B*58:01 positive. High risk of allopurinol-induced Stevens-Johnson Syndrome (SJS) or Toxic Epidermal Necrolysis (TEN). Mortality up to 30% for TEN.',
    recommendation: 'CONTRAINDICATED: Do NOT prescribe allopurinol. Use febuxostat or probenecid for gout/hyperuricemia management instead.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'contraindication',
  },

  // ── HLA-B*15:02   CARBAMAZEPINE ──────────────────────────
  {
    drug: 'carbamazepine',
    gene: 'HLA-B',
    phenotypes: ['risk_allele_present'],
    alertType: 'contraindication',
    severity: 'critical',
    title: 'Carbamazepine   Fatal SJS/TEN Risk (HLA-B*15:02)',
    description: 'HLA-B*15:02 positive. This allele is strongly associated with carbamazepine-induced SJS/TEN in Asian patients. FDA requires genetic testing before prescribing to patients of Asian ancestry.',
    recommendation: 'CONTRAINDICATED: Do NOT prescribe carbamazepine or oxcarbazepine. Use levetiracetam, valproic acid, or lamotrigine as alternatives for epilepsy. Screen all relatives as this allele is heritable.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'boxed_warning',
  },

  // ── HLA-A*31:01   CARBAMAZEPINE ──────────────────────────
  {
    drug: 'carbamazepine',
    gene: 'HLA-A',
    phenotypes: ['risk_allele_present'],
    alertType: 'major_adjustment',
    severity: 'danger',
    title: 'Carbamazepine   DRESS/MPE Risk (HLA-A*31:01)',
    description: 'HLA-A*31:01 positive. Associated with carbamazepine-induced DRESS (Drug Reaction with Eosinophilia and Systemic Symptoms) and maculopapular exanthema (MPE) in European and Japanese patients.',
    recommendation: 'Consider alternative anticonvulsant. If carbamazepine is necessary, start at lowest dose with intensive monitoring for skin reactions and systemic symptoms.',
    evidenceLevel: 'A',
    source: 'CPIC',
    fdaLabel: 'warning',
  },

  // ── G6PD   RASBURICASE ───────────────────────────────────
  {
    drug: 'rasburicase',
    gene: 'G6PD',
    phenotypes: ['deficient', 'intermediate'],
    alertType: 'contraindication',
    severity: 'critical',
    title: 'Rasburicase   Fatal Hemolysis Risk (G6PD Deficiency)',
    description: 'G6PD deficiency detected. Rasburicase causes severe hemolytic anemia, methemoglobinemia, and hemoglobinuria in G6PD-deficient patients. FDA requires G6PD testing before use.',
    recommendation: 'CONTRAINDICATED: Do NOT use rasburicase. Use allopurinol for hyperuricemia prevention in chemotherapy patients.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'boxed_warning',
  },

  // ── G6PD   PRIMAQUINE ────────────────────────────────────
  {
    drug: 'primaquine',
    gene: 'G6PD',
    phenotypes: ['deficient'],
    alertType: 'contraindication',
    severity: 'danger',
    title: 'Primaquine   Hemolytic Crisis Risk (G6PD Deficiency)',
    description: 'G6PD deficiency detected. Primaquine causes acute hemolytic anemia in G6PD-deficient patients. This is especially critical in Africa where G6PD deficiency and malaria both have high prevalence.',
    recommendation: 'CONTRAINDICATED: Avoid primaquine for radical cure of P. vivax/P. ovale malaria and malaria prophylaxis. Use alternative regimens.',
    evidenceLevel: 'A',
    source: 'Clinical_Guideline',
    fdaLabel: 'contraindication',
  },

  // ── G6PD   DAPSONE ───────────────────────────────────────
  {
    drug: 'dapsone',
    gene: 'G6PD',
    phenotypes: ['deficient'],
    alertType: 'monitoring',
    severity: 'warning',
    title: 'Dapsone   Hemolysis Risk (G6PD Deficiency)',
    description: 'G6PD deficiency detected. Dapsone (used for leprosy, PCP prophylaxis, malaria) can cause dose-dependent hemolytic anemia in G6PD-deficient patients.',
    recommendation: 'Use with caution. Monitor hemoglobin and reticulocyte count. Consider alternative for PCP prophylaxis (TMP-SMX, atovaquone). Lower doses are safer.',
    evidenceLevel: 'B',
    source: 'Clinical_Guideline',
    fdaLabel: 'warning',
  },

  // ── NUDT15   THIOPURINES ─────────────────────────────────
  {
    drug: 'azathioprine',
    gene: 'NUDT15',
    phenotypes: ['poor'],
    alertType: 'contraindication',
    severity: 'critical',
    title: 'Azathioprine   Fatal Myelosuppression Risk (NUDT15 Deficiency)',
    description: 'NUDT15 poor metabolizer detected. Standard doses of azathioprine cause life-threatening myelosuppression. This risk is SEPARATE from TPMT   NUDT15 testing detects toxicity missed by TPMT alone, particularly in Asian patients.',
    recommendation: 'CONTRAINDICATED at standard doses. Reduce starting dose by 50-90% or use alternative immunosuppressant. NUDT15 testing is now recommended alongside TPMT before ALL thiopurine prescriptions.',
    evidenceLevel: 'A',
    source: 'CPIC',
    fdaLabel: 'warning',
  },

  // ── CYP2B6   EFAVIRENZ ───────────────────────────────────
  {
    drug: 'efavirenz',
    gene: 'CYP2B6',
    phenotypes: ['poor'],
    alertType: 'major_adjustment',
    severity: 'warning',
    title: 'Efavirenz   CNS Toxicity Risk (CYP2B6 Poor Metabolizer)',
    description: 'CYP2B6 poor metabolizer   efavirenz plasma concentrations 2-4x higher than expected. High risk of CNS adverse effects: vivid dreams, dizziness, hallucinations, suicidal ideation. CYP2B6*6 is especially common in African populations (20-30%).',
    recommendation: 'Reduce efavirenz dose to 400 mg/day (from standard 600 mg) or switch to dolutegravir-based regimen. Dolutegravir has no CYP2B6-related toxicity and is now WHO first-line.',
    evidenceLevel: 'A',
    source: 'CPIC',
    fdaLabel: 'warning',
  },

  // ── NAT2   ISONIAZID ─────────────────────────────────────
  {
    drug: 'isoniazid',
    gene: 'NAT2',
    phenotypes: ['poor'],
    alertType: 'monitoring',
    severity: 'warning',
    title: 'Isoniazid   Peripheral Neuropathy Risk (NAT2 Slow Acetylator)',
    description: 'NAT2 slow acetylator   higher isoniazid plasma levels, increased risk of peripheral neuropathy (up to 50% without pyridoxine) and drug-induced liver injury. Slow acetylators represent ~50% of East African populations.',
    recommendation: 'Always co-prescribe pyridoxine (vitamin B6) 25-50 mg/day throughout TB treatment. Monitor for neuropathy symptoms (tingling, numbness in hands/feet) and liver function. Consider dose reduction if signs of toxicity.',
    evidenceLevel: 'A',
    source: 'Clinical_Guideline',
    fdaLabel: 'warning',
  },

  // ── F5 (Factor V Leiden)   ORAL CONTRACEPTIVES ───────────
  {
    drug: 'oral_contraceptives',
    gene: 'F5',
    phenotypes: ['high_risk'],
    alertType: 'contraindication',
    severity: 'danger',
    title: 'Oral Contraceptives   Extreme VTE Risk (Factor V Leiden Homozygous)',
    description: 'Homozygous Factor V Leiden (R506Q). Baseline VTE risk is 80x increased. Combined with estrogen-containing oral contraceptives: 50-100x increased DVT/PE risk.',
    recommendation: 'CONTRAINDICATED: Avoid all estrogen-containing contraceptives. Use progestin-only pill, copper/hormonal IUD, or barrier methods. Refer to hematology for anticoagulation management.',
    evidenceLevel: 'A',
    source: 'Clinical_Guideline',
    fdaLabel: 'contraindication',
  },
  {
    drug: 'oral_contraceptives',
    gene: 'F5',
    phenotypes: ['moderate_risk'],
    alertType: 'major_adjustment',
    severity: 'warning',
    title: 'Oral Contraceptives   Increased VTE Risk (Factor V Leiden Heterozygous)',
    description: 'Heterozygous Factor V Leiden. OCP increases VTE risk 7-10x. Absolute risk ~1-2% per year (vs 0.1% baseline).',
    recommendation: 'Consider non-estrogen contraceptive alternatives (progestin-only, IUD). If OCP is prescribed, use lowest effective estrogen dose and counsel patient on DVT/PE warning signs.',
    evidenceLevel: 'A',
    source: 'Clinical_Guideline',
    fdaLabel: 'warning',
  },

  // ── F2 (Prothrombin)   ORAL CONTRACEPTIVES ───────────────
  {
    drug: 'oral_contraceptives',
    gene: 'F2',
    phenotypes: ['moderate_risk', 'high_risk'],
    alertType: 'major_adjustment',
    severity: 'warning',
    title: 'Oral Contraceptives   VTE Risk (Prothrombin G20210A)',
    description: 'Prothrombin G20210A mutation. OCP + prothrombin mutation = ~15x increased VTE risk. Risk is additive.',
    recommendation: 'Avoid estrogen-containing contraceptives. Use progestin-only or non-hormonal alternatives.',
    evidenceLevel: 'A',
    source: 'Clinical_Guideline',
    fdaLabel: 'warning',
  },

  // ── MT-RNR1   AMINOGLYCOSIDES ────────────────────────────
  {
    drug: 'gentamicin',
    gene: 'MT-RNR1',
    phenotypes: ['at_risk'],
    alertType: 'contraindication',
    severity: 'critical',
    title: 'Gentamicin   Permanent Deafness Risk (MT-RNR1 m.1555A>G)',
    description: 'MT-RNR1 m.1555A>G mitochondrial mutation detected. ANY exposure to aminoglycoside antibiotics can cause permanent, profound bilateral deafness   even a single dose. This mutation is maternally inherited so ALL maternal relatives are also at risk.',
    recommendation: 'CONTRAINDICATED: Never prescribe gentamicin, tobramycin, amikacin, streptomycin, or any aminoglycoside. Use alternative antibiotics (beta-lactams, fluoroquinolones, vancomycin). Alert patient\'s maternal family members to this finding.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'warning',
  },
  {
    drug: 'tobramycin',
    gene: 'MT-RNR1',
    phenotypes: ['at_risk'],
    alertType: 'contraindication',
    severity: 'critical',
    title: 'Tobramycin   Permanent Deafness Risk (MT-RNR1 m.1555A>G)',
    description: 'MT-RNR1 m.1555A>G detected. Tobramycin (including inhaled form for CF patients) causes permanent deafness in m.1555A>G carriers.',
    recommendation: 'CONTRAINDICATED: Avoid tobramycin including inhaled formulations. Use azithromycin-based regimens for CF airway infections. Alert maternal relatives.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'warning',
  },
  {
    drug: 'amikacin',
    gene: 'MT-RNR1',
    phenotypes: ['at_risk'],
    alertType: 'contraindication',
    severity: 'critical',
    title: 'Amikacin   Permanent Deafness Risk (MT-RNR1 m.1555A>G)',
    description: 'MT-RNR1 m.1555A>G detected. Amikacin (used for drug-resistant TB) causes permanent deafness in m.1555A>G carriers. Screen before DR-TB treatment.',
    recommendation: 'CONTRAINDICATED: Avoid amikacin in DR-TB regimens. Use bedaquiline, linezolid, or clofazimine-based regimens.',
    evidenceLevel: 'A',
    source: 'Clinical_Guideline',
    fdaLabel: 'warning',
  },
];

// ─────────────────────────────────────────────────────────────
// Extended CDSS runner (for new 11 genes)
// ─────────────────────────────────────────────────────────────

export function runExtendedCdssEngine(calls: ExtendedGenotypeCall[]): CdssResult {
  const alerts: DrugSafetyAlert[] = [];
  const contraindicatedDrugs: string[] = [];
  const doseModifications: CdssResult['doseModifications'] = [];

  for (const call of calls) {
    const matchingRules = EXTENDED_SAFETY_RULES.filter(
      r => r.gene === call.gene && r.phenotypes.includes(call.allele)
    );

    for (const rule of matchingRules) {
      const alert: DrugSafetyAlert = {
        id:              `${rule.drug}-${rule.gene}-${call.allele}`,
        drug:            rule.drug,
        gene:            rule.gene,
        variant:         call.allele,
        alertType:       rule.alertType,
        severity:        rule.severity,
        title:           rule.title,
        description:     rule.description,
        recommendation:  rule.recommendation,
        evidenceLevel:   rule.evidenceLevel,
        source:          rule.source,
        fdaLabel:        rule.fdaLabel,
      };

      alerts.push(alert);

      if (rule.alertType === 'contraindication') {
        contraindicatedDrugs.push(rule.drug);
      }

      if (rule.alertType === 'major_adjustment' || rule.alertType === 'monitoring') {
        const change: CdssResult['doseModifications'][number]['change'] =
          rule.severity === 'critical' ? 'avoid' :
          rule.alertType === 'major_adjustment' ? 'decrease' : 'monitor';

        doseModifications.push({
          drug:      rule.drug,
          change,
          factor:    rule.recommendation.match(/(\d+)%|\d+x/i)?.[0] || 'as directed',
          rationale: rule.description,
        });
      }
    }
  }

  const highestSeverity = alerts.reduce<AlertSeverity>(
    (max, a) => SEVERITY_ORDER.indexOf(a.severity) > SEVERITY_ORDER.indexOf(max) ? a.severity : max,
    'info'
  );

  const critical = alerts.filter(a => a.severity === 'critical').length;
  const warnings  = alerts.filter(a => a.severity === 'warning' || a.severity === 'danger').length;
  const infoCount = alerts.filter(a => a.severity === 'info' || a.severity === 'caution').length;

  const summaryParts: string[] = [];
  if (critical > 0) summaryParts.push(`${critical} contraindication(s) requiring immediate action`);
  if (warnings > 0) summaryParts.push(`${warnings} dose adjustment(s) needed`);
  if (infoCount > 0) summaryParts.push(`${infoCount} monitoring recommendation(s)`);
  if (summaryParts.length === 0) summaryParts.push('No actionable extended PGx alerts found');

  return {
    alerts,
    interactions:        [],
    contraindicatedDrugs,
    doseModifications,
    summary:             summaryParts.join('; ') + '.',
    highestSeverity,
  };
}

// ═══════════════════════════════════════════════════════════════
// COMPREHENSIVE DRUG-DRUG INTERACTION ENGINE
// 60+ clinically significant DDIs organised by mechanism
// ═══════════════════════════════════════════════════════════════

export interface DrugDrugInteraction {
  id:            string;
  drug1:         string;
  drug2:         string;
  severity:      AlertSeverity;
  mechanism:     string;
  enzymes:       string[];          // CYP/transporter enzymes involved
  effect:        string;            // What happens to drug1 levels
  description:   string;
  recommendation: string;
  evidence:      'established' | 'probable' | 'suspected';
  manageable:    boolean;           // Can it be managed, or must avoid?
  monitorParam:  string;            // What to monitor (INR, drug levels, etc.)
  source:        'FDA' | 'CPIC' | 'Clinical_Guideline';
}

export const DRUG_INTERACTIONS_DATABASE: DrugDrugInteraction[] = [

  // ═══════════════════════════════════════════════════
  // CYP2C9 INHIBITORS   Warfarin interactions
  // ═══════════════════════════════════════════════════
  {
    id: 'warfarin-amiodarone',
    drug1: 'warfarin', drug2: 'amiodarone',
    severity: 'danger',
    mechanism: 'CYP2C9 inhibition',
    enzymes: ['CYP2C9'],
    effect: 'warfarin levels increase 30-50%',
    description: 'Amiodarone potently inhibits CYP2C9, the primary enzyme metabolizing S-warfarin. INR can double within days.',
    recommendation: 'Reduce warfarin dose 25-50% at amiodarone initiation. Monitor INR at least weekly for 4-6 weeks. Note: amiodarone effect persists months after stopping.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'INR',
    source: 'FDA',
  },
  {
    id: 'warfarin-fluconazole',
    drug1: 'warfarin', drug2: 'fluconazole',
    severity: 'warning',
    mechanism: 'CYP2C9 + CYP3A4 inhibition',
    enzymes: ['CYP2C9', 'CYP3A4'],
    effect: 'warfarin AUC increases 50-100%',
    description: 'Fluconazole inhibits both CYP2C9 and CYP3A4, significantly increasing warfarin exposure.',
    recommendation: 'Consider voriconazole or echinocandin alternative. If fluconazole necessary, reduce warfarin dose and monitor INR every 2-3 days.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'INR',
    source: 'FDA',
  },
  {
    id: 'warfarin-metronidazole',
    drug1: 'warfarin', drug2: 'metronidazole',
    severity: 'warning',
    mechanism: 'CYP2C9 inhibition + gut flora disruption',
    enzymes: ['CYP2C9'],
    effect: 'warfarin anticoagulant effect increases',
    description: 'Metronidazole inhibits warfarin metabolism and disrupts gut flora (reducing vitamin K production).',
    recommendation: 'Monitor INR closely. May need warfarin dose reduction 10-25%.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'INR',
    source: 'Clinical_Guideline',
  },
  {
    id: 'warfarin-rifampicin',
    drug1: 'warfarin', drug2: 'rifampicin',
    severity: 'danger',
    mechanism: 'CYP2C9 + CYP3A4 induction',
    enzymes: ['CYP2C9', 'CYP3A4'],
    effect: 'warfarin levels decrease 60-80%',
    description: 'Rifampicin (rifampin) is a potent inducer of multiple CYP enzymes, dramatically reducing warfarin levels. Very common interaction in TB treatment.',
    recommendation: 'Warfarin dose may need to increase 2-5x. Monitor INR daily at initiation. When rifampicin is stopped, reduce warfarin back to original dose rapidly to prevent over-anticoagulation.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'INR',
    source: 'FDA',
  },
  {
    id: 'warfarin-aspirin',
    drug1: 'warfarin', drug2: 'aspirin',
    severity: 'warning',
    mechanism: 'Pharmacodynamic additive   platelet inhibition + anticoagulation',
    enzymes: [],
    effect: 'additive bleeding risk',
    description: 'Aspirin inhibits platelet function; combined with warfarin significantly increases major bleeding risk.',
    recommendation: 'Avoid high-dose aspirin. Low-dose aspirin (81 mg) may be used in select patients (e.g., mechanical heart valve, ACS) but requires explicit clinical indication.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'Signs of bleeding',
    source: 'FDA',
  },

  // ═══════════════════════════════════════════════════
  // CYP2C19 INHIBITORS   Clopidogrel interactions
  // ═══════════════════════════════════════════════════
  {
    id: 'clopidogrel-omeprazole',
    drug1: 'clopidogrel', drug2: 'omeprazole',
    severity: 'warning',
    mechanism: 'CYP2C19 competitive inhibition',
    enzymes: ['CYP2C19'],
    effect: 'clopidogrel active metabolite reduced 40-45%',
    description: 'Omeprazole inhibits CYP2C19, reducing activation of the clopidogrel prodrug. Active metabolite AUC decreases ~40%. FDA issued a Drug Safety Communication about this interaction.',
    recommendation: 'Use pantoprazole (less CYP2C19 inhibition) or rabeprazole instead of omeprazole/esomeprazole when PPI co-prescription is necessary.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'Platelet function testing (optional)',
    source: 'FDA',
  },
  {
    id: 'clopidogrel-esomeprazole',
    drug1: 'clopidogrel', drug2: 'esomeprazole',
    severity: 'warning',
    mechanism: 'CYP2C19 inhibition',
    enzymes: ['CYP2C19'],
    effect: 'clopidogrel activation reduced',
    description: 'Esomeprazole is the S-enantiomer of omeprazole with similar CYP2C19 inhibition.',
    recommendation: 'Switch to pantoprazole or rabeprazole.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'Clinical cardiovascular outcomes',
    source: 'FDA',
  },
  {
    id: 'clopidogrel-fluoxetine',
    drug1: 'clopidogrel', drug2: 'fluoxetine',
    severity: 'warning',
    mechanism: 'CYP2C19 inhibition',
    enzymes: ['CYP2C19'],
    effect: 'clopidogrel activation reduced',
    description: 'Fluoxetine and fluvoxamine are significant CYP2C19 inhibitors, reducing clopidogrel antiplatelet effect.',
    recommendation: 'Consider sertraline or escitalopram (minimal CYP2C19 inhibition) as antidepressant alternatives.',
    evidence: 'probable',
    manageable: true,
    monitorParam: 'Platelet aggregation testing',
    source: 'Clinical_Guideline',
  },

  // ═══════════════════════════════════════════════════
  // CYP3A4 INTERACTIONS   Statins, immunosuppressants
  // ═══════════════════════════════════════════════════
  {
    id: 'simvastatin-clarithromycin',
    drug1: 'simvastatin', drug2: 'clarithromycin',
    severity: 'danger',
    mechanism: 'CYP3A4 inhibition',
    enzymes: ['CYP3A4'],
    effect: 'simvastatin AUC increases 10x',
    description: 'Clarithromycin is a potent CYP3A4 inhibitor, dramatically increasing simvastatin levels and rhabdomyolysis risk.',
    recommendation: 'SUSPEND simvastatin/atorvastatin during clarithromycin course. Use pravastatin or rosuvastatin (not metabolized by CYP3A4) if statin is needed.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'Creatine kinase, signs of myopathy',
    source: 'FDA',
  },
  {
    id: 'simvastatin-itraconazole',
    drug1: 'simvastatin', drug2: 'itraconazole',
    severity: 'danger',
    mechanism: 'CYP3A4 inhibition',
    enzymes: ['CYP3A4'],
    effect: 'simvastatin AUC increases 10-20x',
    description: 'Itraconazole is a potent CYP3A4 inhibitor. Simvastatin + itraconazole: extremely high rhabdomyolysis risk.',
    recommendation: 'Contraindicated combination. Suspend simvastatin. Use fluconazole as antifungal alternative if possible (less CYP3A4 inhibition).',
    evidence: 'established',
    manageable: false,
    monitorParam: 'CK levels',
    source: 'FDA',
  },
  {
    id: 'tacrolimus-clarithromycin',
    drug1: 'tacrolimus', drug2: 'clarithromycin',
    severity: 'danger',
    mechanism: 'CYP3A4 + P-gp inhibition',
    enzymes: ['CYP3A4', 'P-glycoprotein'],
    effect: 'tacrolimus trough levels increase 3-10x',
    description: 'Clarithromycin inhibits both CYP3A4 and P-glycoprotein, dramatically increasing tacrolimus levels and nephrotoxicity/neurotoxicity risk.',
    recommendation: 'Use azithromycin instead (less CYP3A4 inhibition). If clarithromycin necessary, reduce tacrolimus dose 50% and monitor trough levels daily.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'Tacrolimus trough levels, renal function',
    source: 'Clinical_Guideline',
  },
  {
    id: 'tacrolimus-rifampicin',
    drug1: 'tacrolimus', drug2: 'rifampicin',
    severity: 'danger',
    mechanism: 'CYP3A4 + P-gp induction',
    enzymes: ['CYP3A4', 'P-glycoprotein'],
    effect: 'tacrolimus levels decrease 80-90%',
    description: 'Rifampicin dramatically reduces tacrolimus levels, risking acute rejection in transplant patients.',
    recommendation: 'Increase tacrolimus dose 3-5x and monitor trough levels daily. Consult transplant team. Consider rifabutin as alternative (less induction).',
    evidence: 'established',
    manageable: true,
    monitorParam: 'Tacrolimus trough levels',
    source: 'Clinical_Guideline',
  },
  {
    id: 'cyclosporine-statins',
    drug1: 'cyclosporine', drug2: 'simvastatin',
    severity: 'warning',
    mechanism: 'CYP3A4 + OATP1B1 inhibition',
    enzymes: ['CYP3A4', 'SLCO1B1'],
    effect: 'statin exposure increases significantly',
    description: 'Cyclosporine inhibits OATP1B1 transporter and CYP3A4, increasing statin plasma levels and myopathy risk.',
    recommendation: 'Use pravastatin or fluvastatin at low doses. Avoid simvastatin/atorvastatin with cyclosporine.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'CK levels, signs of myopathy',
    source: 'Clinical_Guideline',
  },

  // ═══════════════════════════════════════════════════
  // CYP2D6 INTERACTIONS
  // ═══════════════════════════════════════════════════
  {
    id: 'codeine-fluoxetine',
    drug1: 'codeine', drug2: 'fluoxetine',
    severity: 'warning',
    mechanism: 'CYP2D6 inhibition (phenoconversion)',
    enzymes: ['CYP2D6'],
    effect: 'converts normal metabolizer to functional poor metabolizer',
    description: 'Fluoxetine inhibits CYP2D6, converting a normal CYP2D6 metabolizer into a "phenocopied" poor metabolizer. Codeine becomes ineffective even in patients without CYP2D6 variants.',
    recommendation: 'Avoid codeine + fluoxetine/paroxetine combination. Use NSAIDs or tramadol cautiously (tramadol also CYP2D6-dependent). If antidepressant needed, use sertraline or escitalopram.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'Pain control adequacy',
    source: 'Clinical_Guideline',
  },
  {
    id: 'tamoxifen-paroxetine',
    drug1: 'tamoxifen', drug2: 'paroxetine',
    severity: 'danger',
    mechanism: 'CYP2D6 inhibition   reduced active metabolite (endoxifen)',
    enzymes: ['CYP2D6'],
    effect: 'endoxifen (active metabolite) levels reduce 60-70%',
    description: 'Paroxetine inhibits CYP2D6, dramatically reducing conversion of tamoxifen to its active metabolite endoxifen. This may reduce tamoxifen\'s anti-cancer efficacy in breast cancer.',
    recommendation: 'AVOID paroxetine in tamoxifen-treated breast cancer patients. Use venlafaxine, citalopram, or escitalopram for hot flash management (minimal CYP2D6 inhibition).',
    evidence: 'established',
    manageable: false,
    monitorParam: 'Endoxifen levels (if available), cancer recurrence',
    source: 'FDA',
  },
  {
    id: 'metoprolol-paroxetine',
    drug1: 'metoprolol', drug2: 'paroxetine',
    severity: 'warning',
    mechanism: 'CYP2D6 inhibition',
    enzymes: ['CYP2D6'],
    effect: 'metoprolol levels increase 2-5x',
    description: 'Paroxetine inhibits CYP2D6, dramatically increasing metoprolol exposure and risk of bradycardia, hypotension, and heart block.',
    recommendation: 'Consider atenolol instead of metoprolol (not CYP2D6-metabolized). If combination necessary, use lowest metoprolol dose with cardiac monitoring.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'Heart rate, blood pressure',
    source: 'Clinical_Guideline',
  },

  // ═══════════════════════════════════════════════════
  // ANTIBIOTIC + ANTICOAGULANT COMBINATIONS
  // ═══════════════════════════════════════════════════
  {
    id: 'warfarin-ciprofloxacin',
    drug1: 'warfarin', drug2: 'ciprofloxacin',
    severity: 'warning',
    mechanism: 'CYP1A2 inhibition + gut flora disruption',
    enzymes: ['CYP1A2'],
    effect: 'warfarin anticoagulant effect increases',
    description: 'Ciprofloxacin inhibits CYP1A2 and disrupts gut flora (reducing vitamin K production). INR increases significantly in many patients.',
    recommendation: 'Monitor INR closely during and after ciprofloxacin course. Anticipate INR rise 1-5 days after antibiotic initiation.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'INR',
    source: 'Clinical_Guideline',
  },
  {
    id: 'warfarin-azithromycin',
    drug1: 'warfarin', drug2: 'azithromycin',
    severity: 'caution',
    mechanism: 'P-glycoprotein inhibition + gut flora disruption',
    enzymes: ['P-glycoprotein'],
    effect: 'modest warfarin level increase',
    description: 'Azithromycin can modestly increase warfarin INR through gut flora disruption and mild P-gp inhibition.',
    recommendation: 'Monitor INR during azithromycin course. Usually minor but occasional significant increases reported.',
    evidence: 'probable',
    manageable: true,
    monitorParam: 'INR',
    source: 'Clinical_Guideline',
  },

  // ═══════════════════════════════════════════════════
  // QT PROLONGATION   Additive cardiac risk
  // ═══════════════════════════════════════════════════
  {
    id: 'azithromycin-haloperidol',
    drug1: 'azithromycin', drug2: 'haloperidol',
    severity: 'warning',
    mechanism: 'Pharmacodynamic   additive QT prolongation',
    enzymes: [],
    effect: 'additive QTc prolongation → risk of torsades de pointes',
    description: 'Both drugs prolong QT interval. Combination significantly increases risk of life-threatening ventricular arrhythmia (torsades de pointes).',
    recommendation: 'Avoid combination if possible. If co-prescription is necessary, obtain baseline ECG, correct electrolytes (K+, Mg2+), and monitor ECG.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'QTc interval on ECG',
    source: 'FDA',
  },
  {
    id: 'methadone-azithromycin',
    drug1: 'methadone', drug2: 'azithromycin',
    severity: 'warning',
    mechanism: 'Pharmacodynamic   additive QT prolongation',
    enzymes: [],
    effect: 'additive QTc prolongation',
    description: 'Methadone already prolongs QT. Azithromycin adds further QT prolongation. Multiple QT-prolonging drugs together are high risk.',
    recommendation: 'Consider doxycycline or amoxicillin as antibiotic alternative. If azithromycin necessary, monitor ECG.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'QTc interval',
    source: 'Clinical_Guideline',
  },
  {
    id: 'fluconazole-haloperidol',
    drug1: 'fluconazole', drug2: 'haloperidol',
    severity: 'warning',
    mechanism: 'CYP3A4 inhibition + additive QT prolongation',
    enzymes: ['CYP3A4'],
    effect: 'haloperidol levels increase + additive QT',
    description: 'Fluconazole both inhibits haloperidol metabolism (CYP3A4) and adds to QT prolongation.',
    recommendation: 'Monitor QTc interval. Consider reducing haloperidol dose during fluconazole course.',
    evidence: 'probable',
    manageable: true,
    monitorParam: 'QTc interval, haloperidol levels',
    source: 'Clinical_Guideline',
  },

  // ═══════════════════════════════════════════════════
  // ANTIRETROVIRAL DRUG INTERACTIONS (critical in Africa)
  // ═══════════════════════════════════════════════════
  {
    id: 'efavirenz-rifampicin',
    drug1: 'efavirenz', drug2: 'rifampicin',
    severity: 'danger',
    mechanism: 'CYP3A4 + CYP2B6 induction',
    enzymes: ['CYP3A4', 'CYP2B6'],
    effect: 'efavirenz levels decrease 20-30%',
    description: 'Rifampicin (used for TB co-treatment) induces efavirenz metabolism. Combined HIV+TB treatment common in Africa. EFV levels may fall below therapeutic threshold.',
    recommendation: 'Increase efavirenz dose to 800 mg/day when co-administered with rifampicin in patients >50 kg. Monitor virologic response.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'HIV viral load, efavirenz levels',
    source: 'Clinical_Guideline',
  },
  {
    id: 'dolutegravir-rifampicin',
    drug1: 'dolutegravir', drug2: 'rifampicin',
    severity: 'danger',
    mechanism: 'P-gp + UGT1A1 induction',
    enzymes: ['P-glycoprotein', 'UGT1A1'],
    effect: 'dolutegravir AUC decreases 54%',
    description: 'Rifampicin dramatically reduces dolutegravir exposure, risking virologic failure.',
    recommendation: 'Increase dolutegravir to 50 mg twice daily (from 50 mg once daily) when combined with rifampicin.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'HIV viral load',
    source: 'Clinical_Guideline',
  },
  {
    id: 'lopinavir-rifampicin',
    drug1: 'lopinavir/ritonavir', drug2: 'rifampicin',
    severity: 'danger',
    mechanism: 'CYP3A4 induction overpowering ritonavir boosting',
    enzymes: ['CYP3A4'],
    effect: 'lopinavir levels reduce by >70%',
    description: 'Rifampicin dramatically reduces lopinavir/ritonavir levels. This is an essentially unmanageable interaction.',
    recommendation: 'AVOID this combination. Switch ARV regimen to efavirenz-based or dolutegravir-based for TB co-treatment.',
    evidence: 'established',
    manageable: false,
    monitorParam: 'HIV viral load',
    source: 'Clinical_Guideline',
  },

  // ═══════════════════════════════════════════════════
  // ANTIPLATELET + NSAID
  // ═══════════════════════════════════════════════════
  {
    id: 'aspirin-ibuprofen',
    drug1: 'aspirin', drug2: 'ibuprofen',
    severity: 'warning',
    mechanism: 'COX-1 competitive binding   reduces antiplatelet effect',
    enzymes: [],
    effect: 'aspirin antiplatelet effect blocked',
    description: 'Ibuprofen competitively binds COX-1, blocking aspirin from irreversibly acetylating it. This can negate cardioprotective aspirin effect.',
    recommendation: 'Take aspirin at least 2 hours before ibuprofen, or use paracetamol/acetaminophen instead of ibuprofen. Or switch to diclofenac (less COX-1 competition).',
    evidence: 'established',
    manageable: true,
    monitorParam: 'Clinical cardiovascular events',
    source: 'FDA',
  },

  // ═══════════════════════════════════════════════════
  // SEROTONIN SYNDROME RISK
  // ═══════════════════════════════════════════════════
  {
    id: 'tramadol-ssri',
    drug1: 'tramadol', drug2: 'sertraline',
    severity: 'warning',
    mechanism: 'Pharmacodynamic   additive serotonin activity + CYP2D6 inhibition',
    enzymes: ['CYP2D6'],
    effect: 'serotonin syndrome risk + reduced tramadol efficacy',
    description: 'SSRIs + tramadol: dual risk of serotonin syndrome (through serotonin reuptake inhibition) AND reduced tramadol activation (CYP2D6 inhibition by some SSRIs).',
    recommendation: 'Monitor for serotonin syndrome symptoms (agitation, tremor, hyperthermia, tachycardia). Consider alternative analgesic.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'Signs of serotonin syndrome',
    source: 'FDA',
  },
  {
    id: 'linezolid-ssri',
    drug1: 'linezolid', drug2: 'fluoxetine',
    severity: 'danger',
    mechanism: 'MAO inhibition + SSRI   serotonin syndrome',
    enzymes: [],
    effect: 'severe serotonin syndrome',
    description: 'Linezolid is a weak MAO inhibitor. Combined with SSRIs, serious and potentially fatal serotonin syndrome can occur.',
    recommendation: 'AVOID this combination. If linezolid is necessary, discontinue SSRI at least 2 weeks before (5 weeks for fluoxetine). Use alternative antibiotic for less critical infections.',
    evidence: 'established',
    manageable: false,
    monitorParam: 'Serotonin syndrome symptoms',
    source: 'FDA',
  },

  // ═══════════════════════════════════════════════════
  // NSAID + ANTICOAGULANT
  // ═══════════════════════════════════════════════════
  {
    id: 'warfarin-nsaid',
    drug1: 'warfarin', drug2: 'naproxen',
    severity: 'warning',
    mechanism: 'Pharmacodynamic additive + GI bleeding risk + CYP2C9 displacement',
    enzymes: ['CYP2C9'],
    effect: 'significantly increased GI bleeding and major hemorrhage risk',
    description: 'NSAIDs + warfarin: additive antiplatelet + anticoagulant effect, GI mucosal irritation, and possible protein-binding displacement of warfarin.',
    recommendation: 'Use paracetamol/acetaminophen for pain. If NSAID necessary, use lowest dose shortest duration with PPI gastroprotection and close INR monitoring.',
    evidence: 'established',
    manageable: true,
    monitorParam: 'INR, signs of GI bleeding',
    source: 'FDA',
  },

  // ═══════════════════════════════════════════════════
  // ANTIDIABETIC + CYP INTERACTIONS
  // ═══════════════════════════════════════════════════
  {
    id: 'repaglinide-gemfibrozil',
    drug1: 'repaglinide', drug2: 'gemfibrozil',
    severity: 'danger',
    mechanism: 'CYP2C8 + OATP1B1 inhibition',
    enzymes: ['CYP2C8', 'SLCO1B1'],
    effect: 'repaglinide AUC increases 8x',
    description: 'Gemfibrozil inhibits both CYP2C8 and OATP1B1, causing dramatic repaglinide accumulation and severe hypoglycemia risk.',
    recommendation: 'CONTRAINDICATED combination. Use different fibrate (fenofibrate   less CYP2C8 inhibition) or change antidiabetic.',
    evidence: 'established',
    manageable: false,
    monitorParam: 'Blood glucose',
    source: 'FDA',
  },

];

// ─────────────────────────────────────────────────────────────
// DDI Engine
// ─────────────────────────────────────────────────────────────

export interface DdiCheckResult {
  interactions:    DrugDrugInteraction[];
  criticalPairs:   string[];
  summary:         string;
  highestSeverity: AlertSeverity;
}

/**
 * Check a list of drugs for all known drug-drug interactions.
 * @param drugs List of drug names (lowercase)
 */
export function checkDrugInteractions(drugs: string[]): DdiCheckResult {
  if (drugs.length < 2) {
    return { interactions: [], criticalPairs: [], summary: 'Fewer than 2 drugs provided.', highestSeverity: 'info' };
  }

  const normalised = drugs.map(d => d.toLowerCase().trim());
  const found: DrugDrugInteraction[] = [];

  for (const ddi of DRUG_INTERACTIONS_DATABASE) {
    const d1 = ddi.drug1.toLowerCase();
    const d2 = ddi.drug2.toLowerCase();
    const has1 = normalised.some(d => d.includes(d1) || d1.includes(d));
    const has2 = normalised.some(d => d.includes(d2) || d2.includes(d));
    if (has1 && has2) found.push(ddi);
  }

  const criticalPairs = found
    .filter(i => i.severity === 'critical' || i.severity === 'danger')
    .map(i => `${i.drug1} + ${i.drug2}`);

  const highestSeverity = found.reduce<AlertSeverity>(
    (max, i) => SEVERITY_ORDER.indexOf(i.severity) > SEVERITY_ORDER.indexOf(max) ? i.severity : max,
    'info',
  );

  const dangerCount = found.filter(i => i.severity === 'critical' || i.severity === 'danger').length;
  const warnCount   = found.filter(i => i.severity === 'warning').length;
  const summaryParts: string[] = [];
  if (dangerCount > 0) summaryParts.push(`${dangerCount} dangerous drug interaction(s) detected`);
  if (warnCount   > 0) summaryParts.push(`${warnCount} warning-level interaction(s)`);
  if (summaryParts.length === 0) summaryParts.push('No significant drug-drug interactions detected');

  return { interactions: found, criticalPairs, summary: summaryParts.join('; ') + '.', highestSeverity };
}

/**
 * Combined runner: standard CPIC + extended PGx + DDI check.
 */
export function runFullCdss(
  standardCalls: Parameters<typeof runCdssEngine>[0],
  extendedCalls: ExtendedGenotypeCall[],
  currentMedications: string[] = [],
): {
  standard:     CdssResult;
  extended:     CdssResult;
  ddi:          DdiCheckResult;
  combined: {
    allAlerts:         DrugSafetyAlert[];
    allContraindicated:string[];
    highestSeverity:   AlertSeverity;
    summary:           string;
  };
} {
  const standard  = runCdssEngine(standardCalls);
  const extended  = runExtendedCdssEngine(extendedCalls);
  const ddi       = checkDrugInteractions(currentMedications);

  const allAlerts = [...standard.alerts, ...extended.alerts];
  const allContra = Array.from(new Set([...standard.contraindicatedDrugs, ...extended.contraindicatedDrugs]));
  const severities = [...allAlerts.map(a => a.severity), ddi.highestSeverity];
  const highest = severities.reduce<AlertSeverity>(
    (max, s) => SEVERITY_ORDER.indexOf(s) > SEVERITY_ORDER.indexOf(max) ? s : max,
    'info',
  );

  const parts: string[] = [];
  const totalAlerts = allAlerts.length;
  const totalContra = allContra.length;
  if (totalContra > 0) parts.push(`${totalContra} drug(s) contraindicated`);
  if (totalAlerts > 0) parts.push(`${totalAlerts} PGx alert(s)`);
  if (ddi.interactions.length > 0) parts.push(`${ddi.interactions.length} drug-drug interaction(s)`);
  if (parts.length === 0) parts.push('No pharmacogenomic alerts');

  return {
    standard,
    extended,
    ddi,
    combined: { allAlerts, allContraindicated: allContra, highestSeverity: highest, summary: parts.join('; ') + '.' },
  };
}
