/**
 * FHIR R4 Resource Mapper
 * Converts 4-DNA analysis results into FHIR-compliant resources for EHR integration.
 *
 * Resources generated:
 *   - DiagnosticReport  (the overall genetic test report)
 *   - Observation       (individual variant findings + biomarkers)
 *   - MolecularSequence (raw sequence/variant data)
 *
 * Coding systems used:
 *   - LOINC    (Logical Observation Identifiers Names and Codes)
 *   - SNOMED CT (clinical terminology)
 *   - HGNC     (gene symbols)
 *   - ClinVar   (clinical significance)
 */

import type { CpicRecommendation } from '../cdss/cpic-engine';
import type { DrugSafetyAlert } from '../cdss/cdss-engine';
import type { TherapyMatch } from '../cdss/therapy-matcher';
import type { BiomarkerResult } from '../bioinformatics/biomarker-scoring';

// ─────────────────────────────────────────────────────────────
// LOINC codes for genetic testing
// ─────────────────────────────────────────────────────────────

export const LOINC = {
  // Panel codes
  GENETIC_PANEL:        { code: '55234-3', display: 'Genetic analysis panel', system: 'http://loinc.org' },
  PHARMACOGENOMIC_PANEL:{ code: '81234-7', display: 'Pharmacogenomic analysis panel', system: 'http://loinc.org' },
  TUMOR_PANEL:          { code: '81246-1', display: 'Tumor marker identification panel', system: 'http://loinc.org' },

  // Individual observation codes
  VARIANT_CALL:         { code: '69548-6', display: 'Genetic variant assessment', system: 'http://loinc.org' },
  GENE_MUTATION:        { code: '53096-6', display: 'Gene mutation analysis', system: 'http://loinc.org' },
  CNV_ANALYSIS:         { code: '81246-1', display: 'Copy number variation analysis', system: 'http://loinc.org' },
  TMB:                  { code: '94076-7', display: 'Tumor mutational burden [Mutations/Megabase]', system: 'http://loinc.org' },
  MSI:                  { code: '81695-5', display: 'Microsatellite instability [Interpretation]', system: 'http://loinc.org' },
  DRUG_RESPONSE:        { code: '81295-9', display: 'Drug response panel', system: 'http://loinc.org' },
  GENE_EXPRESSION:      { code: '81247-9', display: 'Gene expression assay result', system: 'http://loinc.org' },
  HRD:                  { code: '94200-3', display: 'Homologous recombination deficiency [Score]', system: 'http://loinc.org' },

  // Report codes
  GENETIC_TEST_REPORT:  { code: '51969-4', display: 'Genetic testing report', system: 'http://loinc.org' },
};

// ─────────────────────────────────────────────────────────────
// SNOMED CT codes
// ─────────────────────────────────────────────────────────────

export const SNOMED = {
  GENETIC_TESTING:      { code: '182777000', display: 'Genetic test (procedure)', system: 'http://snomed.info/sct' },
  PHARMACOGENOMIC_TEST: { code: '433014003', display: 'Pharmacogenomic test (procedure)', system: 'http://snomed.info/sct' },
  PATHOGENIC_VARIANT:   { code: '2801200', display: 'Pathogenic genetic variant (finding)', system: 'http://snomed.info/sct' },
  NORMAL_VARIANT:       { code: '8931000119104', display: 'Benign genetic variant (finding)', system: 'http://snomed.info/sct' },
  DRUG_ALLERGY:         { code: '416098002', display: 'Drug allergy (disorder)', system: 'http://snomed.info/sct' },
  CONTRAINDICATED:      { code: '428983000', display: 'Drug contraindicated (situation)', system: 'http://snomed.info/sct' },
};

// ─────────────────────────────────────────────────────────────
// FHIR Resource types
// ─────────────────────────────────────────────────────────────

export interface FhirDiagnosticReport {
  resourceType: 'DiagnosticReport';
  id:           string;
  status:       'registered' | 'preliminary' | 'final' | 'corrected' | 'amended';
  category:     { coding: any }[];
  code:         { coding: any; text?: string };
  subject:      { reference: string };       // Patient/<id>
  performer:    { reference: string }[];      // Organization/<id>
  effectiveDateTime: string;
  issued:       string;
  conclusion:   string;
  conclusionCode: { coding: any }[];
  result:       { reference: string }[];     // Observation/<id>
}

export interface FhirObservation {
  resourceType: 'Observation';
  id:           string;
  status:       'registered' | 'preliminary' | 'final' | 'corrected' | 'amended';
  category:     { coding: any }[];
  code:         { coding: any; text?: string };
  subject:      { reference: string };
  effectiveDateTime: string;
  valueString?:  string;
  valueQuantity?: { value: number; unit: string; system: string; code: string };
  interpretation: { coding: { code: string; display: string; system: string }[] }[];
  component?:    Array<{
    code: { coding: any };
    valueString?: string;
    valueQuantity?: { value: number; unit: string; system: string; code: string };
  }>;
  note?:        { text: string }[];
  referenceRange?: { low: { value: number }; high: { value: number }; type: { coding: any } }[];
}

export interface FhirMolecularSequence {
  resourceType: 'MolecularSequence';
  id:           string;
  type:         'dna' | 'rna' | 'amino-acid';
  coordinateSystem: '0-based' | '1-based';
  patient:      { reference: string };
  specimen:     { reference: string };
  performer:    { reference: string };
  quantity?:    { value: number; unit: string };
  pointer:     { readId: string }[];
  variant:     Array<{
    start:  number;
    end:    number;
    observedAllele: string;
    referenceAllele: string;
  }>;
}

export interface FhirBundle {
  resourceType: 'Bundle';
  type:         'collection' | 'document' | 'message';
  timestamp:    string;
  entry:        Array<{ fullUrl: string; resource: any }>;
}

// ─────────────────────────────────────────────────────────────
// Mapper   converts analysis results to FHIR resources
// ─────────────────────────────────────────────────────────────

export interface FhirMappingInput {
  patientId:      string;
  patientName?:   { family: string; given: string[] };
  organizationId: string;
  results: {
    dnaVariants?:    Array<{ rsid: string; gene?: string; genotype: string; risk_level?: string; clinical_significance?: string; insight?: string }>;
    rnaExpression?:  Array<{ gene_id: string; gene_name?: string; expression_level: string; tpm?: number; insight?: string }>;
    biomarkers?:     BiomarkerResult;
    cpicRecommendations?: CpicRecommendation[];
    cdssAlerts?:     DrugSafetyAlert[];
    therapyMatches?: TherapyMatch[];
  };
  reportDate:     string;
}

/**
 * Generate a FHIR DiagnosticReport from analysis results.
 */
export function mapToFhirDiagnosticReport(input: FhirMappingInput): FhirDiagnosticReport {
  const reportId = `diagreport-${input.patientId}-${Date.now()}`;
  const hasPharmacogenomic = (input.results.cpicRecommendations?.length || 0) > 0;
  const hasBiomarkers = !!input.results.biomarkers;
  const hasTherapy = (input.results.therapyMatches?.length || 0) > 0;

  // Determine report category
  let category = LOINC.GENETIC_PANEL;
  if (hasPharmacogenomic && hasBiomarkers) {
    category = LOINC.TUMOR_PANEL;
  } else if (hasPharmacogenomic) {
    category = LOINC.PHARMACOGENOMIC_PANEL;
  }

  // Build conclusion
  const conclusionParts: string[] = [];
  if (input.results.dnaVariants) {
    const pathogenic = input.results.dnaVariants.filter(v => v.risk_level === 'high').length;
    conclusionParts.push(`${pathogenic} pathogenic/high-risk variant(s) identified out of ${input.results.dnaVariants.length} total.`);
  }
  if (input.results.biomarkers) {
    conclusionParts.push(`TMB: ${input.results.biomarkers.tmb.classification}. MSI: ${input.results.biomarkers.msi.status}. HRD: ${input.results.biomarkers.hrd.status}.`);
  }
  if (input.results.cpicRecommendations?.length) {
    const actionable = input.results.cpicRecommendations.filter(r => r.classification !== 'normal').length;
    conclusionParts.push(`${actionable} actionable pharmacogenomic recommendation(s).`);
  }
  if (input.results.therapyMatches?.length) {
    const fdaApproved = input.results.therapyMatches.filter(t => t.fdaApproved).length;
    conclusionParts.push(`${fdaApproved} FDA-approved therapy match(es).`);
  }

  // Build observation references
  const observationRefs: { reference: string }[] = [];
  let obsIndex = 0;
  if (input.results.dnaVariants) {
    input.results.dnaVariants.forEach(() => {
      observationRefs.push({ reference: `Observation/${reportId}-obs-${obsIndex++}` });
    });
  }
  if (input.results.biomarkers) {
    observationRefs.push({ reference: `Observation/${reportId}-tmb` });
    observationRefs.push({ reference: `Observation/${reportId}-msi` });
    observationRefs.push({ reference: `Observation/${reportId}-hrd` });
  }

  return {
    resourceType: 'DiagnosticReport',
    id: reportId,
    status: 'final',
    category: [{ coding: category }],
    code: { coding: LOINC.GENETIC_TEST_REPORT },
    subject: { reference: `Patient/${input.patientId}` },
    performer: [{ reference: `Organization/${input.organizationId}` }],
    effectiveDateTime: input.reportDate,
    issued: input.reportDate,
    conclusion: conclusionParts.join(' ') || 'Genetic analysis complete.',
    conclusionCode: [{ coding: SNOMED.GENETIC_TESTING as any }],
    result: observationRefs,
  };
}

/**
 * Generate FHIR Observations for individual variant findings.
 */
export function mapVariantsToFhirObservations(
  variants: FhirMappingInput['results']['dnaVariants'],
  patientId: string,
  reportId: string,
): FhirObservation[] {
  return (variants || []).map((v, i) => {
    const interpretationCode = v.risk_level === 'high' ? 'A' : v.risk_level === 'medium' ? 'SU' : 'N';
    const interpretationDisplay = v.risk_level === 'high' ? 'Abnormal' : v.risk_level === 'medium' ? 'Susceptible' : 'Normal';

    return {
      resourceType: 'Observation',
      id: `${reportId}-obs-${i}`,
      status: 'final',
      category: [{ coding: LOINC.GENETIC_PANEL }],
      code: {
        coding: LOINC.VARIANT_CALL,
        text: `${v.gene ? v.gene + ' ' : ''}${v.rsid}`,
      },
      subject: { reference: `Patient/${patientId}` },
      effectiveDateTime: new Date().toISOString(),
      valueString: `${v.rsid} (${v.genotype})${v.gene ? ' ' + v.gene : ''}: ${v.clinical_significance || v.risk_level || 'Unknown'}`,
      interpretation: [{
        coding: [{ code: interpretationCode, display: interpretationDisplay, system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation' }],
      }],
      component: [
        {
          code: { coding: { code: '92800-1', display: 'Genotype', system: 'http://loinc.org' } },
          valueString: v.genotype,
        },
        ...(v.gene ? [{
          code: { coding: { code: '48018-6', display: 'Gene studied ID', system: 'http://loinc.org' } },
          valueString: v.gene,
        }] : []),
        ...(v.clinical_significance ? [{
          code: { coding: { code: '53037-8', display: 'Genetic disease variation significance', system: 'http://loinc.org' } },
          valueString: v.clinical_significance,
        }] : []),
      ],
      note: v.insight ? [{ text: v.insight }] : undefined,
    };
  });
}

/**
 * Generate FHIR Observations for biomarker results.
 */
export function mapBiomarkersToFhirObservations(
  biomarkers: BiomarkerResult,
  patientId: string,
  reportId: string,
): FhirObservation[] {
  const observations: FhirObservation[] = [];

  // TMB
  observations.push({
    resourceType: 'Observation',
    id: `${reportId}-tmb`,
    status: 'final',
    category: [{ coding: LOINC.TUMOR_PANEL }],
    code: { coding: LOINC.TMB, text: 'Tumor Mutational Burden' },
    subject: { reference: `Patient/${patientId}` },
    effectiveDateTime: new Date().toISOString(),
    valueQuantity: { value: biomarkers.tmb.score, unit: 'mut/Mb', system: 'http://unitsofmeasure.org', code: '/Mb' },
    interpretation: [{
      coding: [{
        code: biomarkers.tmb.classification,
        display: biomarkers.tmb.classification,
        system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation',
      }],
    }],
    note: [{ text: biomarkers.tmb.clinicalNote }],
  });

  // MSI
  observations.push({
    resourceType: 'Observation',
    id: `${reportId}-msi`,
    status: 'final',
    category: [{ coding: LOINC.TUMOR_PANEL }],
    code: { coding: LOINC.MSI, text: 'Microsatellite Instability' },
    subject: { reference: `Patient/${patientId}` },
    effectiveDateTime: new Date().toISOString(),
    valueString: biomarkers.msi.status,
    interpretation: [{
      coding: [{ code: biomarkers.msi.status, display: biomarkers.msi.status, system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation' }],
    }],
    note: [{ text: biomarkers.msi.clinicalNote }],
  });

  // HRD
  observations.push({
    resourceType: 'Observation',
    id: `${reportId}-hrd`,
    status: 'final',
    category: [{ coding: LOINC.TUMOR_PANEL }],
    code: { coding: LOINC.HRD, text: 'Homologous Recombination Deficiency' },
    subject: { reference: `Patient/${patientId}` },
    effectiveDateTime: new Date().toISOString(),
    valueQuantity: { value: biomarkers.hrd.score, unit: 'score', system: 'http://unitsofmeasure.org', code: '{score}' },
    interpretation: [{
      coding: [{ code: biomarkers.hrd.status, display: biomarkers.hrd.status, system: 'http://terminology.hl7.org/CodeSystem/v3-ObservationInterpretation' }],
    }],
    note: [{ text: biomarkers.hrd.clinicalNote }],
  });

  return observations;
}

/**
 * Generate a complete FHIR Bundle containing all resources.
 */
export function buildFhirBundle(input: FhirMappingInput): FhirBundle {
  const report = mapToFhirDiagnosticReport(input);
  const entries: { fullUrl: string; resource: any }[] = [];

  // Patient resource
  entries.push({
    fullUrl: `urn:uuid:${input.patientId}`,
    resource: {
      resourceType: 'Patient',
      id: input.patientId,
      name: input.patientName ? [{
        family: input.patientName.family,
        given: input.patientName.given,
      }] : undefined,
    },
  });

  // DiagnosticReport
  entries.push({
    fullUrl: `urn:uuid:${report.id}`,
    resource: report,
  });

  // Variant observations
  const variantObs = mapVariantsToFhirObservations(input.results.dnaVariants, input.patientId, report.id);
  for (const obs of variantObs) {
    entries.push({ fullUrl: `urn:uuid:${obs.id}`, resource: obs });
  }

  // Biomarker observations
  if (input.results.biomarkers) {
    const bioObs = mapBiomarkersToFhirObservations(input.results.biomarkers, input.patientId, report.id);
    for (const obs of bioObs) {
      entries.push({ fullUrl: `urn:uuid:${obs.id}`, resource: obs });
    }
  }

  return {
    resourceType: 'Bundle',
    type: 'collection',
    timestamp: new Date().toISOString(),
    entry: entries,
  };
}

/**
 * Convert FHIR Bundle to JSON string (for EHR API submission).
 */
export function fhirBundleToJson(bundle: FhirBundle): string {
  return JSON.stringify(bundle, null, 2);
}
