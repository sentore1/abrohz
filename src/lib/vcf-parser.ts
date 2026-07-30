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
  rsid:         string;
  chromosome:   string;
  position:     number;
  genotype:     string;   // e.g. "AG", "AA", "TT"
  ref_allele:   string;
  alt_allele:   string;
  original_rsid:string;
  filter:       string;   // PASS / . / other
  qual:         number | null;
}

export interface VcfParseResult {
  success:      true;
  variants:     ParsedVariant[];
  sampleName:   string | null;
  vcfVersion:   string | null;
  totalLines:   number;
  skipped:      number;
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
      const sampleData   = cols[sampleColIdx] || cols[9] || "";
      const sampleFields = sampleData.split(":");
      const gtRaw        = gtIdx >= 0 ? (sampleFields[gtIdx] || "") : (sampleFields[0] || "");

      genotype = resolveGenotype(gtRaw, ref, altRaw);
    }

    // Fallback: if no FORMAT/SAMPLE cols, try to infer from REF/ALT
    if (!genotype) {
      genotype = ref + ref; // assume homozygous reference as last resort
    }

    if (!genotype || genotype === "..") { skipped++; continue; }

    variants.push({
      rsid,
      chromosome:   chrom,
      position,
      genotype,
      ref_allele:   ref.substring(0, 10),
      alt_allele:   altRaw.split(",")[0].substring(0, 10),
      original_rsid:originalRsid,
      filter,
      qual,
    });
  }

  if (variants.length === 0) {
    return {
      success: false,
      error:   `No variants could be parsed from the VCF file. ${skipped} lines were skipped.`,
    };
  }

  return {
    success:    true,
    variants,
    sampleName,
    vcfVersion,
    totalLines,
    skipped,
  };
}

/**
 * Resolve a VCF genotype string (e.g. "0/1", "1|1", "0/2") into
 * a pair of nucleotide bases (e.g. "AG", "AA", "AT").
 *
 * VCF allele encoding:
 *   0 = REF allele
 *   1 = first ALT allele
 *   2 = second ALT allele (multi-allelic)
 *   . = missing
 */
function resolveGenotype(gtRaw: string, ref: string, altRaw: string): string {
  if (!gtRaw || gtRaw === "." || gtRaw === "./." || gtRaw === ".|.") return "";

  // Split on phased (|) or unphased (/) separator
  const alleleIndices = gtRaw.replace(/\|/g, "/").split("/");

  // Build allele lookup: 0→REF, 1→ALT[0], 2→ALT[1], etc.
  const alts  = altRaw.split(",");
  const alleles: string[] = [ref, ...alts];

  const resolved = alleleIndices.map(idx => {
    if (idx === ".") return "";
    const i = parseInt(idx);
    if (isNaN(i) || i >= alleles.length) return "";
    // Only use single-nucleotide alleles for genotype string
    const allele = alleles[i];
    return allele && allele.length === 1 ? allele.toUpperCase() : allele.substring(0, 1).toUpperCase();
  });

  return resolved.join("");
}

/**
 * Convert a VcfParseResult into the same format parseDnaFile() returns,
 * so the rest of the pipeline is format-agnostic.
 */
export function vcfToGeneticData(result: VcfParseResult): {
  originalGeneticData: Record<string, { chromosome: string; position: number; genotype: string; original_rsid: string }>;
  validVariants:       number;
  dataLinesCount:      number;
} {
  const originalGeneticData: Record<string, { chromosome: string; position: number; genotype: string; original_rsid: string }> = {};

  for (const v of result.variants) {
    if (!v.genotype) continue;
    originalGeneticData[v.rsid] = {
      chromosome:    v.chromosome,
      position:      v.position,
      genotype:      v.genotype,
      original_rsid: v.original_rsid,
    };
  }

  return {
    originalGeneticData,
    validVariants:  Object.keys(originalGeneticData).length,
    dataLinesCount: result.totalLines,
  };
}
