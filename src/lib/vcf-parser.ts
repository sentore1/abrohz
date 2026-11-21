/**
 * VCF (Variant Call Format) Parser
 *
 * Supports VCF 4.0, 4.1, 4.2, 4.3
 * Handles:
 *   - Single-sample and multi-sample VCF
 *   - Phased (0|1) and unphased (0/1) genotypes
 *   - Structural variants (skipped — no rsID)
 *   - GATK, DeepVariant, bcftools, Illumina DRAGEN output
 *   - ClinVar VCF export
 *   - gnomAD VCF
 *
 * VCF column layout (tab-separated):
 *   #CHROM  POS  ID  REF  ALT  QUAL  FILTER  INFO  FORMAT  SAMPLE...
 *      0     1   2   3    4     5      6       7      8       9+
 *
 * The ID field (col 2) contains the rsID if available (rs429358),
 * otherwise "." — in that case we synthesise a position-based key.
 */

export interface ParsedVariant {
  rsid:          string;
  chromosome:    string;
  position:      number;
  genotype:      string;
  ref_allele:    string;
  alt_allele:    string;
  original_rsid: string;
  filter:        string;
  qual:          number | null;
  depth?:        number;        // DP FORMAT field — read depth at this position
  gq?:           number;        // GQ FORMAT field — genotype quality
  // ── Phase information ────────────────────────────────────────
  isPhased:      boolean;
  allele1:       string;
  allele2:       string;
}

export interface VcfParseResult {
  success:      true;
  variants:     ParsedVariant[];
  sampleName:   string | null;
  vcfVersion:   string | null;
  totalLines:   number;
  skipped:      number;
  hasPhasing:   boolean;
  phasedCount:  number;
  // Depth statistics (populated when DP FORMAT field is present)
  medianDepth?:      number;    // median DP across all variants
  cyp2d6LocusDepth?: number;    // mean DP across CYP2D6 locus positions
}

export interface VcfParseError {
  success: false;
  error:   string;
}

/** Returns true if the content looks like a VCF file */
export function isVcfContent(content: string): boolean {
  const first = content.trimStart().substring(0, 200);
  return first.startsWith("##fileformat=VCF") ||
         first.startsWith("##VCF") ||
         // Some VCFs start with a #CHROM header directly
         /^#CHROM\t/.test(first);
}

/** Main parse function */
export function parseVcf(content: string): VcfParseResult | VcfParseError {
  if (content.length > 50 * 1024 * 1024) {
    return { success: false, error: "VCF file exceeds 50 MB limit." };
  }

  const lines = content.split("\n");
  const variants: ParsedVariant[] = [];

  let vcfVersion: string | null = null;
  let sampleName: string | null = null;
  let headerLine: string[]      = [];
  let sampleColIdx              = 9; // default: first sample at col 9
  let totalLines                = 0;
  let skipped                   = 0;
  let phasedCount               = 0;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line) continue;
    totalLines++;

    // ── Meta-information lines ────────────────────────────
    if (line.startsWith("##")) {
      if (line.startsWith("##fileformat=VCF")) {
        vcfVersion = line.split("=")[1] || null;
      }
      continue;
    }

    // ── Header line ───────────────────────────────────────
    if (line.startsWith("#CHROM")) {
      headerLine = line.substring(1).split("\t"); // strip leading #
      // Sample names start at column 9 (FORMAT is col 8)
      // headerLine: CHROM POS ID REF ALT QUAL FILTER INFO FORMAT SAMPLE1 SAMPLE2...
      if (headerLine.length > 9) {
        sampleName = headerLine[9] || null;
      }
      continue;
    }

    // ── Data lines ────────────────────────────────────────
    const cols = line.split("\t");
    if (cols.length < 5) { skipped++; continue; }

    const chrom  = cols[0].replace(/^chr/i, "").trim();
    const posRaw = cols[1];
    const idRaw  = cols[2];       // rsID or "."
    const ref    = cols[3].trim().toUpperCase();
    const altRaw = cols[4].trim().toUpperCase(); // can be comma-separated (multi-allelic)
    const qual   = cols[5] && cols[5] !== "." ? parseFloat(cols[5]) : null;
    const filter = cols[6] || ".";
    // cols[7] = INFO, cols[8] = FORMAT, cols[9+] = sample genotypes

    // Skip low-quality / filtered variants (keep PASS and .)
    // Labs often mark poor calls as "LowQual", "LowDepth", etc.
    if (filter !== "PASS" && filter !== "." && filter !== "") {
      skipped++;
      continue;
    }

    const position = parseInt(posRaw);
    if (!position || isNaN(position)) { skipped++; continue; }

    if (!chrom || chrom.length > 5) { skipped++; continue; }

    // Skip symbolic ALT alleles (<DEL>, <CNV>, etc.) — no usable genotype
    if (altRaw.startsWith("<")) { skipped++; continue; }

    // ── Resolve rsID ──────────────────────────────────────
    // Use the ID field if it looks like an rsID, otherwise make a positional key
    let rsid: string;
    let originalRsid: string;

    if (idRaw && idRaw !== "." && idRaw !== "") {
      // VCF ID can be semicolon-separated (multiple IDs for one position)
      // Take the first rsID we find
      const ids    = idRaw.split(";");
      const rsIdent = ids.find(id => /^rs\d+$/i.test(id.trim()));
      if (rsIdent) {
        rsid         = rsIdent.trim().toLowerCase();
        originalRsid = rsIdent.trim();
      } else {
        // Use the first ID even if it's not an rsID (e.g. clinical IDs)
        rsid         = ids[0].trim().toLowerCase();
        originalRsid = ids[0].trim();
      }
    } else {
      // No ID — synthesise a key from chrom:pos:ref:alt
      // These won't match anything in the DB but will go to AI analysis
      rsid         = `${chrom}:${position}:${ref}:${altRaw.split(",")[0]}`;
      originalRsid = rsid;
    }

    // ── Decode genotype ───────────────────────────────────
    let genotype = "";

    if (cols.length > 9 && cols[8]) {
      // FORMAT field: GT:DP:GQ:... — GT is almost always first
      const formatFields = cols[8].split(":");
      const gtIdx        = formatFields.indexOf("GT");
      const dpIdx        = formatFields.indexOf("DP");
      const gqIdx        = formatFields.indexOf("GQ");
      const sampleData   = cols[sampleColIdx] || cols[9] || "";
      const sampleFields = sampleData.split(":");
      const gtRaw        = gtIdx >= 0 ? (sampleFields[gtIdx] || "") : (sampleFields[0] || "");

      // Parse depth and genotype quality
      const dp = dpIdx >= 0 && sampleFields[dpIdx] && sampleFields[dpIdx] !== "."
        ? parseInt(sampleFields[dpIdx]) : undefined;
      const gq = gqIdx >= 0 && sampleFields[gqIdx] && sampleFields[gqIdx] !== "."
        ? parseFloat(sampleFields[gqIdx]) : undefined;

      const resolved = resolveGenotype(gtRaw, ref, altRaw);
      genotype       = resolved.genotype;
      if (resolved.isPhased) phasedCount++;

      variants.push({
        rsid,
        chromosome:    chrom,
        position,
        genotype,
        ref_allele:    ref.substring(0, 10),
        alt_allele:    altRaw.split(",")[0].substring(0, 10),
        original_rsid: originalRsid,
        filter,
        qual,
        depth:     dp,
        gq,
        isPhased:  resolved.isPhased,
        allele1:   resolved.allele1,
        allele2:   resolved.allele2,
      });
      continue;
    }

    // Fallback: no FORMAT/SAMPLE cols — assume homozygous reference
    genotype = ref.length === 1 ? ref + ref : ref[0] + ref[0];

    // Fallback: no FORMAT/SAMPLE cols — assume homozygous reference
    genotype = ref.length === 1 ? ref + ref : ref[0] + ref[0];

    if (!genotype || genotype === "..") { skipped++; continue; }

    variants.push({
      rsid,
      chromosome:    chrom,
      position,
      genotype,
      ref_allele:    ref.substring(0, 10),
      alt_allele:    altRaw.split(",")[0].substring(0, 10),
      original_rsid: originalRsid,
      filter,
      qual,
      isPhased: false,
      allele1:  genotype[0] || "",
      allele2:  genotype[1] || genotype[0] || "",
    });
  }

  if (variants.length === 0) {
    return {
      success: false,
      error:   `No variants could be parsed from the VCF file. ${skipped} lines were skipped.`,
    };
  }

  return {
    success:     true,
    variants,
    sampleName,
    vcfVersion,
    totalLines,
    skipped,
    hasPhasing:  phasedCount > 0,
    phasedCount,
    // Compute depth statistics when DP is available
    ...computeDepthStats(variants),
  };
}

/**
 * Compute median DP across all variants and mean DP specifically
 * over the CYP2D6 locus (chr22:42,522,500–42,562,400 GRCh38 or
 * chr22:42,477,972–42,529,972 GRCh37/hg19).
 * Returns empty object if no variants have depth info.
 */
function computeDepthStats(variants: ParsedVariant[]): {
  medianDepth?:      number;
  cyp2d6LocusDepth?: number;
} {
  const allDepths = variants.map(v => v.depth).filter((d): d is number => d !== undefined && d > 0);
  if (allDepths.length === 0) return {};

  // Median
  const sorted = [...allDepths].sort((a, b) => a - b);
  const mid    = Math.floor(sorted.length / 2);
  const medianDepth = sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];

  // CYP2D6 locus depths — both GRCh38 and GRCh37 windows
  const cyp2d6Depths = variants
    .filter(v => {
      const c = v.chromosome.replace(/^chr/i, '');
      if (c !== '22') return false;
      return (v.position >= 42_522_500 && v.position <= 42_562_400) || // GRCh38
             (v.position >= 42_477_972 && v.position <= 42_529_972);   // GRCh37
    })
    .map(v => v.depth)
    .filter((d): d is number => d !== undefined && d > 0);

  const cyp2d6LocusDepth = cyp2d6Depths.length > 0
    ? cyp2d6Depths.reduce((a, b) => a + b, 0) / cyp2d6Depths.length
    : undefined;

  return { medianDepth, cyp2d6LocusDepth };
}

/**
 * Resolve a VCF genotype string (e.g. "0/1", "1|1", "0/2") into
 * a pair of nucleotide bases (e.g. "AG", "AA", "AT") plus phase info.
 *
 * VCF allele encoding:
 *   0 = REF allele
 *   1 = first ALT allele
 *   2 = second ALT allele (multi-allelic)
 *   . = missing
 *
 * Returns:
 *   genotype  — concatenated bases for backward-compat (e.g. "AG")
 *   allele1   — first haplotype base
 *   allele2   — second haplotype base
 *   isPhased  — true when the GT separator was "|"
 */
function resolveGenotype(
  gtRaw: string,
  ref:   string,
  altRaw: string,
): { genotype: string; allele1: string; allele2: string; isPhased: boolean } {
  const empty = { genotype: "", allele1: "", allele2: "", isPhased: false };
  if (!gtRaw || gtRaw === "." || gtRaw === "./." || gtRaw === ".|.") return empty;

  // Detect phasing BEFORE normalising — "|" means the lab phased this call
  const isPhased = gtRaw.includes("|");

  // Split on phased (|) or unphased (/) separator
  const alleleIndices = gtRaw.replace(/\|/g, "/").split("/");

  // Build allele lookup: 0→REF, 1→ALT[0], 2→ALT[1], etc.
  const alts    = altRaw.split(",");
  const alleles: string[] = [ref, ...alts];

  const resolved = alleleIndices.map(idx => {
    if (idx === ".") return "";
    const i = parseInt(idx);
    if (isNaN(i) || i >= alleles.length) return "";
    const allele = alleles[i];
    // Keep only single-nucleotide alleles; take first base of indels
    return allele && allele.length >= 1 ? allele[0].toUpperCase() : "";
  });

  const allele1  = resolved[0] || "";
  const allele2  = resolved[1] || resolved[0] || ""; // hemizygous fallback
  const genotype = allele1 + allele2;

  return { genotype, allele1, allele2, isPhased };
}

/**
 * Convert a VcfParseResult into the same format parseDnaFile() returns,
 * so the rest of the pipeline is format-agnostic.
 *
 * When a variant is phased (GT used "|"), allele1 and allele2 are stored
 * separately so buildGenotypeCalls can use true haplotype assignments
 * rather than guessing from alt-allele counts.
 */
export function vcfToGeneticData(result: VcfParseResult): {
  originalGeneticData: Record<string, {
    chromosome:    string;
    position:      number;
    genotype:      string;
    original_rsid: string;
    isPhased?:     boolean;
    allele1?:      string;
    allele2?:      string;
  }>;
  validVariants:  number;
  dataLinesCount: number;
} {
  const originalGeneticData: Record<string, {
    chromosome:    string;
    position:      number;
    genotype:      string;
    original_rsid: string;
    isPhased?:     boolean;
    allele1?:      string;
    allele2?:      string;
  }> = {};

  for (const v of result.variants) {
    if (!v.genotype) continue;
    originalGeneticData[v.rsid] = {
      chromosome:    v.chromosome,
      position:      v.position,
      genotype:      v.genotype,
      original_rsid: v.original_rsid,
      // Carry phase info through — buildGenotypeCalls will use it when present
      ...(v.isPhased && { isPhased: true, allele1: v.allele1, allele2: v.allele2 }),
    };
  }

  return {
    originalGeneticData,
    validVariants:  Object.keys(originalGeneticData).length,
    dataLinesCount: result.totalLines,
  };
}
