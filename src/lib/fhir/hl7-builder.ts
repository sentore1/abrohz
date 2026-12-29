/**
 * HL7 v2.5 Message Builder
 * Generates HL7 v2 ORU_R01 (Unsolicited Observation Result) messages
 * for delivering genetic test results to EHR systems (Epic, Cerner, etc.)
 *
 * HL7 v2 structure:
 *   MSH    Message Header (routing + type)
 *   PID    Patient Identification
 *   OBR    Observation Request (test order)
 *   OBX    Observation Result (individual findings)
 *   NTE    Notes and Comments
 *
 * Each segment is a pipe-delimited string with ^ as field separator.
 */

import type { FhirMappingInput } from './fhir-mapper';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface Hl7MessageOptions {
  sendingFacility:    string;      // e.g., "4DNA-LAB"
  sendingApplication: string;      // e.g., "4DNA"
  receivingFacility:   string;      // e.g., "HOSPITAL"
  receivingApplication:string;      // e.g., "EPIC"
  messageType:        'ORU_R01' | 'ORM_O01' | 'ADT_A01';
}

export interface Hl7MessageResult {
  raw:          string;       // Complete pipe-delimited HL7 message
  segments:     string[];     // Individual segments
  control_id:   string;       // Message control ID
  timestamp:   string;        // HL7-format timestamp
}

// ─────────────────────────────────────────────────────────────
// HL7 formatting helpers
// ─────────────────────────────────────────────────────────────

/** Format a Date as HL7 timestamp: YYYYMMDDHHmmSS */
function hl7Timestamp(date: Date): string {
  const y  = date.getUTCFullYear();
  const mo = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d  = String(date.getUTCDate()).padStart(2, '0');
  const h  = String(date.getUTCHours()).padStart(2, '0');
  const mi = String(date.getUTCMinutes()).padStart(2, '0');
  const s  = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${mo}${d}${h}${mi}${s}`;
}

/** Generate a unique message control ID */
function generateControlId(): string {
  return `4DNA${Date.now()}${Math.floor(Math.random() * 1000)}`;
}

/** Escape special HL7 characters */
function hl7Escape(text: string): string {
  return text
    .replace(/\|/g, '\\F\\')   // Field separator
    .replace(/\^/g, '\\S\\')   // Component separator
    .replace(/~/g, '\\R\\')    // Repetition separator
    .replace(/\\/g, '\\E\\')   // Escape character
    .replace(/&/g, '\\T\\')    // Subcomponent separator
    .replace(/\r?\n/g, '\\.br\\');  // Line breaks
}

// ─────────────────────────────────────────────────────────────
// Segment builders
// ─────────────────────────────────────────────────────────────

/** MSH   Message Header */
function buildMSH(opts: Hl7MessageOptions, controlId: string, ts: string): string {
  return [
    'MSH',                                    // 0: Segment ID
    '^~\\&',                                  // 1: Field separators
    opts.sendingApplication,                  // 2: Sending Application
    opts.sendingFacility,                      // 3: Sending Facility
    opts.receivingApplication,                 // 4: Receiving Application
    opts.receivingFacility,                    // 5: Receiving Facility
    ts,                                       // 6: Date/Time of message
    '',                                       // 7: Security
    opts.messageType,                         // 8: Message Type (ORU^R01)
    controlId,                                // 9: Message Control ID
    'P',                                      // 10: Processing ID (P=Production)
    '2.5',                                    // 11: Version ID
  ].join('|');
}

/** PID   Patient Identification */
function buildPID(
  patientId: string,
  patientName?: { family: string; given: string[] },
  dob?: string,
  gender?: 'M' | 'F' | 'U',
): string {
  const name = patientName
    ? `${patientName.family}^${patientName.given.join('^')}^^^L`
    : '';
  const dobHl7 = dob ? dob.replace(/-/g, '').substring(0, 8) : '';
  return [
    'PID',                  // 0
    '1',                    // 1: Set ID
    '',                     // 2: Patient ID (external)
    patientId,              // 3: Patient ID (internal)
    '',                     // 4: Alternate Patient ID
    name,                   // 5: Patient Name
    '',                     // 6: Mother's Maiden Name
    dobHl7,                 // 7: Date of Birth
    gender || 'U',          // 8: Sex
    '',                     // 9: Patient Alias
    '',                     // 10: Race
    '',                     // 11: Address
    '',                     // 12: County Code
    '',                     // 13: Phone Home
    '',                     // 14: Phone Business
    '',                     // 15: Language
    '',                     // 16: Marital Status
    '',                     // 17: Religion
    '',                     // 18: Account Number
    '',                     // 19: SSN
  ].join('|');
}

/** OBR   Observation Request (the test order) */
function buildOBR(
  reportDate: string,
  orderingProvider: string,
  testCode: string,
  testName: string,
  sendingFacility: string,
): string {
  return [
    'OBR',                                      // 0
    '1',                                        // 1: Set ID
    '',                                         // 2: Filler Order Number
    '',                                         // 3: Placer Order Number
    `${testCode}^${testName}^L`,                // 4: Universal Service Identifier
    reportDate,                                 // 7: Observation Date/Time
    '',                                         // 8: End Observation Date/Time
    '',                                         // 9: Collection Volume
    `${orderingProvider}^^^`,                   // 10: Diagnostic Service Section
    '',                                         // 11: Order Enterer
    '',                                         // 12: Order Callback Phone
    '',                                         // 13: Placer Field
    '',                                         // 14: Filler Field
    reportDate,                                 // 16: Specimen Received Date/Time
    '',                                         // 17: Specimen Source
    `${orderingProvider}^${orderingProvider}^^^L`, // 16: Ordering Provider
    '',                                         // 17: Order Callback Phone
    '',                                         // 18: Placer Field 2
    '',                                         // 19: Filler Field 2
    'F',                                        // 25: Result Status (F=Final)
    `4DNA^${sendingFacility}`,                  // 32: Diagnostic Service Section ID
  ].join('|');
}

/** OBX   Observation Result (individual finding) */
function buildOBX(
  setId: number,
  valueType: 'ST' | 'NM' | 'SN' | 'CE',
  observationId: string,
  observationName: string,
  value: string,
  units: string,
  refRange: string,
  abnormalFlag: string,
  resultStatus: string,
  reportDate: string,
  producer: string,
): string {
  return [
    'OBX',                              // 0
    String(setId),                      // 1: Set ID
    valueType,                          // 2: Value Type
    `${observationId}^${observationName}^L`, // 3: Observation ID
    value,                              // 5: Observation Value
    units,                              // 6: Units
    refRange,                            // 7: Reference Range
    abnormalFlag,                       // 8: Abnormal Flags
    '',                                 // 9: Probability
    resultStatus,                       // 11: Result Status (F=Final)
    reportDate,                         // 14: Date/Time of Observation
    `${producer}^${producer}^^^L`,     // 15: Producer's ID
  ].join('|');
}

/** NTE   Notes and Comments */
function buildNTE(setId: number, comment: string): string {
  return [
    'NTE',            // 0
    String(setId),    // 1: Set ID
    '',               // 2: Source of Comment
    hl7Escape(comment), // 3: Comment
  ].join('|');
}

// ─────────────────────────────────────────────────────────────
// Main message builder
// ─────────────────────────────────────────────────────────────

/**
 * Build a complete HL7 v2.5 ORU_R01 message from analysis results.
 */
export function buildHl7Message(
  input: FhirMappingInput,
  opts: Hl7MessageOptions,
): Hl7MessageResult {
  const controlId = generateControlId();
  const ts = hl7Timestamp(new Date());
  const segments: string[] = [];
  const reportDate = hl7Timestamp(new Date(input.reportDate));

  // MSH segment
  segments.push(buildMSH(opts, controlId, ts));

  // PID segment
  segments.push(buildPID(
    input.patientId,
    input.patientName,
  ));

  // OBR segment (the test order)
  segments.push(buildOBR(
    reportDate,
    '4DNA-GENETICS',       // Ordering provider
    '55234-3',             // LOINC: Genetic analysis panel
    'Genetic Analysis Report',
    opts.sendingFacility,
  ));

  // OBX segments for each variant
  let obsId = 1;
  if (input.results.dnaVariants) {
    for (const variant of input.results.dnaVariants) {
      const abnormalFlag = variant.risk_level === 'high' ? 'A' : variant.risk_level === 'medium' ? 'S' : 'N';

      segments.push(buildOBX(
        obsId++, 'ST',
        '69548-6', 'Genetic Variant Assessment',
        `${variant.rsid} ${variant.genotype}${variant.gene ? ' ' + variant.gene : ''}: ${variant.clinical_significance || variant.risk_level || 'Unknown'}`,
        '', '', abnormalFlag, 'F', reportDate, opts.sendingFacility,
      ));

      if (variant.insight) {
        segments.push(buildNTE(1, variant.insight));
      }
    }
  }

  // OBX for biomarkers
  if (input.results.biomarkers) {
    const bio = input.results.biomarkers;

    segments.push(buildOBX(
      obsId++, 'NM',
      '94076-7', 'Tumor Mutational Burden',
      String(bio.tmb.score), 'mut/Mb', '0-10',
      bio.tmb.classification === 'TMB-High' ? 'H' : 'N',
      'F', reportDate, opts.sendingFacility,
    ));
    segments.push(buildNTE(1, bio.tmb.clinicalNote));

    segments.push(buildOBX(
      obsId++, 'ST',
      '81695-5', 'Microsatellite Instability',
      bio.msi.status, '', '',
      bio.msi.status === 'MSI-High' ? 'A' : 'N',
      'F', reportDate, opts.sendingFacility,
    ));
    segments.push(buildNTE(1, bio.msi.clinicalNote));

    segments.push(buildOBX(
      obsId++, 'NM',
      '94200-3', 'HRD Score',
      String(bio.hrd.score), 'score', '0-42',
      bio.hrd.status === 'HRD-Positive' ? 'H' : 'N',
      'F', reportDate, opts.sendingFacility,
    ));
    segments.push(buildNTE(1, bio.hrd.clinicalNote));
  }

  // OBX for pharmacogenomic recommendations
  if (input.results.cpicRecommendations) {
    for (const rec of input.results.cpicRecommendations) {
      if (rec.classification === 'normal') continue;

      segments.push(buildOBX(
        obsId++, 'ST',
        '81295-9', `Pharmacogenomics: ${rec.drug}`,
        `${rec.gene} ${rec.diplotype} → ${rec.phenotype}: ${rec.recommendation.substring(0, 200)}`,
        '', '',
        rec.alertLevel === 'danger' ? 'A' : rec.alertLevel === 'warning' ? 'S' : 'N',
        'F', reportDate, opts.sendingFacility,
      ));
    }
  }

  // OBX for therapy matches
  if (input.results.therapyMatches) {
    for (const match of input.results.therapyMatches) {
      if (!match.fdaApproved) continue;

      segments.push(buildOBX(
        obsId++, 'ST',
        '81234-7', `Targeted Therapy Match`,
        `${match.gene} ${match.alteration} → ${match.therapy} (${match.therapyClass}): ${match.indication}`,
        '', '', 'A', 'F', reportDate, opts.sendingFacility,
      ));
      segments.push(buildNTE(1, match.evidence));
    }
  }

  // OBX for CDSS safety alerts
  if (input.results.cdssAlerts) {
    for (const alert of input.results.cdssAlerts) {
      if (alert.severity === 'critical' || alert.severity === 'danger') {
        segments.push(buildOBX(
          obsId++, 'ST',
          '433014003', `Pharmacogenomic Alert: ${alert.drug}`,
          hl7Escape(alert.title + ': ' + alert.recommendation),
          '', '', 'A', 'F', reportDate, opts.sendingFacility,
        ));
      }
    }
  }

  // Final segment: conclusion
  const totalVariants = input.results.dnaVariants?.length || 0;
  const pathogenic = input.results.dnaVariants?.filter(v => v.risk_level === 'high').length || 0;
  segments.push(buildOBX(
    obsId++, 'ST',
    '51969-4', 'Genetic Testing Report Conclusion',
    `Analysis complete. ${pathogenic} pathogenic variants out of ${totalVariants} total. ${input.results.biomarkers ? `TMB: ${input.results.biomarkers.tmb.classification}, MSI: ${input.results.biomarkers.msi.status}.` : ''}`,
    '', '', '', 'F', reportDate, opts.sendingFacility,
  ));

  return {
    raw: segments.join('\r'),
    segments,
    control_id: controlId,
    timestamp: ts,
  };
}

/**
 * Validate an HL7 message structure (basic checks).
 */
export function validateHl7Message(message: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const segments = message.split('\r');

  if (!segments[0]?.startsWith('MSH|')) {
    errors.push('Message must start with MSH segment');
  }

  const hasPID = segments.some(s => s.startsWith('PID|'));
  if (!hasPID) errors.push('Missing PID (Patient Identification) segment');

  const hasOBR = segments.some(s => s.startsWith('OBR|'));
  if (!hasOBR) errors.push('Missing OBR (Observation Request) segment');

  const hasOBX = segments.some(s => s.startsWith('OBX|'));
  if (!hasOBX) errors.push('Missing OBX (Observation Result) segment');

  return { valid: errors.length === 0, errors };
}
