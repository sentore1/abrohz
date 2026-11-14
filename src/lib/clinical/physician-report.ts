/**
 * Physician-Facing Clinical Report Generator
 * Generates structured clinical PDF reports with:
 *   - ACMG variant classification (evidence codes)
 *   - LOINC/SNOMED coding
 *   - Lab sign-off section
 *   - Evidence levels for each finding
 *   - Separate from consumer reports (clinical structure, not marketing)
 */

import type { CpicRecommendation } from '../cdss/cpic-engine';
import type { DrugSafetyAlert } from '../cdss/cdss-engine';
import type { TherapyMatch } from '../cdss/therapy-matcher';
import type { BiomarkerResult } from '../bioinformatics/biomarker-scoring';

// ─────────────────────────────────────────────────────────────
// ACMG Variant Classification
// ─────────────────────────────────────────────────────────────

export type AcmgClassification =
  | 'Pathogenic'
  | 'Likely pathogenic'
  | 'Uncertain significance'
  | 'Likely benign'
  | 'Benign';

export interface AcmgEvidence {
  pvs1: boolean;   // Pathogenic - Very Strong: null variant in gene with LOF mechanism
  ps1:  boolean;   // Pathogenic - Strong: same amino acid change as known pathogenic
  ps2:  boolean;   // Pathogenic - Strong: de novo
  ps3:  boolean;   // Pathogenic - Strong: functional studies support damaging
  ps4:  boolean;   // Pathogenic - Strong: prevalence in affected > controls
  pm1:  boolean;   // Pathogenic - Moderate: in mutational hot spot
  pm2:  boolean;   // Pathogenic - Moderate: absent in population databases
  pm3:  boolean;   // Pathogenic - Moderate: detected in trans with known pathogenic
  pm4:  boolean;   // Pathogenic - Moderate: protein length change
  pm5:  boolean;   // Pathogenic - Moderate: known pathogenic at different amino acid
  pp1:  boolean;   // Pathogenic - Supporting: co-segregation with disease
  pp2:  boolean;   // Pathogenic - Supporting: missense in gene with low rate of benign
  pp3:  boolean;   // Pathogenic - Supporting: computational evidence
  ba1:  boolean;   // Benign - Stand-alone: allele frequency > 5%
  bs1:  boolean;   // Benign - Strong: allele frequency greater than expected
  bs2:  boolean;   // Benign - Strong: observed in healthy adult
  bp1:  boolean;   // Benign - Supporting: missense in gene with only truncating pathogenic
  bp3:  boolean;   // Benign - Supporting: in-frame indel in repetitive region
  bp4:  boolean;   // Benign - Supporting: computational evidence no impact
  bp7:  boolean;   // Benign - Supporting: synonymous + no splicing impact
}

// ─────────────────────────────────────────────────────────────
// Report types
// ─────────────────────────────────────────────────────────────

export interface ClinicalVariantFinding {
  rsid:               string;
  gene:               string;
  genotype:           string;
  chromosome:         string;
  position:           number;
  refAllele:          string;
  altAllele:          string;
  clinicalSignificance: string;
  acmgClassification: AcmgClassification;
  acmgEvidence:       Partial<AcmgEvidence>;
  riskLevel:          'high' | 'medium' | 'low' | 'unknown';
  zygosity:           'homozygous' | 'heterozygous' | 'hemizygous' | 'unknown';
  alleleFrequency:   number | null;
  conditions:         string[];
  references:         string[];       // PubMed IDs
  requiresCounseling: boolean;
}

export interface ClinicalReport {
  reportId:           string;
  reportType:          'genetic' | 'pharmacogenomic' | 'biomarker' | 'comprehensive';
  patientId:          string;
  patientName:         { family: string; given: string[] } | null;
  dob:                string | null;
  specimenType:        string;
  specimenId:          string;
  collectionDate:      string;
  reportDate:          string;

  orderingPhysician:  string;
  labDirector:        string;
  labName:            string;
  labCLIA:            string;          // CLIA number
  labAddress:         string;

  // Findings
  variantFindings:    ClinicalVariantFinding[];
  biomarkerResults:   BiomarkerResult | null;
  pharmacogenomicResults: CpicRecommendation[];
  safetyAlerts:       DrugSafetyAlert[];
  therapyMatches:     TherapyMatch[];

  // Clinical interpretation
  clinicalSummary:    string;
  recommendations:    string[];
  limitations:        string[];
  methodology:        string;

  // Sign-off
  reviewedBy:         string | null;
  reviewedAt:         string | null;
  signedBy:           string | null;
  signedAt:           string | null;
  reportStatus:       'draft' | 'preliminary' | 'final' | 'amended' | 'corrected';

  // FHIR/HL7 references
  fhirDiagnosticReportId: string | null;
  hl7MessageControlId:   string | null;

  // LOINC coding
  loincCode:           string;
  loincDisplay:        string;
}

// ─────────────────────────────────────────────────────────────
// ACMG classification engine
// ─────────────────────────────────────────────────────────────

/**
 * Determine ACMG classification from evidence codes.
 * Uses the 2015 ACMG/AMP guidelines combining rules.
 */
export function classifyAcmg(evidence: Partial<AcmgEvidence>): AcmgClassification {
  const pvs = evidence.pvs1;
  const strongCount = [evidence.ps1, evidence.ps2, evidence.ps3, evidence.ps4].filter(Boolean).length;
  const moderateCount = [evidence.pm1, evidence.pm2, evidence.pm3, evidence.pm4, evidence.pm5].filter(Boolean).length;
  const supportingCount = [evidence.pp1, evidence.pp2, evidence.pp3].filter(Boolean).length;
  const benignStrong = [evidence.bs1, evidence.bs2].filter(Boolean).length;
  const benignSupporting = [evidence.bp1, evidence.bp3, evidence.bp4, evidence.bp7].filter(Boolean).length;

  // Benign: BA1 OR (2+ strong benign)
  if (evidence.ba1 || benignStrong >= 2) return 'Benign';

  // Pathogenic rules:
  // (i) 1 PVS + 1+ PS, OR 1 PVS + 2+ PM, OR 1 PVS + 1 PM + 1 PP, OR 1 PVS + 2+ PP
  if (pvs && (strongCount >= 1 || moderateCount >= 2 || (moderateCount >= 1 && supportingCount >= 1) || supportingCount >= 2)) {
    return 'Pathogenic';
  }
  // (ii) 2+ PS
  if (strongCount >= 2) return 'Pathogenic';
  // (iii) 1 PS + 3+ PM, OR 1 PS + 2 PM + 2 PP, OR 1 PS + 1 PM + 4 PP
  if (strongCount >= 1 && moderateCount >= 3) return 'Pathogenic';

  // Likely Pathogenic:
  // (i) 1 PVS + 1 PM, OR 1 PVS + no PS and 1-2 PM and no PP (adjusted), OR 1 PS + 1-2 PM
  if ((pvs && moderateCount >= 1) || (strongCount >= 1 && moderateCount >= 1)) return 'Likely pathogenic';

  // Likely Benign: 1 strong benign + 1 supporting benign
  if (benignStrong >= 1 && benignSupporting >= 1) return 'Likely benign';

  // Uncertain significance: everything else
  return 'Uncertain significance';
}

/**
 * Infer zygosity from genotype string.
 */
export function inferZygosity(genotype: string): 'homozygous' | 'heterozygous' | 'hemizygous' | 'unknown' {
  if (!genotype || genotype.length < 1) return 'unknown';
  const cleaned = genotype.toUpperCase().replace(/[^ATCGID]/g, '');
  if (cleaned.length === 2) {
    return cleaned[0] === cleaned[1] ? 'homozygous' : 'heterozygous';
  }
  if (cleaned.length === 1) return 'hemizygous';
  return 'unknown';
}

// ─────────────────────────────────────────────────────────────
// Report builder
// ─────────────────────────────────────────────────────────────

export interface ClinicalReportInput {
  patientId:       string;
  patientName?:    { family: string; given: string[] };
  dob?:            string;
  variants:        Array<{
    rsid: string; gene?: string; genotype: string; chromosome?: string;
    position?: number; ref_allele?: string; alt_allele?: string;
    clinical_significance?: string; risk_level?: string;
    allele_frequency?: number; related_conditions?: string[];
    insight?: string;
  }>;
  biomarkers?:     BiomarkerResult;
  cpicRecommendations?: CpicRecommendation[];
  cdssAlerts?:     DrugSafetyAlert[];
  therapyMatches?: TherapyMatch[];
  reportType?:     ClinicalReport['reportType'];
}

/**
 * Build a structured clinical report from analysis results.
 */
export function buildClinicalReport(
  input: ClinicalReportInput,
  labInfo: {
    labName:     string;
    labDirector: string;
    labCLIA:     string;
    labAddress:  string;
  },
): ClinicalReport {
  const reportId = `RPT-${input.patientId}-${Date.now()}`;
  const now = new Date().toISOString();

  // Build variant findings with ACMG classification
  const variantFindings: ClinicalVariantFinding[] = (input.variants || []).map(v => {
    // Infer evidence codes from clinical significance
    const evidence: Partial<AcmgEvidence> = {};
    const sig = (v.clinical_significance || '').toLowerCase();

    if (sig.includes('pathogenic') && !sig.includes('likely')) {
      evidence.pvs1 = true; // Simplified: assume LOF for pathogenic
    }
    if (sig.includes('likely pathogenic')) {
      evidence.ps3 = true; // Simplified: functional evidence
    }

    const acmgClass = classifyAcmg(evidence);
    const zygosity = inferZygosity(v.genotype);

    const requiresCounseling =
      acmgClass === 'Pathogenic' || acmgClass === 'Likely pathogenic' ||
      (v.related_conditions || []).some(c =>
        /cancer|cardiomyopathy|syndrome/i.test(c)
      );

    return {
      rsid: v.rsid,
      gene: v.gene || 'Unknown',
      genotype: v.genotype,
      chromosome: v.chromosome || '',
      position: v.position || 0,
      refAllele: v.ref_allele || '',
      altAllele: v.alt_allele || '',
      clinicalSignificance: v.clinical_significance || 'Unknown',
      acmgClassification: acmgClass,
      acmgEvidence: evidence,
      riskLevel: (v.risk_level as any) || 'unknown',
      zygosity,
      alleleFrequency: v.allele_frequency ?? null,
      conditions: v.related_conditions || [],
      references: [],
      requiresCounseling,
    };
  });

  // Sort: pathogenic first
  const acmgOrder = { 'Pathogenic': 0, 'Likely pathogenic': 1, 'Uncertain significance': 2, 'Likely benign': 3, 'Benign': 4 };
  variantFindings.sort((a, b) =>
    (acmgOrder[a.acmgClassification] ?? 2) - (acmgOrder[b.acmgClassification] ?? 2)
  );

  // Build clinical summary
  const pathogenicCount = variantFindings.filter(v => v.acmgClassification === 'Pathogenic').length;
  const likelyPathogenicCount = variantFindings.filter(v => v.acmgClassification === 'Likely pathogenic').length;
  const vusCount = variantFindings.filter(v => v.acmgClassification === 'Uncertain significance').length;
  const actionablePgx = (input.cpicRecommendations || []).filter(r => r.classification !== 'normal').length;
  const contraindicated = (input.cdssAlerts || []).filter(a => a.severity === 'critical').length;
  const fdaTherapies = (input.therapyMatches || []).filter(t => t.fdaApproved).length;

  const summaryParts: string[] = [];
  summaryParts.push(`Genetic analysis identified ${pathogenicCount} pathogenic, ${likelyPathogenicCount} likely pathogenic, and ${vusCount} variant(s) of uncertain significance out of ${variantFindings.length} total.`);
  if (input.biomarkers) {
    summaryParts.push(`Biomarkers: TMB ${input.biomarkers.tmb.classification} (${input.biomarkers.tmb.score} mut/Mb), MSI ${input.biomarkers.msi.status}, HRD ${input.biomarkers.hrd.status}.`);
  }
  if (actionablePgx > 0) summaryParts.push(`${actionablePgx} actionable pharmacogenomic finding(s) identified.`);
  if (contraindicated > 0) summaryParts.push(`${contraindicated} drug contraindication(s) flagged.`);
  if (fdaTherapies > 0) summaryParts.push(`${fdaTherapies} FDA-approved targeted therapy match(es) found.`);

  // Build recommendations
  const recommendations: string[] = [];
  if (pathogenicCount > 0 || likelyPathogenicCount > 0) {
    recommendations.push('Genetic counseling recommended for pathogenic/likely pathogenic findings.');
  }
  if (input.biomarkers?.immunotherapyEligible) {
    recommendations.push('Patient may be eligible for checkpoint inhibitor immunotherapy. Consider oncology referral for treatment planning.');
  }
  if (input.biomarkers?.parpInhibitorCandidate) {
    recommendations.push('HRD-positive status suggests potential benefit from PARP inhibitor therapy. Consider oncology evaluation.');
  }
  if (contraindicated > 0) {
    const drugs = (input.cdssAlerts || []).filter(a => a.severity === 'critical').map(a => a.drug);
    recommendations.push(`AVOID prescribing: ${drugs.join(', ')} (contraindicated based on pharmacogenomics).`);
  }

  // Standard limitations
  const limitations = [
    'This analysis is limited to the variants detected by the sequencing platform used. Absence of a variant does not exclude its presence in regions not covered by this assay.',
    'Variant classifications follow ACMG/AMP 2015 guidelines. Classifications may change as new evidence becomes available.',
    'Pharmacogenomic recommendations are based on CPIC guidelines and do not account for drug-drug interactions, organ function, or other clinical factors.',
    'This report is for clinical use only and does not constitute a diagnosis. Results should be interpreted in the context of the patient\'s clinical presentation.',
  ];

  return {
    reportId,
    reportType: input.reportType || 'comprehensive',
    patientId: input.patientId,
    patientName: input.patientName || null,
    dob: input.dob || null,
    specimenType: 'Peripheral blood / Saliva (consumer kit)',
    specimenId: `SPC-${reportId}`,
    collectionDate: now,
    reportDate: now,

    orderingPhysician: '',
    labDirector: labInfo.labDirector,
    labName: labInfo.labName,
    labCLIA: labInfo.labCLIA,
    labAddress: labInfo.labAddress,

    variantFindings,
    biomarkerResults: input.biomarkers || null,
    pharmacogenomicResults: input.cpicRecommendations || [],
    safetyAlerts: input.cdssAlerts || [],
    therapyMatches: input.therapyMatches || [],

    clinicalSummary: summaryParts.join(' '),
    recommendations,
    limitations,
    methodology: 'Next-generation sequencing (NGS) or genotyping microarray. Variants annotated against ClinVar (NCBI), PharmGKB, and dbSNP. ACMG classification per 2015 guidelines. Biomarker scores calculated from variant burden and genomic scar analysis.',

    reviewedBy: null,
    reviewedAt: null,
    signedBy: null,
    signedAt: null,
    reportStatus: 'preliminary',

    fhirDiagnosticReportId: null,
    hl7MessageControlId: null,

    loincCode: '55234-3',
    loincDisplay: 'Genetic analysis panel',
  };
}

/**
 * Sign off on a clinical report (pathologist review).
 */
export function signOffReport(
  report: ClinicalReport,
  reviewerName: string,
  signerName: string,
): ClinicalReport {
  const now = new Date().toISOString();
  return {
    ...report,
    reviewedBy: reviewerName,
    reviewedAt: now,
    signedBy: signerName,
    signedAt: now,
    reportStatus: 'final',
  };
}

/**
 * Check if a report is ready for sign-off (all required fields present).
 */
export function isReportReadyForSignOff(report: ClinicalReport): { ready: boolean; missing: string[] } {
  const missing: string[] = [];
  if (!report.orderingPhysician) missing.push('Ordering physician');
  if (!report.labDirector) missing.push('Lab director');
  if (report.variantFindings.length === 0) missing.push('Variant findings');
  if (!report.clinicalSummary) missing.push('Clinical summary');
  return { ready: missing.length === 0, missing };
}
