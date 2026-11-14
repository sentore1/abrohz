/**
 * AI Output Confidence Scoring & Evidence Linking
 *
 * The current AI analysis produces raw text insights with no indicator
 * of reliability. This module adds:
 *   1. Confidence scores based on ClinVar review status + AI source
 *   2. Evidence level badges (FDA approved, peer-reviewed, emerging)
 *   3. Literature references where available
 *   4. Contradiction detection between AI output and CPIC rules
 */

export type EvidenceLevel =
  | 'FDA_Approved'        // FDA-cleared finding
  | 'Clinical_Guideline'  // CPIC/ACMG/NCCN guideline
  | 'Peer_Reviewed'       // ClinVar expert panel / multiple studies
  | 'Single_Study'        // One published study
  | 'AI_Inference'        // AI-generated, no direct citation
  | 'Emerging'            // Very recent, limited evidence;

export interface ConfidenceScore {
  score:         number;          // 0-100
  level:         EvidenceLevel;
  label:         string;          // Human-readable
  color:         string;          // Tailwind color class
  sources:       string[];        // Supporting sources
  caveats:       string[];        // Limitations or caveats
}

export interface EnrichedVariantInsight {
  rsid:          string;
  insight:       string;
  risk_level:    string;
  confidence:    ConfidenceScore;
  evidenceLinks: EvidenceLink[];
  hasContradiction: boolean;
  contradictionNote: string;
}

export interface EvidenceLink {
  source:    string;    // "ClinVar" | "CPIC" | "PharmGKB" | "PubMed" | "FDA"
  url:       string;
  label:     string;
  type:      EvidenceLevel;
}

// ─────────────────────────────────────────────────────────────
// ClinVar review status → confidence mapping
// ─────────────────────────────────────────────────────────────

const REVIEW_STATUS_CONFIDENCE: Record<string, number> = {
  'reviewed by expert panel':          95,
  'criteria provided, multiple submitters, no conflicts': 85,
  'practice guideline':                90,
  'criteria provided, single submitter': 70,
  'no assertion criteria provided':    45,
  'no assertion provided':             30,
  'conflicting interpretations':       40,
  'flagged submission':                20,
};

function reviewStatusToConfidence(reviewStatus: string | undefined): number {
  if (!reviewStatus) return 50;
  const lower = reviewStatus.toLowerCase();
  for (const [key, score] of Object.entries(REVIEW_STATUS_CONFIDENCE)) {
    if (lower.includes(key)) return score;
  }
  return 50;
}

// ─────────────────────────────────────────────────────────────
// Evidence level builder
// ─────────────────────────────────────────────────────────────

function buildEvidenceLevel(
  clinicalSignificance: string | undefined,
  reviewStatus: string | undefined,
  riskLevel: string,
): EvidenceLevel {
  if (!clinicalSignificance || clinicalSignificance === 'Unknown') return 'AI_Inference';

  const sig = clinicalSignificance.toLowerCase();
  const rev = (reviewStatus || '').toLowerCase();

  if (rev.includes('expert panel') || rev.includes('practice guideline')) return 'Clinical_Guideline';
  if (rev.includes('multiple submitters')) return 'Peer_Reviewed';
  if (sig.includes('pathogenic') || sig.includes('benign')) {
    if (rev.includes('single submitter')) return 'Single_Study';
    return 'Peer_Reviewed';
  }
  if (sig.includes('uncertain') || sig.includes('conflicting')) return 'Emerging';
  return 'AI_Inference';
}

// ─────────────────────────────────────────────────────────────
// Evidence link builder
// ─────────────────────────────────────────────────────────────

export function buildEvidenceLinks(
  rsid: string,
  gene: string | undefined,
  clinicalSignificance: string | undefined,
): EvidenceLink[] {
  const links: EvidenceLink[] = [];

  // ClinVar link
  links.push({
    source: 'ClinVar',
    url:    `https://www.ncbi.nlm.nih.gov/clinvar/?term=${rsid}`,
    label:  `ClinVar: ${rsid}`,
    type:   'Peer_Reviewed',
  });

  // dbSNP link
  links.push({
    source: 'dbSNP',
    url:    `https://www.ncbi.nlm.nih.gov/snp/${rsid}`,
    label:  `dbSNP: ${rsid}`,
    type:   'Peer_Reviewed',
  });

  // PharmGKB link if drug-related
  if (gene && ['CYP2D6','CYP2C19','CYP2C9','DPYD','TPMT','SLCO1B1','UGT1A1','CYP2B6','NAT2','CYP3A5'].includes(gene)) {
    links.push({
      source: 'PharmGKB',
      url:    `https://www.pharmgkb.org/gene/${gene}`,
      label:  `PharmGKB: ${gene} variants`,
      type:   'Clinical_Guideline',
    });
  }

  // CPIC link for PGx genes
  if (gene && ['CYP2D6','CYP2C19','CYP2C9','DPYD','TPMT','NUDT15','SLCO1B1','UGT1A1','CYP2B6','CYP3A5'].includes(gene)) {
    links.push({
      source: 'CPIC',
      url:    `https://cpicpgx.org/gene-drug-pairs/`,
      label:  `CPIC Guidelines: ${gene}`,
      type:   'Clinical_Guideline',
    });
  }

  // PubMed search
  if (gene) {
    links.push({
      source: 'PubMed',
      url:    `https://pubmed.ncbi.nlm.nih.gov/?term=${rsid}+${gene}`,
      label:  `PubMed: ${rsid} literature`,
      type:   'Single_Study',
    });
  }

  return links;
}

// ─────────────────────────────────────────────────────────────
// Score builder
// ─────────────────────────────────────────────────────────────

const EVIDENCE_CONFIG: Record<EvidenceLevel, { label: string; color: string }> = {
  FDA_Approved:       { label: 'FDA Approved', color: 'bg-green-100 text-green-800 border-green-300' },
  Clinical_Guideline: { label: 'Clinical Guideline', color: 'bg-blue-100 text-blue-800 border-blue-300' },
  Peer_Reviewed:      { label: 'Peer Reviewed', color: 'bg-indigo-100 text-indigo-800 border-indigo-300' },
  Single_Study:       { label: 'Single Study', color: 'bg-amber-100 text-amber-800 border-amber-300' },
  AI_Inference:       { label: 'AI Inference', color: 'bg-gray-100 text-gray-700 border-gray-200' },
  Emerging:           { label: 'Emerging Evidence', color: 'bg-purple-100 text-purple-800 border-purple-300' },
};

export function buildConfidenceScore(params: {
  clinicalSignificance?: string;
  reviewStatus?:         string;
  riskLevel:             string;
  source:                'clinvar' | 'ai' | 'pharmgkb' | 'cpic';
}): ConfidenceScore {
  const baseScore = reviewStatusToConfidence(params.reviewStatus);
  const level     = buildEvidenceLevel(params.clinicalSignificance, params.reviewStatus, params.riskLevel);

  // Adjust for source
  let score = baseScore;
  if (params.source === 'ai') score = Math.min(score, 65);        // Cap AI at 65
  if (params.source === 'cpic') score = Math.max(score, 85);      // CPIC minimum 85
  if (params.source === 'pharmgkb') score = Math.max(score, 75);  // PharmGKB minimum 75

  const cfg    = EVIDENCE_CONFIG[level];
  const sources: string[] = [];
  const caveats: string[] = [];

  if (params.clinicalSignificance) sources.push(`ClinVar: ${params.clinicalSignificance}`);
  if (params.reviewStatus) sources.push(`Review: ${params.reviewStatus}`);

  if (level === 'AI_Inference') {
    caveats.push('This insight was generated by AI and not directly sourced from a clinical database.');
  }
  if (level === 'Emerging') {
    caveats.push('Evidence is limited or conflicting. Interpret with caution.');
  }
  if (params.clinicalSignificance?.toLowerCase().includes('conflicting')) {
    caveats.push('Multiple submitters disagree on clinical significance. Seek genetic counseling.');
  }

  return { score, level, label: cfg.label, color: cfg.color, sources, caveats };
}

// ─────────────────────────────────────────────────────────────
// Contradiction detector
// ─────────────────────────────────────────────────────────────

/**
 * Check if the AI-generated insight contradicts what the CPIC/CDSS engine says.
 * Returns a note if there's a contradiction.
 */
export function detectContradiction(
  aiInsight:  string,
  cpicAction: string | undefined,  // e.g. "avoid", "none", "decrease"
): { hasContradiction: boolean; note: string } {
  if (!cpicAction || !aiInsight) return { hasContradiction: false, note: '' };

  const insight = aiInsight.toLowerCase();

  // CPIC says avoid but AI says safe/normal
  if (cpicAction === 'avoid' && (insight.includes('standard') || insight.includes('normal use') || insight.includes('safe'))) {
    return {
      hasContradiction: true,
      note: `⚠️ Note: The AI-generated insight may understate the risk. The CPIC clinical guideline recommends AVOIDING this drug for your genotype.`,
    };
  }

  // CPIC says no adjustment but AI suggests something is wrong
  if (cpicAction === 'none' && (insight.includes('avoid') || insight.includes('dangerous') || insight.includes('do not'))) {
    return {
      hasContradiction: true,
      note: `ℹ️ Note: The AI insight may overstate the concern. Per CPIC guidelines, standard dosing is appropriate for your genotype.`,
    };
  }

  return { hasContradiction: false, note: '' };
}

// ─────────────────────────────────────────────────────────────
// Enrich a section of analysis results with confidence scores
// ─────────────────────────────────────────────────────────────

/**
 * Add confidence scores and evidence links to all variants in an analysis section.
 */
export function enrichAnalysisSectionWithConfidence(
  section: Record<string, any>,
  source:  'clinvar' | 'ai' | 'pharmgkb' | 'cpic' = 'ai',
): Record<string, any> {
  const enriched: Record<string, any> = {};

  for (const [rsid, variant] of Object.entries(section)) {
    if (!variant || typeof variant !== 'object') continue;

    const confidence = buildConfidenceScore({
      clinicalSignificance: variant.clinical_significance,
      reviewStatus:         variant.review_status,
      riskLevel:            variant.risk_level || 'unknown',
      source,
    });

    const evidenceLinks = buildEvidenceLinks(rsid, variant.gene, variant.clinical_significance);
    const contradiction = detectContradiction(variant.insight || '', undefined);

    enriched[rsid] = {
      ...variant,
      _confidence:         confidence,
      _evidenceLinks:      evidenceLinks,
      _hasContradiction:   contradiction.hasContradiction,
      _contradictionNote:  contradiction.note,
    };
  }

  return enriched;
}
