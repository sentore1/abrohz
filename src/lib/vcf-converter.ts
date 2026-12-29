/**
 * Flat-file → Minimal VCF Converter
 *
 * Converts the platform's internal `originalGeneticData` map (from 23andMe,
 * AncestryDNA, FTDNA, or any TSV/CSV flat file) into a minimal VCF 4.1 string
 * that PharmCAT can process.
 *
 * PharmCAT requirements:
 *   - ##fileformat=VCFv4.1 header
 *   - ##reference line (hg19 or hg38)
 *   - #CHROM POS ID REF ALT QUAL FILTER INFO FORMAT SAMPLE column layout
 *   - GT format field   phased (|) or unphased (/)
 *   - Only SNP positions; multi-allelic sites expressed as separate rows
 *
 * Limitations of this converter:
 *   - REF allele is inferred from the genotype (first base seen in population).
 *     For PharmCAT this is acceptable   the star-allele matching is rsID-based,
 *     not REF/ALT sequence–based.
 *   - No phasing information is available from flat files; all GTs are written
 *     as unphased (0/0, 0/1, 1/1). PharmCAT will apply population-based phasing.
 *   - Variants with no rsID (position-only keys) are omitted   PharmCAT cannot
 *     match them to star alleles.
 *   - Structural variants / indels (genotype containing I or D) are omitted.
 *
 * Output is a valid VCF string that fits in memory (<500 KB for typical
 * 23andMe/AncestryDNA files after PGx-only filtering).
 */

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface FlatVariant {
  chromosome:    string;
  position:      number;
  genotype:      string;    // e.g. "AG", "CT", "AA"
  original_rsid: string;
  isPhased?:     boolean;
  allele1?:      string;
  allele2?:      string;
}

export interface ConversionResult {
  vcf:            string;
  variantsWritten: number;
  variantsSkipped: number;
  warnings:       string[];
}

// ─────────────────────────────────────────────────────────────
// CPIC PGx rsID allowlist
// Only these rsIDs matter for PharmCAT   writing all 600K variants
// from a 23andMe file would be wasteful and would hit PharmCAT's
// file-size limits. This list covers all CPIC Level A/B gene panels.
// ─────────────────────────────────────────────────────────────

const PGX_RSID_SET = new Set([
  // CYP2D6
  'rs3892097','rs5030655','rs1061282','rs5030855','rs28371725','rs16947',
  'rs1135840','rs1058164','rs28371706',
  // CYP2C19
  'rs4244285','rs4986894','rs12248560','rs17882687','rs28371659','rs3758581',
  // CYP2C9
  'rs1799853','rs1057910','rs2256871','rs7900194',
  // CYP3A5
  'rs776746','rs10264272','rs41303343',
  // DPYD
  'rs3935071','rs56038462','rs67376798','rs55886062',
  // TPMT
  'rs1800460','rs1142345','rs1800462','rs1800584','rs72552740',
  // SLCO1B1
  'rs4149056','rs2306283','rs4363657','rs4149015',
  // UGT1A1
  'rs8175347','rs4148323','rs3064744',
  // CYP1A2
  'rs762551',
  // VKORC1
  'rs9923231','rs9934438','rs2359612','rs8050894',
  // HLA proxies
  'rs2395029','rs3909184','rs9263726','rs114005565','rs2844682','rs3130931',
  'rs1061235','rs1633021','rs2523393','rs1264457',
  // G6PD
  'rs1050828','rs1050829','rs5030868','rs72554665','rs137852328','rs78478128',
  // NUDT15
  'rs116855232','rs746071566','rs28931584','rs753425758','rs147390019',
  // CYP2B6
  'rs3745274','rs2279343','rs28399499','rs3211371','rs4803419','rs35303484',
  // NAT2
  'rs1801280','rs1799929','rs1799930','rs1208','rs1799931','rs1801279',
  // CYP2A6
  'rs1137115','rs5031016','rs28399454','rs1809810','rs8192719','rs56256500',
  // F5, F2
  'rs6025','rs6027','rs1799963',
  // IFNL3
  'rs12979860','rs8099917',
  // MT-RNR1
  'rs267606617','rs28358581',
  // SLC6A4, HTR2A, OPRM1
  'rs25531','rs4795541','rs2066713',
  'rs6311','rs6313','rs7997012',
  'rs1799971','rs510769',
]);

// ─────────────────────────────────────────────────────────────
// Genotype → REF/ALT/GT derivation
// ─────────────────────────────────────────────────────────────

/**
 * Given a two-base genotype string (e.g. "AG") and the rsID, derive:
 *   REF   the reference allele (lexicographically first base used as proxy)
 *   ALT   the alternate allele (second unique base, or "." if homozygous ref)
 *   GT    VCF genotype field (0/0, 0/1, 1/1)
 *
 * For PharmCAT, the REF/ALT distinction is secondary to the rsID match.
 * We use the convention: REF = lexicographically first allele observed.
 */
function derivVcfFields(genotype: string): {
  ref: string; alt: string; gt: string; valid: boolean;
} {
  const invalid = { ref: ".", alt: ".", gt: "./.", valid: false };
  if (!genotype || genotype.length < 1) return invalid;

  // Normalise   take first two characters, uppercase
  const g = genotype.replace(/[^ATCGatcg]/g, "").toUpperCase();
  if (g.length === 0) return invalid;

  const a1 = g[0];
  const a2 = g[1] ?? g[0]; // hemizygous → homozygous

  if (!a1 || !a2) return invalid;

  // Determine REF and ALT
  // Convention: REF = lexicographically first of the two alleles
  const [ref, alt] = a1 <= a2 ? [a1, a2] : [a2, a1];

  let gt: string;
  if (a1 === a2) {
    // Homozygous
    gt = a1 === ref ? "0/0" : "1/1";
  } else {
    // Heterozygous
    gt = "0/1";
  }

  return { ref, alt, gt, valid: true };
}

// ─────────────────────────────────────────────────────────────
// Main converter
// ─────────────────────────────────────────────────────────────

/**
 * Convert a flat `originalGeneticData` map to a minimal VCF string.
 *
 * @param originalGeneticData  The parsed variant map from parseDnaFile()
 * @param sampleName           Sample name for the VCF column header
 * @param filterToPgx          If true (default), only emit PGx rsIDs   keeps
 *                             the VCF tiny and within PharmCAT's limits.
 *                             Set false to emit all variants (not recommended).
 */
export function flatToMinimalVcf(
  originalGeneticData: Record<string, FlatVariant>,
  sampleName = "SAMPLE",
  filterToPgx = true,
): ConversionResult {
  const warnings: string[] = [];
  let written  = 0;
  let skipped  = 0;

  // ── Collect rows ───────────────────────────────────────────
  // Sort by chromosome then position for PharmCAT compatibility.
  const rows: string[] = [];

  // Chromosome sort order: 1–22, X, Y, MT
  const chromOrder = (c: string): number => {
    const n = parseInt(c);
    if (!isNaN(n)) return n;
    if (c === 'X') return 23;
    if (c === 'Y') return 24;
    if (c === 'MT' || c === 'M') return 25;
    return 99;
  };

  const entries = Object.entries(originalGeneticData).sort(([, a], [, b]) => {
    const ca = chromOrder(a.chromosome);
    const cb = chromOrder(b.chromosome);
    if (ca !== cb) return ca - cb;
    return a.position - b.position;
  });

  for (const [rsid, v] of entries) {
    // Skip position-only keys (no rsID)   PharmCAT can't use them
    if (!rsid.startsWith('rs') && !rsid.match(/^rs\d+$/i)) {
      skipped++;
      continue;
    }

    // PGx filter
    if (filterToPgx && !PGX_RSID_SET.has(rsid.toLowerCase())) {
      skipped++;
      continue;
    }

    // Skip indels / structural variants
    const genotype = (v.genotype || "").toUpperCase().replace(/[^ATCG]/g, "");
    if (genotype.length === 0) { skipped++; continue; }

    const { ref, alt, gt, valid } = derivVcfFields(genotype);
    if (!valid) { skipped++; continue; }

    const chrom = `chr${v.chromosome.replace(/^chr/i, "")}`;
    const pos   = v.position;

    // If phased data is available (from VCF-sourced flat conversion), use it
    let gtField = gt;
    if (v.isPhased && v.allele1 && v.allele2) {
      const a1Idx = v.allele1.toUpperCase() === ref ? "0" : "1";
      const a2Idx = v.allele2.toUpperCase() === ref ? "0" : "1";
      gtField = `${a1Idx}|${a2Idx}`;
    }

    // VCF row: CHROM POS ID REF ALT QUAL FILTER INFO FORMAT SAMPLE
    rows.push(
      [chrom, pos, rsid, ref, alt === ref ? "." : alt, ".", "PASS", ".", "GT", gtField].join("\t")
    );
    written++;
  }

  if (written === 0) {
    warnings.push("No PGx variants found in the flat file. PharmCAT will use reference (*1/*1) for all genes.");
  }

  // ── Build VCF header ───────────────────────────────────────
  const header = [
    "##fileformat=VCFv4.1",
    "##source=4DNA-flat-to-vcf-converter",
    "##reference=hg19",           // 23andMe / AncestryDNA use hg19 coordinates
    '##INFO=<ID=.,Number=0,Type=Flag,Description="No INFO fields">',
    '##FORMAT=<ID=GT,Number=1,Type=String,Description="Genotype">',
    `#CHROM\tPOS\tID\tREF\tALT\tQUAL\tFILTER\tINFO\tFORMAT\t${sampleName}`,
  ].join("\n");

  const vcf = header + "\n" + rows.join("\n") + (rows.length > 0 ? "\n" : "");

  return { vcf, variantsWritten: written, variantsSkipped: skipped, warnings };
}

/**
 * Quick check: does the originalGeneticData map contain enough PGx rsIDs
 * to make a PharmCAT conversion worthwhile (at least 3 known PGx positions)?
 */
export function hasPgxVariants(
  originalGeneticData: Record<string, { chromosome: string; position: number; genotype: string }>
): boolean {
  let count = 0;
  for (const rsid of Object.keys(originalGeneticData)) {
    if (PGX_RSID_SET.has(rsid.toLowerCase())) {
      count++;
      if (count >= 3) return true;
    }
  }
  return false;
}
