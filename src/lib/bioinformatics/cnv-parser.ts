/**
 * CNV (Copy Number Variation) & Structural Variant Parser
 * Extends VCF parsing to handle structural variants that the base
 * VCF parser currently skips (<DEL>, <CNV>, <DUP>, <INV>, <INS>).
 *
 * These are critical for cancer genomics, pharmacogenomics (CYP2D6
 * copy number), and clinical decision support.
 */

export interface CnvVariant {
  rsid:           string;
  chromosome:     string;
  start:          number;
  end:            number;
  svType:         'DEL' | 'DUP' | 'CNV' | 'INV' | 'INS' | 'BND' | 'TRA' | 'UNKNOWN';
  svLength:       number | null;        // base pairs
  copyNumber:      number | null;        // for CNV/DUP
  genotype:       string;
  refAllele:      string;
  altAllele:      string;                // symbolic allele (<DEL>, <CNV>, etc.)
  filter:         string;
  qual:           number | null;
  info:           Record<string, string>; // Parsed INFO field
  genes:          string[];               // Genes overlapping the CNV
  clinicalSignificance: string | null;
  confidence:     'high' | 'medium' | 'low';
}

export interface CnvParseResult {
  success:  true;
  variants: CnvVariant[];
  total:    number;
  byType:   Record<string, number>;
  warnings: string[];
}

// ─────────────────────────────────────────────────────────────
// INFO field parser
// ─────────────────────────────────────────────────────────────

function parseInfoField(info: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!info || info === '.') return result;

  for (const entry of info.split(';')) {
    const [key, ...valueParts] = entry.split('=');
    if (key) {
      result[key] = valueParts.join('=') || 'true';
    }
  }
  return result;
}

// ─────────────────────────────────────────────────────────────
// SV type extraction
// ─────────────────────────────────────────────────────────────

function extractSvType(alt: string, info: Record<string, string>): CnvVariant['svType'] {
  // Check ALT field first: <DEL>, <CNV>, <DUP>, <INV>, <INS>
  const altMatch = alt.match(/^<(\w+)>/);
  if (altMatch) {
    const t = altMatch[1].toUpperCase();
    if (['DEL', 'DUP', 'CNV', 'INV', 'INS', 'BND', 'TRA'].includes(t)) {
      return t as CnvVariant['svType'];
    }
  }

  // Check INFO SVTYPE field
  const svType = info['SVTYPE'];
  if (svType) {
    const t = svType.toUpperCase();
    if (['DEL', 'DUP', 'CNV', 'INV', 'INS', 'BND', 'TRA'].includes(t)) {
      return t as CnvVariant['svType'];
    }
  }

  // Infer from CN field (copy number)
  if (info['CN']) {
    const cn = parseInt(info['CN']);
    if (cn === 0) return 'DEL';
    if (cn > 2) return 'DUP';
    return 'CNV';
  }

  return 'UNKNOWN';
}

// ─────────────────────────────────────────────────────────────
// Gene extraction from INFO
// ─────────────────────────────────────────────────────────────

function extractGenes(info: Record<string, string>): string[] {
  // Common INFO fields that carry gene names: ANN, GENE, GENES, GeneName
  const geneStr = info['GENE'] || info['GENES'] || info['GeneName'] || '';
  if (geneStr) {
    return geneStr.split(',').map(g => g.trim()).filter(Boolean);
  }

  // ANN field (VEP/SnpEff annotation): ANN=...|Gene|GENE|...
  if (info['ANN']) {
    const annParts = info['ANN'].split('|');
    // SnpEff: ANN=Allele|Annotation|Impact|Gene|...
    // VEP: ANN=Consequence|Gene|...
    if (annParts.length >= 4) {
      const gene = annParts[3] || annParts[1] || '';
      if (gene) return [gene.trim()];
    }
  }

  return [];
}

// ─────────────────────────────────────────────────────────────
// Confidence scoring
// ─────────────────────────────────────────────────────────────

function scoreConfidence(
  qual: number | null,
  filter: string,
  info: Record<string, string>,
): 'high' | 'medium' | 'low' {
  // High confidence: PASS filter + QUAL > 100 + supported by pair-end/read-pair evidence
  if (filter === 'PASS' && qual !== null && qual > 100) {
    if (info['PE'] || info['SR'] || info['PR'] || info['RD']) {
      return 'high';
    }
    return 'medium';
  }
  if (filter === 'PASS' || filter === '.') {
    return 'medium';
  }
  return 'low';
}

// ─────────────────────────────────────────────────────────────
// Main parser
// ─────────────────────────────────────────────────────────────

/**
 * Parse structural variants from VCF content.
 * Returns only CNVs and SVs (skips regular SNVs/indels).
 */
export function parseCnvs(content: string): CnvParseResult {
  const warnings: string[] = [];
  const lines = content.split('\n');
  const variants: CnvVariant[] = [];
  const byType: Record<string, number> = {};

  let sampleColIdx = 9;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line || line.startsWith('##')) continue;

    // Parse #CHROM header to find sample column
    if (line.startsWith('#CHROM')) {
      const cols = line.split('\t');
      // FORMAT is at col 8, first sample at col 9
      sampleColIdx = 9;
      continue;
    }

    const cols = line.split('\t');
    if (cols.length < 5) continue;

    const chrom   = cols[0].replace(/^chr/i, '').trim();
    const posStr  = cols[1];
    const idRaw   = cols[2];
    const ref     = cols[3].trim().toUpperCase();
    const altRaw  = cols[4].trim().toUpperCase();
    const qualStr = cols[5];
    const filter  = cols[6] || '.';
    const infoStr = cols[7] || '';

    // Only process structural variants: ALT starts with < or INFO has SVTYPE
    const isSymbolic = altRaw.startsWith('<');
    const info = parseInfoField(infoStr);
    const hasSvType = !!info['SVTYPE'];

    if (!isSymbolic && !hasSvType) continue; // Skip regular SNVs

    // Skip low-quality calls unless they're "." (unknown)
    if (filter !== 'PASS' && filter !== '.' && filter !== '') continue;

    const start = parseInt(posStr);
    if (!start || isNaN(start)) continue;

    // END position from INFO or calculate from SVLEN
    const end = info['END'] ? parseInt(info['END']) :
                info['SVLEN'] ? start + Math.abs(parseInt(info['SVLEN'])) :
                start;
    const svLen = info['SVLEN'] ? Math.abs(parseInt(info['SVLEN'])) :
                  end > start ? end - start : null;

    // Copy number
    const copyNumber = info['CN'] ? parseInt(info['CN']) : null;

    // Resolve genotype from FORMAT/sample
    let genotype = '';
    if (cols.length > 9 && cols[8]) {
      const formatFields = cols[8].split(':');
      const gtIdx = formatFields.indexOf('GT');
      const sampleData = cols[sampleColIdx] || cols[9] || '';
      const sampleFields = sampleData.split(':');
      const gtRaw = gtIdx >= 0 ? (sampleFields[gtIdx] || '') : (sampleFields[0] || '');
      // For SVs, GT is typically 0/1 (heterozygous) or 1/1 (homozygous)
      // 0 = ref, 1 = alt (the SV)
      genotype = gtRaw.replace(/[|/]/g, '');
    }
    if (!genotype) genotype = '1'; // Default: present

    const svType = extractSvType(altRaw, info);
    const genes = extractGenes(info);
    const qual = qualStr && qualStr !== '.' ? parseFloat(qualStr) : null;

    // Clinical significance from INFO
    const clinicalSig = info['CLNSIG'] || info['CLNVC'] || null;

    const variant: CnvVariant = {
      rsid: idRaw && idRaw !== '.' ? idRaw : `${chrom}:${start}:${svType}`,
      chromosome: chrom,
      start,
      end,
      svType,
      svLength: svLen,
      copyNumber,
      genotype,
      refAllele: ref,
      altAllele: altRaw,
      filter,
      qual,
      info,
      genes,
      clinicalSignificance: clinicalSig,
      confidence: scoreConfidence(qual, filter, info),
    };

    variants.push(variant);
    byType[svType] = (byType[svType] || 0) + 1;
  }

  if (variants.length === 0) {
    warnings.push('No structural variants found in this VCF file.');
  }

  return {
    success: true,
    variants,
    total: variants.length,
    byType,
    warnings,
  };
}

// ─────────────────────────────────────────────────────────────
// CNV interpretation helpers
// ─────────────────────────────────────────────────────────────

export type CnvClassification = 'loss' | 'gain' | 'loh' | 'neutral' | 'unknown';

export function classifyCnv(variant: CnvVariant): CnvClassification {
  switch (variant.svType) {
    case 'DEL':
      return 'loss';
    case 'DUP':
      return 'gain';
    case 'CNV':
      if (variant.copyNumber !== null) {
        if (variant.copyNumber === 0) return 'loss';
        if (variant.copyNumber > 2) return 'gain';
        if (variant.copyNumber < 2) return 'loss';
      }
      return 'unknown';
    case 'INV':
    case 'BND':
    case 'TRA':
      return variant.genotype.includes('1') ? 'loh' : 'neutral';
    case 'INS':
      return 'gain';
    default:
      return 'unknown';
  }
}

/**
 * Check if a CNV affects a pharmacogenomic gene.
 * Uses TWO methods — either is sufficient:
 *   1. Gene-name annotation in INFO (GENE=CYP2D6)
 *   2. Genomic coordinate overlap with known PGx loci
 *      (catches unannotated SVs that span the right region)
 *
 * CYP2D6 locus: chr22:42,522,500–42,562,400 (GRCh38)
 *               chr22:42,477,972–42,529,972 (GRCh37/hg19)
 * CYP2C19 locus: chr10:94,762,681–94,855,547 (GRCh38)
 * CYP2C9  locus: chr10:94,938,657–95,004,580 (GRCh38)
 */
export function isPharmacogenomicCnv(variant: CnvVariant): boolean {
  const pgxGenes = new Set([
    'CYP2D6', 'CYP2C19', 'CYP2C9', 'CYP3A4', 'CYP3A5',
    'CYP2B6', 'CYP2A6', 'DPYD', 'TPMT', 'UGT1A1',
    'SLC22A1', 'SLCO1B1', 'GSTT1', 'GSTM1', 'NAT2',
  ]);

  // Method 1: gene annotation present
  if (variant.genes.some(g => pgxGenes.has(g.toUpperCase()))) return true;

  // Method 2: coordinate overlap with known PGx loci (no annotation required)
  const chrom = variant.chromosome.replace(/^chr/i, '');
  const start = variant.start;
  const end   = variant.end ?? variant.start;

  const overlaps = (locusChrom: string, locusStart: number, locusEnd: number): boolean =>
    chrom === locusChrom && start <= locusEnd && end >= locusStart;

  // CYP2D6 — the most critical (deletion = *5, duplication = ultrarapid)
  if (overlaps('22', 42_522_500, 42_562_400)) return true;  // GRCh38
  if (overlaps('22', 42_477_972, 42_529_972)) return true;  // GRCh37/hg19

  // CYP2C19
  if (overlaps('10', 94_762_681, 94_855_547)) return true;  // GRCh38

  // CYP2C9
  if (overlaps('10', 94_938_657, 95_004_580)) return true;  // GRCh38

  // CYP3A4 / CYP3A5 locus (share a locus on chr7)
  if (overlaps('7', 99_245_714, 99_277_621))  return true;  // CYP3A4 GRCh38
  if (overlaps('7', 99_652_770, 99_784_168))  return true;  // CYP3A5 GRCh38

  // DPYD — fluoropyrimidine toxicity
  if (overlaps('1', 97_541_298, 98_388_615))  return true;  // GRCh38

  // TPMT — thiopurine toxicity
  if (overlaps('6', 18_128_312, 18_155_762))  return true;  // GRCh38

  // SLCO1B1 — statin myopathy
  if (overlaps('12', 21_283_020, 21_395_730)) return true;  // GRCh38

  // GSTT1 / GSTM1 — common null-allele deletions
  if (overlaps('22', 24_373_193, 24_384_512)) return true;  // GSTT1 GRCh38
  if (overlaps('1',  110_230_418, 110_247_679)) return true; // GSTM1 GRCh38

  return false;
}

/**
 * Infer CYP2D6 copy number from read-depth data when INFO.CN is absent.
 * Requires the variant to have a 'depth' field (DP FORMAT subfield).
 * Uses the assumption that the median autosomal depth ≈ diploid (CN=2).
 *
 * @param dpAtLocus  Average DP across the CYP2D6 locus positions
 * @param medianDp   Median DP across the whole VCF (diploid reference)
 * @returns Inferred copy number (0–6), or null if unreliable
 */
export function inferCyp2d6CopyNumber(dpAtLocus: number, medianDp: number): number | null {
  if (!medianDp || medianDp < 10) return null; // Insufficient coverage
  const ratio = dpAtLocus / medianDp;
  // Map ratio to copy number with 20 % tolerance bands
  if (ratio < 0.25) return 0;   // Homozygous deletion (*5/*5)
  if (ratio < 0.75) return 1;   // Heterozygous deletion (*5/something)
  if (ratio < 1.25) return 2;   // Normal diploid
  if (ratio < 1.75) return 3;   // One extra copy (duplication heterozygous)
  if (ratio < 2.25) return 4;   // Two extra copies
  if (ratio < 2.75) return 5;
  return 6;
}
