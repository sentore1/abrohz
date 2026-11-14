/**
 * CDSS (Clinical Decision Support System) Rules Engine
 * Deterministic drug safety rules — not LLM-based.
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
  // ── Codeine in CYP2D6 ultrarapid — FDA boxed warning ─────
  {
    drug: 'codeine',
    gene: 'CYP2D6',
    phenotypes: ['ultrarapid'],
    alertType: 'contraindication',
    severity: 'critical',
    title: 'Codeine — FDA Boxed Warning: Risk of Fatal Overdose',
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
    title: 'Codeine — Ineffective in Poor Metabolizers',
    description: 'CYP2D6 poor metabolizers cannot convert codeine to morphine, resulting in inadequate pain relief.',
    recommendation: 'Avoid codeine. Use non-opioid analgesics or morphine/oxycodone at standard doses.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'warning',
  },

  // ── Fluorouracil/capecitabine in DPYD poor — FDA boxed warning
  {
    drug: 'fluorouracil',
    gene: 'DPYD',
    phenotypes: ['poor'],
    alertType: 'contraindication',
    severity: 'critical',
    title: '5-Fluorouracil — FDA Warning: Severe Toxicity Risk',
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
    title: 'Capecitabine — FDA Warning: Severe Toxicity Risk',
    description: 'DPYD poor metabolizers have severely reduced DPD activity. Capecitabine converts to 5-FU in vivo.',
    recommendation: 'CONTRAINDICATED: Avoid capecitabine. If treatment necessary, reduce dose by 75-100%.',
    evidenceLevel: 'A',
    source: 'FDA',
    fdaLabel: 'boxed_warning',
  },

  // ── Clopidogrel in CYP2C19 poor — FDA warning ────────────
  {
    drug: 'clopidogrel',
    gene: 'CYP2C19',
    phenotypes: ['poor'],
    alertType: 'major_adjustment',
    severity: 'danger',
    title: 'Clopidogrel — Reduced Efficacy in Poor Metabolizers',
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
    title: 'Warfarin — Dose Reduction Required',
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
    title: 'Tacrolimus — Dose Increase Required for CYP3A5 Expressors',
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
    title: 'Irinotecan — Dose Reduction for UGT1A1 Poor Metabolizers',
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
    title: 'Azathioprine — Severe Myelosuppression Risk',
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
    title: '6-Mercaptopurine — Severe Myelosuppression Risk',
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
    title: 'Simvastatin — Increased Myopathy Risk',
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
// Engine — main entry point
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
