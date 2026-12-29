/**
 * Biomarker Scoring Engine
 * Calculates key cancer genomics biomarkers from variant data:
 *   - TMB (Tumor Mutational Burden)
 *   - MSI (Microsatellite Instability) status
 *   - HRD (Homologous Recombination Deficiency) score
 *   - Mutational signature decomposition
 *
 * These biomarkers are used for immunotherapy eligibility,
 * PARP inhibitor response prediction, and clinical trial matching.
 */

import type { ParsedVariant } from '../vcf-parser';
import type { CnvVariant, CnvClassification } from './cnv-parser';

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface BiomarkerResult {
  tmb: {
    score:           number;       // mutations per megabase
    totalMutations:  number;
    mbCovered:       number;       // megabases covered
    classification:  'TMB-Low' | 'TMB-Intermediate' | 'TMB-High';
    threshold:       number;       // threshold used for TMB-High
    clinicalNote:    string;
  };
  msi: {
    score:           number;       // fraction of unstable loci (0-1)
    unstableLoci:    number;
    totalLoci:       number;
    status:          'MSS' | 'MSI-Low' | 'MSI-High';
    clinicalNote:    string;
  };
  hrd: {
    score:           number;       // 0-100
    components: {
      loi:           number;       // Loss of Heterozygosity
      lst:           number;       // Large-scale State Transitions
      hrd_index:     number;       // composite HRD index
    };
    status:          'HRD-Positive' | 'HRD-Negative' | 'Indeterminate';
    clinicalNote:    string;
  };
  mutationalSignatures: {
    signature:       string;
    contribution:    number;       // 0-1
    description:     string;
  }[];
  overallAssessment: string;
  immunotherapyEligible: boolean;
  parpInhibitorCandidate: boolean;
}

// ─────────────────────────────────────────────────────────────
// TMB (Tumor Mutational Burden)
// ─────────────────────────────────────────────────────────────

/**
 * Calculate TMB from called variants.
 * TMB = (total somatic mutations / megabases covered) × 10^6
 *
 * Standard thresholds (tissue):
 *   TMB-Low:        < 10 mut/Mb
 *   TMB-Intermediate: 10-20 mut/Mb
 *   TMB-High:       ≥ 10 mut/Mb (FDA threshold for pembrolizumab)
 *   (Some trials use ≥ 16 mut/Mb)
 *
 * @param variants Somatic mutations (SNVs + small indels)
 * @param mbCovered Megabases of coding region covered (default 1.2 Mb for WES)
 */
export function calculateTMB(
  variants: ParsedVariant[] | CnvVariant[],
  mbCovered: number = 1.2, // Default: ~1.2 Mb coding region (WES)
): BiomarkerResult['tmb'] {
  // Count somatic SNVs and small indels (exclude germline, structural variants)
  const somaticVariants = (variants as any[]).filter(v => {
    // Exclude CNVs for TMB calculation
    if (v.svType) return false;
    // Exclude germline if we can tell (filter field or AF in tumor)
    // For consumer data, assume all are somatic for tumor samples
    return true;
  });

  const totalMutations = somaticVariants.length;
  const score = mbCovered > 0 ? totalMutations / mbCovered : 0;

  let classification: 'TMB-Low' | 'TMB-Intermediate' | 'TMB-High';
  const threshold = 10; // FDA-approved pembrolizumab threshold

  if (score >= threshold) {
    classification = 'TMB-High';
  } else if (score >= 5) {
    classification = 'TMB-Intermediate';
  } else {
    classification = 'TMB-Low';
  }

  let clinicalNote: string;
  if (classification === 'TMB-High') {
    clinicalNote = 'TMB-High: Patient may be eligible for checkpoint inhibitor immunotherapy (pembrolizumab). Per FDA approval for TMB ≥10 mut/Mb.';
  } else if (classification === 'TMB-Intermediate') {
    clinicalNote = 'TMB-Intermediate: Moderate mutation load. Immunotherapy benefit uncertain   consider additional biomarkers (PD-L1, MSI).';
  } else {
    clinicalNote = 'TMB-Low: Low mutation burden. Less likely to respond to checkpoint inhibitor monotherapy.';
  }

  return {
    score: Math.round(score * 10) / 10,
    totalMutations,
    mbCovered,
    classification,
    threshold,
    clinicalNote,
  };
}

// ─────────────────────────────────────────────────────────────
// MSI (Microsatellite Instability)
// ─────────────────────────────────────────────────────────────

// Key microsatellite loci commonly tested for MSI
const MSI_LOCI = new Set([
  'BAT25', 'BAT26', 'BAT40', 'BAT34C4',
  'NR21', 'NR24', 'NR27', 'MONO27',
  'D2S123', 'D5S346', 'D17S250', 'D18S69',
]);

/**
 * Estimate MSI status from variant data.
 * True MSI calculation requires microsatellite-specific analysis,
 * but we can estimate from indel burden at homopolymer/repeat regions.
 *
 * @param variants Variant list
 * @param sampleSize Estimated total loci tested (default 5000)
 */
export function estimateMSI(
  variants: ParsedVariant[],
  sampleSize: number = 5000,
): BiomarkerResult['msi'] {
  // Count indels (insertions/deletions) in repeat regions
  // High indel fraction in microsatellite regions = MSI
  const indels = variants.filter(v => {
    // Indels: REF or ALT length > 1
    const refLen = v.ref_allele.length;
    const altLen = v.alt_allele.length;
    return Math.abs(refLen - altLen) > 0;
  });

  // Count variants at known MSI loci (if rsID matches)
  const msiLociVariants = variants.filter(v =>
    MSI_LOCI.has(v.rsid.toUpperCase())
  );

  let unstableLoci: number;
  let totalLoci: number;

  if (msiLociVariants.length > 0) {
    // Direct MSI loci testing data available
    totalLoci = msiLociVariants.length;
    unstableLoci = msiLociVariants.filter(v => v.genotype !== v.ref_allele + v.ref_allele).length;
  } else {
    // Estimate from indel fraction
    totalLoci = sampleSize;
    unstableLoci = indels.length;
  }

  const score = totalLoci > 0 ? unstableLoci / totalLoci : 0;

  let status: 'MSS' | 'MSI-Low' | 'MSI-High';
  let clinicalNote: string;

  if (score >= 0.3) {
    status = 'MSI-High';
    clinicalNote = 'MSI-High: High microsatellite instability. Patient may benefit from checkpoint inhibitor immunotherapy. Consider pembrolizumab (FDA-approved for MSI-H solid tumors).';
  } else if (score >= 0.1) {
    status = 'MSI-Low';
    clinicalNote = 'MSI-Low: Low-level instability. Clinical significance uncertain. Immunotherapy benefit less clear than MSI-High.';
  } else {
    status = 'MSS';
    clinicalNote = 'MSS: Microsatellite stable. Standard of care therapy likely appropriate.';
  }

  return {
    score: Math.round(score * 1000) / 1000,
    unstableLoci,
    totalLoci,
    status,
    clinicalNote,
  };
}

// ─────────────────────────────────────────────────────────────
// HRD (Homologous Recombination Deficiency)
// ─────────────────────────────────────────────────────────────

// Genes in the homologous recombination repair pathway
const HR_GENES = new Set([
  'BRCA1', 'BRCA2', 'PALB2', 'RAD51C', 'RAD51D',
  'ATM', 'ATR', 'CHEK1', 'CHEK2', 'ARID1A',
  'BARD1', 'BRIP1', 'FANCA', 'FANCB', 'FANCC', 'FANCD2',
  'FANCE', 'FANCF', 'FANCG', 'FANCI', 'FANCL', 'FANCM',
  'NBN', 'RAD50', 'RAD51', 'RBBP8', 'SLX4', 'TP53BP1',
]);

/**
 * Calculate HRD score from CNV data and variant data.
 *
 * HRD components:
 *   - LOH: Loss of Heterozygosity events
 *   - LST: Large-scale State Transitions
 *   - HRD-LOH: Number of LOH regions > 15 Mb
 *
 * HRD-Positive: score ≥ 42 (Myriad Genetics threshold)
 * Indicates potential PARP inhibitor sensitivity
 *
 * @param cnvs Copy number variants
 * @param variants SNV/indel variants for BRCA mutation check
 */
export function calculateHRD(
  cnvs: CnvVariant[],
  variants?: ParsedVariant[],
): BiomarkerResult['hrd'] {
  // Count LOH events (loss of heterozygosity = heterozygous deletions)
  const lohEvents = cnvs.filter(cnv => {
    const cls = classifyCnvRaw(cnv);
    return cls === 'loss' && cnv.svLength !== null && cnv.svLength >= 1_000_000; // > 1 Mb
  }).length;

  // Count Large-scale State Transitions (LST)
  // LST = breaks between adjacent regions > 10 Mb
  const lstEvents = cnvs.filter(cnv => {
    return cnv.svType === 'INV' || cnv.svType === 'BND' || cnv.svType === 'TRA';
  }).length;

  // HRD index = sum of LOH + LST (simplified composite)
  const hrdIndex = lohEvents + lstEvents * 2;

  // Check for BRCA1/BRCA2 mutations (somatic or germline)
  const brcaMutated = variants?.some(v => {
    // Check if variant is in BRCA1 or BRCA2
    const id = v.rsid.toLowerCase();
    // Known BRCA1/2 pathogenic variant rsIDs
    return id === 'rs80357906' || // BRCA1 185delAG
           id === 'rs80357069' || // BRCA1 5382insC
           id === 'rs28897672' || // BRCA1 C61G
           id === 'rs1799966'  || // BRCA1 C61G (alt)
           id === 'rs80359550' || // BRCA2 6174delT
           id === 'rs28897700' || // BRCA2
           false;
  }) || cnvs.some(cnv => cnv.genes.some(g => g.toUpperCase() === 'BRCA1' || g.toUpperCase() === 'BRCA2'));

  // Composite HRD score (0-100)
  // Base score from genomic scar components
  const loiScore = Math.min(33, lohEvents * 3);
  const lstScore = Math.min(34, lstEvents * 5);
  const brcaScore = brcaMutated ? 33 : 0;
  const score = Math.min(100, loiScore + lstScore + brcaScore);

  let status: 'HRD-Positive' | 'HRD-Negative' | 'Indeterminate';
  let clinicalNote: string;

  if (score >= 42) {
    status = 'HRD-Positive';
    clinicalNote = 'HRD-Positive: Homologous recombination deficiency detected. Patient may benefit from PARP inhibitors (olaparib, rucaparib, niraparib). Especially relevant for ovarian, breast, prostate, and pancreatic cancers.';
  } else if (score < 20) {
    status = 'HRD-Negative';
    clinicalNote = 'HRD-Negative: No significant homologous recombination deficiency. PARP inhibitor benefit unlikely.';
  } else {
    status = 'Indeterminate';
    clinicalNote = 'HRD Indeterminate: Borderline score. Consider BRCA1/2 germline testing and additional genomic scar analysis.';
  }

  return {
    score,
    components: {
      loi: loiScore,
      lst: lstScore,
      hrd_index: hrdIndex,
    },
    status,
    clinicalNote,
  };
}

function classifyCnvRaw(variant: CnvVariant): CnvClassification {
  switch (variant.svType) {
    case 'DEL': return 'loss';
    case 'DUP': return 'gain';
    case 'CNV':
      if (variant.copyNumber !== null) {
        if (variant.copyNumber === 0) return 'loss';
        if (variant.copyNumber > 2) return 'gain';
        if (variant.copyNumber < 2) return 'loss';
      }
      return 'unknown';
    default: return 'unknown';
  }
}

// ─────────────────────────────────────────────────────────────
// Mutational signatures (simplified COSMIC v3.3)
// ─────────────────────────────────────────────────────────────

/**
 * Estimate mutational signature contributions from variant patterns.
 * Full decomposition requires 96-channel trinucleotide context analysis.
 * This simplified version identifies dominant signatures from mutation types.
 */
export function estimateSignatures(variants: ParsedVariant[]): BiomarkerResult['mutationalSignatures'] {
  // Count mutation types
  let cToA = 0, cToT = 0, cToG = 0;
  let tToA = 0, tToC = 0, tToG = 0;
  let indels = 0;

  for (const v of variants) {
    const ref = v.ref_allele.toUpperCase();
    const alt = v.alt_allele.toUpperCase();

    // Skip indels for SNV signatures
    if (ref.length !== 1 || alt.length !== 1) {
      indels++;
      continue;
    }

    // Simplified: C>A, C>T, C>G, T>A, T>C, T>G
    if (ref === 'C' || ref === 'G') {
      if (alt === 'A' || alt === 'T') cToA++;
      else if (alt === 'T') cToT++;
      else if (alt === 'G') cToG++;
      else if (alt === 'A') cToA++;
    } else {
      // T or A reference
      if (alt === 'C') tToC++;
      else if (alt === 'G') tToG++;
      else if (alt === 'A') tToA++;
    }
  }

  const total = Math.max(1, variants.length - indels);
  const signatures: BiomarkerResult['mutationalSignatures'] = [];

  // SBS1: spontaneous deamination (correlates with age)   C>T transitions
  if (cToT / total > 0.3) {
    signatures.push({
      signature: 'SBS1/SBS5',
      contribution: Math.round((cToT / total) * 100) / 100,
      description: 'Clock-like signature, correlates with age. Deamination of 5-methylcytosine.',
    });
  }

  // SBS4: tobacco smoking   C>A transversions
  if (cToA / total > 0.25) {
    signatures.push({
      signature: 'SBS4',
      contribution: Math.round((cToA / total) * 100) / 100,
      description: 'Tobacco smoking signature. Benzo[a]pyrene adducts → C>A transversions.',
    });
  }

  // SBS7: UV exposure   C>T and CC>TT
  if (cToT / total > 0.5) {
    signatures.push({
      signature: 'SBS7a/b',
      contribution: Math.round((cToT / total) * 100) / 100,
      description: 'UV light exposure signature. Dipyrimidine dimers → C>T transitions.',
    });
  }

  // SBS6/15/20/44: MMR deficiency (MSI)   high indel + C>T
  if (indels / variants.length > 0.1 && cToT / total > 0.3) {
    signatures.push({
      signature: 'SBS6/15/20/44',
      contribution: Math.round((indels / variants.length) * 100) / 100,
      description: 'DNA mismatch repair deficiency signature. High indel burden, often MSI-High.',
    });
  }

  // SBS3: HRD   even distribution of mutations
  const evenness = 1 - Math.abs(cToT / total - 0.25);
  if (evenness > 0.9 && total > 100) {
    signatures.push({
      signature: 'SBS3',
      contribution: Math.round(evenness * 100) / 100,
      description: 'Homologous recombination deficiency signature. Even mutation distribution.',
    });
  }

  return signatures;
}

// ─────────────────────────────────────────────────────────────
// Full biomarker assessment
// ─────────────────────────────────────────────────────────────

/**
 * Calculate all biomarkers from variant and CNV data.
 */
export function calculateBiomarkers(
  variants: ParsedVariant[],
  cnvs: CnvVariant[] = [],
  mbCovered: number = 1.2,
): BiomarkerResult {
  const tmb = calculateTMB(variants, mbCovered);
  const msi = estimateMSI(variants);
  const hrd = calculateHRD(cnvs, variants);
  const mutationalSignatures = estimateSignatures(variants);

  const immunotherapyEligible = tmb.classification === 'TMB-High' || msi.status === 'MSI-High';
  const parpInhibitorCandidate = hrd.status === 'HRD-Positive';

  const parts: string[] = [];
  if (immunotherapyEligible) parts.push('eligible for checkpoint inhibitor immunotherapy');
  if (parpInhibitorCandidate) parts.push('candidate for PARP inhibitor therapy');
  if (parts.length === 0) parts.push('no actionable biomarkers identified');

  return {
    tmb,
    msi,
    hrd,
    mutationalSignatures,
    overallAssessment: `Patient is ${parts.join(' and ')}.`,
    immunotherapyEligible,
    parpInhibitorCandidate,
  };
}
