/**
 * PGx Report Generator
 * Creates structured, human-readable pharmacogenomics reports.
 *
 * Produces:
 *   - Per-gene summary cards (phenotype + affected drugs + clinical action)
 *   - Critical alert summary (FDA boxed warnings first)
 *   - Drug-drug interaction table
 *   - Overall PGx profile headline
 *   - PDF-ready text blocks
 *   - JSON export for FHIR/EHR integration
 */

import type { GenotypeCall, CpicRecommendation, ExtendedGenotypeCall, ExtendedCpicRecommendation } from './cpic-engine';
import type { DrugSafetyAlert, DrugDrugInteraction, CdssResult } from './cdss-engine';
import { getPhenotype, getAllCpicRecommendations, getExtendedCpicRecommendations } from './cpic-engine';
import { runCdssEngine, runExtendedCdssEngine, checkDrugInteractions } from './cdss-engine';
import { PGX_STANDARD_GENES } from './pgx-genotype-mapper';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export type ActionLevel = 'contraindicated' | 'major' | 'minor' | 'normal' | 'informational';
export type ReportStatus = 'critical' | 'actionable' | 'normal' | 'unknown';

/** One card per gene   the core unit of the PGx report */
export interface GeneCard {
  gene:               string;
  geneName:           string;         // Full gene name
  diplotype:          string;         // e.g. "*1/*4" or "deficient"
  phenotype:          string;         // e.g. "Poor Metabolizer" (human-readable)
  activityScore:      number | null;  // null for HLA/G6PD/etc.
  reportStatus:       ReportStatus;
  actionLevel:        ActionLevel;

  // Drugs affected
  safeToUse:          string[];       // No adjustment needed
  useWithCaution:     string[];       // Dose adjustment or monitoring
  avoid:              string[];       // Contraindicated
  alternatives:       string[];       // Suggested alternatives

  // Clinical narrative
  headline:           string;         // 1-line clinical summary
  clinicalNote:       string;         // Detailed explanation
  recommendations:    string[];       // Actionable bullet points

  // Evidence
  evidenceLevel:      string;
  guidelineRef:       string;
  population:         string;         // Which populations are most affected

  // QC / call confidence
  callConfidence?:    'high' | 'reduced';
  qcFlags?:           string[];       // e.g. ['structural_variants_not_assessed']
}

/** Complete PGx report structure */
export interface PgxReport {
  reportId:           string;
  generatedAt:        string;

  // Headlines
  overallStatus:      ReportStatus;
  headline:           string;
  criticalFindings:   string[];

  // Gene cards
  geneCards:          GeneCard[];
  genesWithNoFindings:string[];       // Genes tested but no actionable variants
  uncoveredGenes:     string[];       // Standard PGx genes NOT assessed (no rsID present)   true no-calls

  // Alerts
  criticalAlerts:     DrugSafetyAlert[];   // FDA boxed warnings first
  warningAlerts:      DrugSafetyAlert[];
  infoAlerts:         DrugSafetyAlert[];

  // Drug interactions
  drugInteractions:   DrugDrugInteraction[];
  criticalInteractions:string[];

  // Statistics
  stats: {
    totalGenesAnalysed:    number;
    genesWithFindings:     number;
    genesNotAssessed:      number;      // No rsID present   true no-calls
    contraindicatedDrugs:  number;
    dosingAdjustments:     number;
    drugInteractions:      number;
  };

  // Disclaimer
  disclaimer:         string;
}

// ─────────────────────────────────────────────────────────────
// Gene metadata
// ─────────────────────────────────────────────────────────────

const GENE_METADATA: Record<string, {
  fullName:    string;
  function:    string;
  population:  string;
  keyDrugs:    string[];
}> = {
  CYP2D6:   { fullName: 'Cytochrome P450 2D6', function: 'Metabolizes ~25% of all prescribed drugs', population: '5-10% Europeans are poor metabolizers; CYP2D6*17 common in Africa', keyDrugs: ['codeine','tramadol','tamoxifen','metoprolol','antidepressants'] },
  CYP2C19:  { fullName: 'Cytochrome P450 2C19', function: 'Metabolizes clopidogrel, PPIs, antidepressants', population: '15-20% East Asians are poor metabolizers; *17 ultrarapid common', keyDrugs: ['clopidogrel','omeprazole','escitalopram','voriconazole'] },
  CYP2C9:   { fullName: 'Cytochrome P450 2C9', function: 'Primary warfarin metabolizer', population: 'CYP2C9*2/*3 common in Europeans; *5/*6 in Africans', keyDrugs: ['warfarin','phenytoin','NSAIDs','sulfonylureas'] },
  CYP3A5:   { fullName: 'Cytochrome P450 3A5', function: 'Major tacrolimus metabolizer', population: '70-80% Africans express CYP3A5 (*1 carriers); only 10-15% Europeans', keyDrugs: ['tacrolimus','cyclosporine'] },
  DPYD:     { fullName: 'Dihydropyrimidine Dehydrogenase', function: 'Metabolizes fluoropyrimidine chemotherapy drugs', population: '3-8% Europeans have decreased function; rare in other populations', keyDrugs: ['fluorouracil','capecitabine','tegafur'] },
  TPMT:     { fullName: 'Thiopurine S-Methyltransferase', function: 'Metabolizes thiopurine drugs', population: '1 in 300 is TPMT-deficient (all populations)', keyDrugs: ['azathioprine','mercaptopurine','thioguanine'] },
  SLCO1B1:  { fullName: 'Solute Carrier Organic Anion Transporter 1B1', function: 'Hepatic uptake of statins', population: 'SLCO1B1*5 common in Europeans and Asians (15-20%)', keyDrugs: ['simvastatin','atorvastatin','rosuvastatin'] },
  UGT1A1:   { fullName: 'UDP-Glucuronosyltransferase 1A1', function: 'Glucuronidation of irinotecan active metabolite', population: '*28 (TA7) in 30-40% of all populations; *6 in 20% of Asians', keyDrugs: ['irinotecan','belinostat','pazopanib'] },
  'HLA-B':  { fullName: 'Human Leukocyte Antigen B', function: 'Immune recognition   determines drug hypersensitivity reactions', population: '*57:01 in 5-8% Europeans; *58:01 in 6-8% Han Chinese; *15:02 in 8-12% SE Asians', keyDrugs: ['abacavir','allopurinol','carbamazepine','oxcarbazepine'] },
  'HLA-A':  { fullName: 'Human Leukocyte Antigen A', function: 'Immune recognition', population: '*31:01 in 2-5% Europeans/Japanese', keyDrugs: ['carbamazepine'] },
  G6PD:     { fullName: 'Glucose-6-Phosphate Dehydrogenase', function: 'Protects red blood cells from oxidative stress', population: '10-25% of sub-Saharan African males; 2-7% Mediterranean; highest global prevalence of any enzyme deficiency', keyDrugs: ['rasburicase','primaquine','dapsone','nitrofurantoin','chloroquine'] },
  NUDT15:   { fullName: 'Nudix Hydrolase 15', function: 'Metabolizes thiopurine active metabolites', population: '10-20% East Asians carry *3; rare in Europeans   complementary to TPMT', keyDrugs: ['azathioprine','mercaptopurine','thioguanine'] },
  CYP2B6:   { fullName: 'Cytochrome P450 2B6', function: 'Metabolizes efavirenz (HIV), bupropion, methadone', population: 'CYP2B6*6 in 20-30% Africans   highest burden of efavirenz toxicity worldwide', keyDrugs: ['efavirenz','bupropion','methadone','cyclophosphamide'] },
  NAT2:     { fullName: 'N-Acetyltransferase 2', function: 'Acetylates isoniazid, hydralazine, sulfonamides', population: '50-60% East Africans are slow acetylators; 50-60% Europeans slow', keyDrugs: ['isoniazid','hydralazine','procainamide','sulfamethoxazole'] },
  CYP2A6:   { fullName: 'Cytochrome P450 2A6', function: 'Nicotine metabolism', population: 'CYP2A6*4 deletion in 10-20% East Asians; *17 in Africans', keyDrugs: ['nicotine','varenicline','tegafur'] },
  F5:       { fullName: 'Coagulation Factor V (Leiden variant)', function: 'Clotting cascade regulation', population: 'Factor V Leiden in 5-8% Europeans; rare in Asian/African', keyDrugs: ['oral_contraceptives','hormone_replacement_therapy','tamoxifen'] },
  F2:       { fullName: 'Coagulation Factor II (Prothrombin)', function: 'Prothrombin clotting', population: 'G20210A in 2-3% Europeans; rare elsewhere', keyDrugs: ['oral_contraceptives','hormone_replacement_therapy'] },
  IFNL3:    { fullName: 'Interferon Lambda 3 (IL28B)', function: 'Interferon signalling   predicts HCV treatment response', population: 'IL28B CC genotype most common in East Asians (~90%) vs Europeans (~55%)', keyDrugs: ['peginterferon_alpha','ribavirin'] },
  'MT-RNR1':{ fullName: 'Mitochondrial 12S Ribosomal RNA', function: 'Mitochondrial protein synthesis', population: 'm.1555A>G in ~1 in 500 people (all ancestries)   maternally inherited', keyDrugs: ['gentamicin','tobramycin','amikacin','streptomycin'] },
  VKORC1:   { fullName: 'Vitamin K Epoxide Reductase Complex 1', function: 'Warfarin target enzyme', population: '-1639G>A in 40% Europeans; >90% East Asians   explains lower warfarin doses in Asians', keyDrugs: ['warfarin','acenocoumarol','phenprocoumon'] },
  CYP1A2:   { fullName: 'Cytochrome P450 1A2', function: 'Caffeine, clozapine, theophylline metabolism', population: '*1F induced by smoking; common inducible variant', keyDrugs: ['caffeine','clozapine','theophylline','tacrine'] },
};

// ─────────────────────────────────────────────────────────────
// Phenotype humanizer
// ─────────────────────────────────────────────────────────────

function humanizePhenotype(gene: string, phenotype: string): string {
  const map: Record<string, Record<string, string>> = {
    CYP2D6:  { ultrarapid: 'Ultrarapid Metabolizer', rapid: 'Rapid Metabolizer', normal: 'Normal Metabolizer', intermediate: 'Intermediate Metabolizer', poor: 'Poor Metabolizer' },
    CYP2C19: { ultrarapid: 'Ultrarapid Metabolizer', normal: 'Normal Metabolizer', intermediate: 'Intermediate Metabolizer', poor: 'Poor Metabolizer' },
    CYP2C9:  { normal: 'Normal Metabolizer', intermediate: 'Intermediate Metabolizer', poor: 'Poor Metabolizer' },
    CYP3A5:  { normal: 'CYP3A5 Expressor (Normal)', intermediate: 'Partial Expressor', poor: 'Non-Expressor' },
    DPYD:    { normal: 'Normal DPD Activity', intermediate: 'Intermediate DPD Activity', poor: 'DPD Deficient' },
    TPMT:    { normal: 'Normal TPMT Activity', intermediate: 'Intermediate TPMT Activity', poor: 'TPMT Deficient' },
    NUDT15:  { normal: 'Normal NUDT15 Activity', intermediate: 'Intermediate NUDT15', poor: 'NUDT15 Deficient' },
    CYP2B6:  { normal: 'Normal Metabolizer', intermediate: 'Intermediate Metabolizer', poor: 'Poor Metabolizer' },
    NAT2:    { normal: 'Rapid Acetylator', intermediate: 'Intermediate Acetylator', poor: 'Slow Acetylator' },
    G6PD:    { normal: 'Normal G6PD Activity', intermediate: 'Intermediate G6PD (Partial Deficiency)', deficient: 'G6PD Deficient' },
    'HLA-B': { risk_allele_present: 'Risk Allele Detected', normal: 'No HLA-B Risk Alleles Detected' },
    'HLA-A': { risk_allele_present: 'Risk Allele Detected', normal: 'No HLA-A Risk Alleles Detected' },
    F5:      { high_risk: 'Homozygous Factor V Leiden', moderate_risk: 'Heterozygous Factor V Leiden', normal: 'No Factor V Leiden' },
    F2:      { high_risk: 'Homozygous Prothrombin G20210A', moderate_risk: 'Heterozygous Prothrombin G20210A', normal: 'No Prothrombin Mutation' },
    IFNL3:   { favorable_response: 'Favorable IFN Response (CC)', intermediate_response: 'Intermediate IFN Response (CT)', poor_response: 'Unfavorable IFN Response (TT)' },
    'MT-RNR1':{ at_risk: 'Aminoglycoside Deafness Risk (m.1555A>G)', normal: 'No MT-RNR1 Mutation Detected' },
    SLCO1B1: { normal: 'Normal Statin Transporter', intermediate: 'Decreased Statin Transporter', poor: 'Low Statin Transporter Activity' },
    UGT1A1:  { normal: 'Normal UGT1A1 Activity', intermediate: 'Decreased Glucuronidation (Gilbert Trait)', poor: 'Severely Reduced Glucuronidation' },
    VKORC1:  { sensitive: 'Warfarin Sensitive (Low Dose Required)', normal: 'Normal Warfarin Sensitivity' },
  };
  return map[gene]?.[phenotype] ?? `${phenotype.charAt(0).toUpperCase()}${phenotype.slice(1).replace(/_/g, ' ')}`;
}

// ─────────────────────────────────────────────────────────────
// Gene card builder
// ─────────────────────────────────────────────────────────────

function buildGeneCard(
  gene: string,
  diplotype: string,
  phenotype: string,
  activityScore: number | null,
  recs: Array<CpicRecommendation | ExtendedCpicRecommendation>,
  alerts: DrugSafetyAlert[],
  qcFlags?: string[],
  callConfidence?: 'high' | 'reduced',
): GeneCard {
  const meta = GENE_METADATA[gene] || {
    fullName:   gene,
    function:   '',
    population: '',
    keyDrugs:   [],
  };

  const avoid:          string[] = [];
  const useWithCaution: string[] = [];
  const safeToUse:      string[] = [];
  const alternatives:   string[] = [];

  for (const rec of recs) {
    const drug = rec.drug;
    if (rec.classification === 'contraindicated' || rec.doseAdjustment === 'avoid') {
      if (!avoid.includes(drug)) avoid.push(drug);
    } else if (rec.classification === 'actionable' || rec.doseAdjustment === 'decrease' || rec.doseAdjustment === 'increase' || rec.doseAdjustment === 'monitor' || rec.doseAdjustment === 'alternative') {
      if (!useWithCaution.includes(drug)) useWithCaution.push(drug);
    } else if (rec.classification === 'normal' && rec.doseAdjustment === 'none') {
      if (!safeToUse.includes(drug)) safeToUse.push(drug);
    }

    // Extract alternatives from recommendation text
    const altMatch = rec.recommendation.match(/use\s+(.+?)\s+(instead|as alternative)/i);
    if (altMatch) {
      const alt = altMatch[1].split(/[,/]/).map(s => s.trim()).filter(Boolean);
      alternatives.push(...alt.filter(a => !alternatives.includes(a)));
    }
  }

  // Add severity-based flags from CDSS alerts
  const geneAlerts = alerts.filter(a => a.gene === gene);
  for (const alert of geneAlerts) {
    if (alert.severity === 'critical' || alert.severity === 'danger') {
      if (!avoid.includes(alert.drug)) avoid.push(alert.drug);
    }
  }

  // Determine action level and status
  let actionLevel: ActionLevel = 'normal';
  let reportStatus: ReportStatus = 'normal';

  if (avoid.length > 0 || geneAlerts.some(a => a.severity === 'critical')) {
    actionLevel  = 'contraindicated';
    reportStatus = 'critical';
  } else if (useWithCaution.length > 0 || geneAlerts.some(a => a.severity === 'warning' || a.severity === 'danger')) {
    actionLevel  = 'major';
    reportStatus = 'actionable';
  } else if (safeToUse.length > 0) {
    actionLevel  = 'normal';
    reportStatus = 'normal';
  } else {
    actionLevel  = 'informational';
    reportStatus = 'unknown';
  }

  // Build headline
  const humanPhenotype = humanizePhenotype(gene, phenotype);
  let headline = `${gene}: ${humanPhenotype}`;
  if (avoid.length > 0) {
    headline += `   ${avoid.length} drug(s) contraindicated (${avoid.slice(0, 2).join(', ')}${avoid.length > 2 ? '...' : ''})`;
  } else if (useWithCaution.length > 0) {
    headline += `   dose adjustment needed for ${useWithCaution.length} drug(s)`;
  }

  // Build clinical note
  let clinicalNote = meta.function ? `${meta.fullName}: ${meta.function}.` : '';
  if (meta.population) clinicalNote += ` Most clinically significant in: ${meta.population}.`;

  // Surface QC caveats honestly. Without copy-number data, CYP2D6 cannot be
  // fully typed   a "Normal" call may hide a *5 deletion or duplication.
  if (qcFlags?.includes('structural_variants_not_assessed')) {
    clinicalNote +=
      ' ⚠ Data-quality caveat: structural variants (whole-gene deletion *5 and duplications/CNV) were not assessed for this gene. A "Normal" result should be interpreted with caution and may warrant confirmatory testing.';
  }

  // Build recommendations
  const recommendations: string[] = [];
  if (avoid.length > 0) {
    recommendations.push(`⚠️ AVOID: ${avoid.join(', ')}`);
  }
  if (useWithCaution.length > 0) {
    recommendations.push(`⚡ DOSE ADJUSTMENT: ${useWithCaution.join(', ')}`);
  }
  if (alternatives.length > 0) {
    recommendations.push(`✓ ALTERNATIVES: ${Array.from(new Set(alternatives)).slice(0, 3).join(', ')}`);
  }
  if (safeToUse.length > 0 && recommendations.length === 0) {
    recommendations.push(`✓ Standard dosing appropriate for tested drugs`);
  }

  // Evidence level and guideline ref
  const topRec = recs.find(r => r.classification !== 'normal') || recs[0];
  const evidenceLevel = topRec?.evidenceLevel || 'C';
  const guidelineRef  = topRec?.guidelineRef  || 'CPIC';

  return {
    gene,
    geneName:        meta.fullName,
    diplotype,
    phenotype:       humanPhenotype,
    activityScore,
    reportStatus,
    actionLevel,
    safeToUse,
    useWithCaution,
    avoid,
    alternatives:    Array.from(new Set(alternatives)),
    headline,
    clinicalNote,
    recommendations,
    evidenceLevel,
    guidelineRef,
    population:      meta.population,
    callConfidence,
    qcFlags,
  };
}

// ─────────────────────────────────────────────────────────────
// Main report generator
// ─────────────────────────────────────────────────────────────

export interface PgxReportInput {
  standardCalls:    GenotypeCall[];
  extendedCalls:    ExtendedGenotypeCall[];
  currentMeds?:     string[];           // Current medications for DDI check
  patientId?:       string;
}

/**
 * Generate a complete PGx report from genotype calls.
 */
export function generatePgxReport(input: PgxReportInput): PgxReport {
  const reportId   = `PGX-${Date.now()}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
  const now        = new Date().toISOString();

  // Run all engines
  const standardResult  = runCdssEngine(input.standardCalls);
  const extendedResult  = runExtendedCdssEngine(input.extendedCalls);
  const ddiResult       = checkDrugInteractions(input.currentMeds || []);

  const allAlerts = [...standardResult.alerts, ...extendedResult.alerts];
  const stdRecs   = getAllCpicRecommendations(input.standardCalls);
  const extRecs   = getExtendedCpicRecommendations(input.extendedCalls);

  // ── Build gene cards ────────────────────────────────────────

  const geneCards: GeneCard[] = [];
  const genesWithNoFindings: string[] = [];
  const coveredGenes = new Set<string>();

  // Standard genes (CYP2D6, CYP2C19, CYP2C9, CYP3A5, DPYD, TPMT, SLCO1B1, UGT1A1)
  for (const call of input.standardCalls) {
    if (coveredGenes.has(call.gene)) continue;
    coveredGenes.add(call.gene);

    const { calculateActivityScore } = require('./cpic-engine');
    const score     = calculateActivityScore(call);
    const phenotype = getPhenotype(call);
    const recs      = stdRecs.filter(r => r.gene === call.gene);
    const alerts    = allAlerts.filter(a => a.gene === call.gene);

    if (recs.length > 0 || alerts.length > 0) {
      geneCards.push(buildGeneCard(call.gene, call.diplotype, phenotype, score >= 0 ? score : null, recs, alerts, call.qcFlags, call.callConfidence));
    } else {
      genesWithNoFindings.push(call.gene);
    }
  }

  // Extended genes (HLA-B, G6PD, NUDT15, CYP2B6, NAT2, etc.)
  for (const call of input.extendedCalls) {
    if (coveredGenes.has(`${call.gene}:${call.allele}`)) continue;
    coveredGenes.add(`${call.gene}:${call.allele}`);

    const recs   = extRecs.filter(r => r.gene === call.gene);
    const alerts = allAlerts.filter(a => a.gene === call.gene);

    if (recs.length > 0 || alerts.length > 0) {
      geneCards.push(buildGeneCard(call.gene, call.allele, call.allele, null, recs, alerts));
    } else {
      genesWithNoFindings.push(call.gene);
    }
  }

  // Sort gene cards: critical first, then actionable, then normal
  const statusOrder: Record<ReportStatus, number> = { critical: 0, actionable: 1, normal: 2, unknown: 3 };
  geneCards.sort((a, b) => (statusOrder[a.reportStatus] ?? 3) - (statusOrder[b.reportStatus] ?? 3));

  // ── Classify alerts ────────────────────────────────────────

  const criticalAlerts = allAlerts.filter(a => a.severity === 'critical' || a.severity === 'danger');
  const warningAlerts  = allAlerts.filter(a => a.severity === 'warning');
  const infoAlerts     = allAlerts.filter(a => a.severity === 'info' || a.severity === 'caution');

  // ── Overall status ─────────────────────────────────────────

  let overallStatus: ReportStatus = 'normal';
  if (criticalAlerts.length > 0 || ddiResult.criticalPairs.length > 0) {
    overallStatus = 'critical';
  } else if (warningAlerts.length > 0 || ddiResult.interactions.some(i => i.severity === 'warning')) {
    overallStatus = 'actionable';
  } else if (geneCards.length === 0) {
    overallStatus = 'unknown';
  }

  // ── Critical findings summary ──────────────────────────────

  const criticalFindings: string[] = [];
  for (const alert of criticalAlerts) {
    criticalFindings.push(`${alert.title}: ${alert.recommendation.substring(0, 120)}...`);
  }
  for (const pair of ddiResult.criticalPairs) {
    criticalFindings.push(`DRUG INTERACTION: ${pair}   potentially dangerous combination`);
  }

  // ── Headline ───────────────────────────────────────────────

  const totalContra    = Array.from(new Set([...standardResult.contraindicatedDrugs, ...extendedResult.contraindicatedDrugs])).length;
  const totalDosing    = [...standardResult.doseModifications, ...extendedResult.doseModifications].length;
  const totalDdi       = ddiResult.interactions.length;
  const genesProcessed = input.standardCalls.length + input.extendedCalls.length;

  let headline: string;
  if (criticalAlerts.length > 0) {
    const genes = Array.from(new Set(criticalAlerts.map(a => a.gene)));
    headline = `⚠️ CRITICAL: ${criticalAlerts.length} drug contraindication(s) identified (${genes.join(', ')}). Immediate clinical review required.`;
  } else if (warningAlerts.length > 0) {
    headline = `${warningAlerts.length} dose adjustment(s) recommended based on your pharmacogenomic profile across ${geneCards.length} genes.`;
  } else if (totalDdi > 0) {
    headline = `No PGx drug contraindications. ${totalDdi} drug-drug interaction(s) identified   review current medications.`;
  } else {
    headline = `PGx profile complete. ${genesProcessed} genes analysed. No actionable pharmacogenomic findings.`;
  }

  // Standard PGx genes with NO rsID present in the sample   true no-calls.
  const coveredStandardGenes = new Set(input.standardCalls.map((c) => c.gene));
  const uncoveredGenes = PGX_STANDARD_GENES.filter((g) => !coveredStandardGenes.has(g));

  return {
    reportId,
    generatedAt: now,
    overallStatus,
    headline,
    criticalFindings,
    geneCards,
    genesWithNoFindings: Array.from(new Set(genesWithNoFindings)),
    uncoveredGenes,
    criticalAlerts,
    warningAlerts,
    infoAlerts,
    drugInteractions:    ddiResult.interactions,
    criticalInteractions:ddiResult.criticalPairs,    stats: {
      totalGenesAnalysed:    genesProcessed,
      genesWithFindings:     geneCards.length,
      genesNotAssessed:      uncoveredGenes.length,
      contraindicatedDrugs:  totalContra,
      dosingAdjustments:     totalDosing,
      drugInteractions:      totalDdi,
    },
    disclaimer: 'This pharmacogenomics report is generated from genetic variant data and published clinical guidelines (CPIC, FDA). It is for informational purposes only and does not constitute medical advice. All prescribing decisions must be made by a licensed healthcare provider with full knowledge of the patient\'s clinical context. Genetic variants not covered by this analysis may also affect drug response.',
  };
}

// ─────────────────────────────────────────────────────────────
// PDF text renderer
// ─────────────────────────────────────────────────────────────

/**
 * Convert a PGx report to structured text blocks for PDF generation.
 */
export function pgxReportToPdfBlocks(report: PgxReport): Array<{
  type:    'heading' | 'subheading' | 'body' | 'alert' | 'table' | 'divider';
  level?:  'critical' | 'warning' | 'info' | 'normal';
  text?:   string;
  rows?:   string[][];
  headers?:string[];
}> {
  type Block = {
    type:    'heading' | 'subheading' | 'body' | 'alert' | 'table' | 'divider';
    level?:  'critical' | 'warning' | 'info' | 'normal';
    text?:   string;
    rows?:   string[][];
    headers?:string[];
  };
  const blocks: Block[] = [];

  // Report header
  blocks.push({ type: 'heading', text: '4-DNA Pharmacogenomics (PGx) Report' });
  blocks.push({ type: 'body', text: `Report ID: ${report.reportId} | Generated: ${new Date(report.generatedAt).toLocaleDateString()}` });
  blocks.push({ type: 'divider' });

  // Headline
  const headlineLevel: Block['level'] = report.overallStatus === 'critical' ? 'critical' : report.overallStatus === 'actionable' ? 'warning' : 'normal';
  blocks.push({ type: 'alert', level: headlineLevel, text: report.headline });

  // Critical findings
  if (report.criticalFindings.length > 0) {
    blocks.push({ type: 'subheading', text: '🚨 Critical Findings   Immediate Action Required' });
    for (const finding of report.criticalFindings) {
      blocks.push({ type: 'alert', level: 'critical', text: finding });
    }
    blocks.push({ type: 'divider' });
  }

  // Gene summary table
  if (report.geneCards.length > 0) {
    blocks.push({ type: 'subheading', text: 'Pharmacogenomic Profile Summary' });
    blocks.push({
      type: 'table',
      headers: ['Gene', 'Phenotype', 'Diplotype', 'Action Required', 'Avoid', 'Adjust Dose'],
      rows: report.geneCards.map(g => [
        g.gene,
        g.phenotype,
        g.diplotype,
        g.actionLevel === 'contraindicated' ? '⚠️ Contraindicated' :
        g.actionLevel === 'major' ? '⚡ Dose Adjustment' : '✓ Standard Dose',
        g.avoid.join(', ') || ' ',
        g.useWithCaution.join(', ') || ' ',
      ]),
    });
    blocks.push({ type: 'divider' });
  }

  // Per-gene detail
  blocks.push({ type: 'subheading', text: 'Gene-by-Gene Analysis' });
  for (const card of report.geneCards) {
    const cardLevel: Block['level'] = card.reportStatus === 'critical' ? 'critical' : card.reportStatus === 'actionable' ? 'warning' : 'normal';
    blocks.push({ type: 'alert', level: cardLevel, text: card.headline });
    if (card.clinicalNote) {
      blocks.push({ type: 'body', text: card.clinicalNote });
    }
    for (const rec of card.recommendations) {
      blocks.push({ type: 'body', text: `  ${rec}` });
    }
    if (card.guidelineRef) {
      blocks.push({ type: 'body', text: `  Guideline: ${card.guidelineRef} (Evidence Level ${card.evidenceLevel})` });
    }
  }

  // Drug interactions
  if (report.drugInteractions.length > 0) {
    blocks.push({ type: 'divider' });
    blocks.push({ type: 'subheading', text: 'Drug-Drug Interactions' });
    blocks.push({
      type: 'table',
      headers: ['Drug 1', 'Drug 2', 'Severity', 'Mechanism', 'Recommendation'],
      rows: report.drugInteractions.map(i => [
        i.drug1, i.drug2,
        i.severity.toUpperCase(),
        i.mechanism,
        i.recommendation.substring(0, 80) + (i.recommendation.length > 80 ? '...' : ''),
      ]),
    });
  }

  // Stats
  blocks.push({ type: 'divider' });
  blocks.push({ type: 'subheading', text: 'Analysis Statistics' });
  blocks.push({
    type: 'table',
    headers: ['Metric', 'Value'],
    rows: [
      ['Genes Analysed',         String(report.stats.totalGenesAnalysed)],
      ['Genes with Findings',    String(report.stats.genesWithFindings)],
      ['Contraindicated Drugs',  String(report.stats.contraindicatedDrugs)],
      ['Dose Adjustments',       String(report.stats.dosingAdjustments)],
      ['Drug Interactions',      String(report.stats.drugInteractions)],
    ],
  });

  // Disclaimer
  blocks.push({ type: 'divider' });
  blocks.push({ type: 'body', text: report.disclaimer });

  return blocks;
}

// ─────────────────────────────────────────────────────────────
// FHIR-ready JSON export
// ─────────────────────────────────────────────────────────────

/**
 * Export PGx report as a structured JSON object ready for FHIR mapping.
 */
export function pgxReportToFhirJson(report: PgxReport, patientId: string): object {
  return {
    resourceType: 'Bundle',
    type:         'collection',
    id:           report.reportId,
    timestamp:    report.generatedAt,
    meta: {
      profile: ['http://hl7.org/fhir/uv/genomics-reporting/StructureDefinition/genomics-report'],
    },
    entry: [
      {
        resource: {
          resourceType: 'DiagnosticReport',
          id:           report.reportId,
          status:       'final',
          code: {
            coding: [{ system: 'http://loinc.org', code: '81247-9', display: 'Pharmacogenomics report' }],
          },
          subject: { reference: `Patient/${patientId}` },
          issued:  report.generatedAt,
          conclusion: report.headline,
          result: report.geneCards.map((_, i) => ({ reference: `Observation/${report.reportId}-gene-${i}` })),
        },
      },
      ...report.geneCards.map((card, i) => ({
        resource: {
          resourceType: 'Observation',
          id:           `${report.reportId}-gene-${i}`,
          status:       'final',
          category: [{
            coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'laboratory' }],
          }],
          code: {
            coding: [{ system: 'http://loinc.org', code: '79716-7', display: 'Pharmacogenomics' }],
            text: `${card.gene} Pharmacogenomics`,
          },
          subject: { reference: `Patient/${patientId}` },
          valueString: card.phenotype,
          interpretation: [{
            coding: [{
              system:  'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation',
              code:    card.reportStatus === 'critical' ? 'A' : card.reportStatus === 'actionable' ? 'S' : 'N',
              display: card.reportStatus === 'critical' ? 'Abnormal' : card.reportStatus === 'actionable' ? 'Susceptible' : 'Normal',
            }],
          }],
          component: [
            { code: { text: 'Diplotype' },      valueString: card.diplotype },
            { code: { text: 'Gene' },            valueString: card.gene },
            { code: { text: 'Avoid' },           valueString: card.avoid.join(', ')          || 'None' },
            { code: { text: 'Use with caution' },valueString: card.useWithCaution.join(', ') || 'None' },
            { code: { text: 'Recommendation' },  valueString: card.recommendations.join('; ') },
          ],
          note: [{ text: card.clinicalNote }],
        },
      })),
    ],
  };
}
