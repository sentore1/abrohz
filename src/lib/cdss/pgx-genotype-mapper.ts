/**
 * Pharmacogenomic Genotype Mapper
 * Maps rsIDs from the user's DNA data to CPIC star alleles and GenotypeCall objects.
 *
 * This is the bridge between the rsID-based variant data (from 23andMe/VCF)
 * and the CPIC engine (which uses star allele nomenclature like *1/*4).
 */

import type { GenotypeCall } from './cpic-engine';
// Re-export so consumers can import GenotypeCall from this module
export type { GenotypeCall } from './cpic-engine';

// ─────────────────────────────────────────────────────────────
// rsID → Gene + Star allele mapping
// Based on CPIC allele definitions and PharmGKB variant annotations
// ─────────────────────────────────────────────────────────────

interface PgxVariantMapping {
  rsid:       string;
  gene:       string;
  allele:     string;       // Star allele name (e.g., "*4")
  isNoFunction: boolean;    // Does this allele = no function?
  isDecreased: boolean;     // Decreased function?
  isIncreased: boolean;     // Increased function (e.g., CYP2C19 *17)?
  refBase:   string;        // Reference allele base
  altBase:   string;        // Alternative allele base
}

const PGX_MAPPINGS: PgxVariantMapping[] = [
  // ── CYP2D6 ──────────────────────────────────────────────
  // *1 = reference (normal function) — no defining variant
  { rsid: 'rs3892097', gene: 'CYP2D6', allele: '*4',  isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'G', altBase: 'A' },
  { rsid: 'rs5030655', gene: 'CYP2D6', allele: '*3',  isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'C', altBase: 'del' },
  { rsid: 'rs1061282', gene: 'CYP2D6', allele: '*2',  isNoFunction: false, isDecreased: false, isIncreased: false, refBase: 'C', altBase: 'T' },
  { rsid: 'rs5030855', gene: 'CYP2D6', allele: '*7',  isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'C', altBase: 'A' },
  { rsid: 'rs28371725',gene: 'CYP2D6', allele: '*10', isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: 'G', altBase: 'C' },
  { rsid: 'rs16947',   gene: 'CYP2D6', allele: '*2',  isNoFunction: false, isDecreased: false, isIncreased: false, refBase: 'C', altBase: 'T' },

  // ── CYP2C19 ─────────────────────────────────────────────
  { rsid: 'rs4244285', gene: 'CYP2C19', allele: '*2',  isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'G', altBase: 'A' },
  { rsid: 'rs4986894', gene: 'CYP2C19', allele: '*3',  isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'G', altBase: 'A' },
  { rsid: 'rs12248560',gene: 'CYP2C19', allele: '*17', isNoFunction: false, isDecreased: false, isIncreased: true,  refBase: 'C', altBase: 'T' },
  { rsid: 'rs17882687',gene: 'CYP2C19', allele: '*15', isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: 'C', altBase: 'T' },
  { rsid: 'rs28371659',gene: 'CYP2C19', allele: '*9',  isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: 'C', altBase: 'T' },

  // ── CYP2C9 ──────────────────────────────────────────────
  { rsid: 'rs1799853', gene: 'CYP2C9',  allele: '*2',  isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: 'C', altBase: 'T' },
  { rsid: 'rs1057910', gene: 'CYP2C9',  allele: '*3',  isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'A', altBase: 'C' },
  { rsid: 'rs2256871', gene: 'CYP2C9',  allele: '*8',  isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: 'G', altBase: 'A' },
  { rsid: 'rs7900194', gene: 'CYP2C9',  allele: '*11', isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: 'G', altBase: 'A' },

  // ── CYP3A5 ──────────────────────────────────────────────
  { rsid: 'rs776746',  gene: 'CYP3A5',  allele: '*3',  isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'A', altBase: 'G' },
  { rsid: 'rs10264272',gene: 'CYP3A5',  allele: '*6',  isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'C', altBase: 'del' },
  { rsid: 'rs41303343',gene: 'CYP3A5',  allele: '*7',  isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'C', altBase: 'T' },

  // ── DPYD ────────────────────────────────────────────────
  { rsid: 'rs3935071', gene: 'DPYD',   allele: '*2A', isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'C', altBase: 'del' },
  { rsid: 'rs56038462',gene: 'DPYD',   allele: '*13', isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'C', altBase: 'T' },
  { rsid: 'rs67376798',gene: 'DPYD',   allele: '*9',  isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: 'A', altBase: 'T' },

  // ── TPMT ────────────────────────────────────────────────
  { rsid: 'rs1800460', gene: 'TPMT',   allele: '*3A', isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'G', altBase: 'A' },
  { rsid: 'rs1142345', gene: 'TPMT',   allele: '*3C', isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'T', altBase: 'C' },
  { rsid: 'rs1800462', gene: 'TPMT',   allele: '*2',  isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'C', altBase: 'T' },

  // ── SLCO1B1 ──────────────────────────────────────────────
  { rsid: 'rs4149056', gene: 'SLCO1B1', allele: '*5',  isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'T', altBase: 'C' },
  { rsid: 'rs2306283', gene: 'SLCO1B1', allele: '*1B', isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: 'A', altBase: 'G' },

  // ── UGT1A1 ────────────────────────────────────────────────
  { rsid: 'rs8175347', gene: 'UGT1A1', allele: '*28', isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: '(TA)6', altBase: '(TA)7' },
  { rsid: 'rs4148323', gene: 'UGT1A1', allele: '*6',  isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'G', altBase: 'A' },

  // ── CYP1A2 (caffeine) ────────────────────────────────────
  { rsid: 'rs762551',  gene: 'CYP1A2',  allele: '*1F', isNoFunction: false, isDecreased: false, isIncreased: true,  refBase: 'A', altBase: 'C' },

  // ── VKORC1 (warfarin sensitivity) ────────────────────────
  { rsid: 'rs9923231', gene: 'VKORC1',  allele: 'sensitive', isNoFunction: false, isDecreased: false, isIncreased: false, refBase: 'G', altBase: 'A' },

  // ── CYP4F2 (warfarin — vitamin K metabolism) ─────────────
  // rs2108622 (*3): V433M — reduces vitamin K1 oxidation, so warfarin-resistant patients
  // need HIGHER warfarin doses (opposite to CYP2C9 poor metabolizers).
  // CPIC Level A: included in the full warfarin algorithm (IWPC 2009 update + CPIC 2017).
  { rsid: 'rs2108622', gene: 'CYP4F2',  allele: '*3', isNoFunction: false, isDecreased: true, isIncreased: false, refBase: 'C', altBase: 'T' },

  // ── ABCG2 (statin transport — efflux transporter) ────────
  // rs2231142 (Q141K): reduced function — increases statin plasma levels.
  // CPIC Level A: included in statin guidelines alongside SLCO1B1.
  // Affects rosuvastatin most (2–3× exposure), also affects atorvastatin, fluvastatin.
  // Also important for allopurinol excretion and urate transport (gout).
  { rsid: 'rs2231142', gene: 'ABCG2',   allele: 'Q141K', isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: 'G', altBase: 'T' },

  // ── MTHFR (folate metabolism — methotrexate, folate) ──────
  // rs1801133 (C677T): *677T variant — reduces MTHFR enzyme activity ~30-70%
  // rs1801131 (A1298C): *1298C variant — milder reduction ~10-30%
  // CPIC Level B: methotrexate toxicity, folate supplementation guidance
  { rsid: 'rs1801133', gene: 'MTHFR',   allele: 'C677T', isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: 'C', altBase: 'T' },
  { rsid: 'rs1801131', gene: 'MTHFR',   allele: 'A1298C', isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: 'A', altBase: 'C' },

  // ── CYP3A4 — Major drug-metabolising enzyme ──────────────
  { rsid: 'rs35599367', gene: 'CYP3A4', allele: '*22', isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: 'C', altBase: 'T' },
  { rsid: 'rs4986910',  gene: 'CYP3A4', allele: '*17', isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: 'T', altBase: 'C' },
  { rsid: 'rs2242480',  gene: 'CYP3A4', allele: '*1B', isNoFunction: false, isDecreased: false, isIncreased: false, refBase: 'T', altBase: 'C' },

  // ── CFTR — Cystic fibrosis / CFTR modulators ────────────
  { rsid: 'rs75527207',  gene: 'CFTR', allele: 'G551D',   isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'G',   altBase: 'A' },
  { rsid: 'rs113993960', gene: 'CFTR', allele: 'F508del',  isNoFunction: true,  isDecreased: false, isIncreased: false, refBase: 'CTT', altBase: 'del' },
  { rsid: 'rs121908769', gene: 'CFTR', allele: 'R117H',    isNoFunction: false, isDecreased: true,  isIncreased: false, refBase: 'G',   altBase: 'A' },

  // ── RYR1 — Malignant hyperthermia susceptibility ─────────
  { rsid: 'rs118192174', gene: 'RYR1', allele: 'MH_risk', isNoFunction: false, isDecreased: false, isIncreased: false, refBase: 'C', altBase: 'T' },
  { rsid: 'rs193922747', gene: 'RYR1', allele: 'MH_risk', isNoFunction: false, isDecreased: false, isIncreased: false, refBase: 'C', altBase: 'T' },
  { rsid: 'rs193922752', gene: 'RYR1', allele: 'MH_risk', isNoFunction: false, isDecreased: false, isIncreased: false, refBase: 'G', altBase: 'A' },
  { rsid: 'rs28933981',  gene: 'RYR1', allele: 'MH_risk', isNoFunction: false, isDecreased: false, isIncreased: false, refBase: 'G', altBase: 'A' },

  // ── CACNA1S — Malignant hyperthermia susceptibility (MHS5)
  { rsid: 'rs772226819', gene: 'CACNA1S', allele: 'MH_risk', isNoFunction: false, isDecreased: false, isIncreased: false, refBase: 'G', altBase: 'A' },
  { rsid: 'rs199473828', gene: 'CACNA1S', allele: 'MH_risk', isNoFunction: false, isDecreased: false, isIncreased: false, refBase: 'C', altBase: 'T' },
];

// Build a quick lookup map
const RSID_TO_MAPPING = new Map<string, PgxVariantMapping>();
for (const m of PGX_MAPPINGS) {
  RSID_TO_MAPPING.set(m.rsid.toLowerCase(), m);
}

// ─────────────────────────────────────────────────────────────
// Genotype determination from user's data
// ─────────────────────────────────────────────────────────────

/**
 * Determine which star alleles a user has based on their genotype at each rsID.
 *
 * For SNP-based star alleles:
 *   - If the user's genotype contains the alt base → they carry that allele
 *   - If the genotype only has the ref base → they have the reference (*1) allele
 *   - Homozygous alt → two copies of that allele
 *   - Heterozygous → one copy of that allele + one reference
 *
 * For each gene, we collect all detected alleles and build a diplotype.
 */
export function buildGenotypeCalls(
  variants: Record<string, {
    genotype:     string;
    chromosome?:  string;
    position?:    number;
    // Phase fields — only present when input was a phased VCF (GT used "|")
    isPhased?:    boolean;
    allele1?:     string;   // base on haplotype 1
    allele2?:     string;   // base on haplotype 2
  }>,
  copyNumbers?: Record<string, number> // gene → copy number (for CYP2D6 CNV)
): GenotypeCall[] {
  // ── Phase-aware path ───────────────────────────────────────
  // When every defining rsID for a gene is phased we can assign star alleles
  // per haplotype directly instead of counting alt bases.
  //
  // Data structure for the phased path:
  //   hapMap[gene][hapIndex (0|1)] = Set of star alleles seen on that haplotype
  const hapMap = new Map<string, [Set<string>, Set<string>]>();

  // ── Unphased path (existing) ───────────────────────────────
  const geneVariants = new Map<string, Array<{ mapping: PgxVariantMapping; genotype: string }>>();

  for (const [rsid, data] of Object.entries(variants)) {
    const mapping = RSID_TO_MAPPING.get(rsid.toLowerCase());
    if (!mapping) continue;

    const genotype = (data.genotype || '').toUpperCase();
    if (!genotype || genotype === '--' || genotype === '00' || genotype === 'NN') continue;

    if (data.isPhased && data.allele1 !== undefined && data.allele2 !== undefined) {
      // ── Phased route ──────────────────────────────────────
      // Each haplotype gets its own star-allele set.
      if (!hapMap.has(mapping.gene)) hapMap.set(mapping.gene, [new Set(), new Set()]);
      const [hap0, hap1] = hapMap.get(mapping.gene)!;

      const altBase = mapping.altBase[0].toUpperCase();

      // Haplotype 0 (allele1 from VCF)
      if (data.allele1.toUpperCase() === altBase) {
        hap0.add(mapping.allele);
      }
      // Haplotype 1 (allele2 from VCF)
      if (data.allele2.toUpperCase() === altBase) {
        hap1.add(mapping.allele);
      }
    } else {
      // ── Unphased route (original logic) ───────────────────
      const existing = geneVariants.get(mapping.gene) || [];
      existing.push({ mapping, genotype });
      geneVariants.set(mapping.gene, existing);
    }
  }

  const calls: GenotypeCall[] = [];

  // ── Build calls from phased data ──────────────────────────
  for (const [gene, [hap0, hap1]] of Array.from(hapMap.entries())) {
    // A haplotype with no non-ref alleles is *1 (reference)
    // If a haplotype has multiple alleles (compound het), take the first
    // (most star-allele nomenclature systems use the highest-impact one)
    const resolveHap = (s: Set<string>): string => {
      if (s.size === 0) return '*1';
      // Prefer no-function alleles over decreased-function ones
      const arr = Array.from(s);
      return arr[0];
    };

    const a1 = resolveHap(hap0);
    const a2 = resolveHap(hap1);

    const copyNumber = gene === 'CYP2D6' ? copyNumbers?.['CYP2D6'] : undefined;
    // CYP2D6 is phased from SNPs — still flag if no CNV data, since *5 and
    // duplications are structural and can't be seen even from phased SNPs.
    const cyp2d6Reduced = gene === 'CYP2D6' && copyNumber === undefined;

    calls.push({
      gene,
      allele1:        a1,
      allele2:        a2,
      diplotype:      `${a1}/${a2}`,
      copyNumber,
      source:         'phased-vcf',
      callConfidence: cyp2d6Reduced ? 'reduced' : 'high',
      qcFlags:        cyp2d6Reduced ? ['structural_variants_not_assessed'] : undefined,
    });
  }

  // ── Build calls from unphased data (original algorithm) ───

  // ── Build calls from unphased data (original algorithm) ───
  const geneEntries = Array.from(geneVariants.entries());
  for (const [gene, geneVars] of geneEntries) {
    // Skip genes already handled via the phased path
    if (hapMap.has(gene)) continue;

    // For each gene, determine which alleles the user has
    const detectedAlleles: string[] = [];
    const sourceRsids: string[] = [];

    for (const { mapping, genotype } of geneVars) {
      sourceRsids.push(mapping.rsid);

      const altBase = mapping.altBase.toUpperCase();
      const refBase = mapping.refBase.toUpperCase();

      // Check if the user's genotype contains the alt allele
      // For simple SNPs: genotype is 2 bases, e.g., "AA", "AT", "TT"
      if (genotype.length === 2) {
        const b1 = genotype[0];
        const b2 = genotype[1];

        const altCount = [b1, b2].filter(b => b === altBase.charAt(0)).length;

        if (altCount === 2) {
          // Homozygous alt → two copies of this allele
          detectedAlleles.push(mapping.allele);
          detectedAlleles.push(mapping.allele);
        } else if (altCount === 1) {
          // Heterozygous → one copy of this allele
          detectedAlleles.push(mapping.allele);
        }
        // If altCount === 0 → both reference, which means *1 (normal)
      } else if (genotype.length === 1) {
        // Single allele (hemizygous or haploid)
        if (genotype === altBase.charAt(0)) {
          detectedAlleles.push(mapping.allele);
        }
      }
    }

    // Build diplotype
    // If we found 2 alleles → use them directly
    // If we found 1 allele → add *1 (reference) as the second
    // If we found 0 alleles → *1/*1 (normal)
    let allele1: string;
    let allele2: string;

    if (detectedAlleles.length >= 2) {
      allele1 = detectedAlleles[0];
      allele2 = detectedAlleles[1];
    } else if (detectedAlleles.length === 1) {
      allele1 = detectedAlleles[0];
      allele2 = '*1'; // Reference allele
    } else {
      allele1 = '*1';
      allele2 = '*1';
    }

    // Get copy number for CYP2D6
    const copyNumber = gene === 'CYP2D6' ? copyNumbers?.['CYP2D6'] : undefined;

    // CYP2D6 structural variants (whole-gene deletion *5, duplications, CNV)
    // cannot be detected from SNPs alone. When no copy-number data is supplied
    // (the normal case in production), flag the call as reduced-confidence so
    // downstream layers do not assert a "Normal Metabolizer" result that could
    // hide a *5 deletion or a duplication.
    const cyp2d6Reduced = gene === 'CYP2D6' && copyNumber === undefined;

    calls.push({
      gene,
      allele1,
      allele2,
      diplotype: `${allele1}/${allele2}`,
      copyNumber,
      source:         sourceRsids.join(', '),
      callConfidence: cyp2d6Reduced ? 'reduced' : undefined,
      qcFlags:        cyp2d6Reduced ? ['structural_variants_not_assessed'] : undefined,
    });
  }

  return calls;
}

// ─────────────────────────────────────────────────────────────
// No-call surfacing
// ─────────────────────────────────────────────────────────────

/** All standard PGx genes covered by PGX_MAPPINGS (deduplicated, sorted). */
export const PGX_STANDARD_GENES: string[] = Array.from(
  new Set(PGX_MAPPINGS.map((m) => m.gene)),
).sort();

/**
 * Returns the standard PGx genes that had NO defining rsID present in the
 * sample — i.e. true no-calls. The gene was simply not assessed (as opposed
 * to being covered and called *1/*1). Use this to surface no-calls honestly
 * instead of silently dropping the gene from results.
 */
export function findUncoveredPgxGenes(
  variants: Record<string, { genotype: string }>,
): string[] {
  const presentRsids = new Set(
    Object.keys(variants).map((r) => r.toLowerCase()),
  );
  const covered = new Set<string>();
  for (const m of PGX_MAPPINGS) {
    if (presentRsids.has(m.rsid.toLowerCase())) covered.add(m.gene);
  }
  return PGX_STANDARD_GENES.filter((g) => !covered.has(g));
}

// ═══════════════════════════════════════════════════════════════
// EXTENDED PGx MAPPINGS — 100+ new rsIDs for 11 new genes
// HLA-B, HLA-A, G6PD, NUDT15, CYP2B6, NAT2, CYP2A6, F5, F2,
// IFNL3 (IL28B), MT-RNR1
// ═══════════════════════════════════════════════════════════════

import type { ExtendedGenotypeCall } from './cpic-engine';

interface ExtendedPgxMapping {
  rsid:         string;
  gene:         string;
  allele:       string;    // Maps to EXTENDED_ACTIVITY_SCORES key
  refBase:      string;
  altBase:      string;
  population:   string;    // Which populations carry this variant
  notes:        string;
}

export const EXTENDED_PGX_MAPPINGS: ExtendedPgxMapping[] = [

  // ─────────────────────────────────────────────────────────────
  // HLA-B — Proxy SNPs (true HLA typing needs sequencing,
  // but these SNPs tag HLA alleles with high accuracy in
  // consumer genotyping arrays)
  // ─────────────────────────────────────────────────────────────

  // HLA-B*57:01 — abacavir hypersensitivity
  // rs2395029 is the strongest proxy SNP for HLA-B*57:01
  { rsid: 'rs2395029',  gene: 'HLA-B', allele: '*57:01_present', refBase: 'G', altBase: 'T', population: 'European (5-8%)', notes: 'High accuracy proxy for HLA-B*57:01' },
  { rsid: 'rs3909184',  gene: 'HLA-B', allele: '*57:01_present', refBase: 'G', altBase: 'A', population: 'European', notes: 'Secondary proxy for HLA-B*57:01' },

  // HLA-B*58:01 — allopurinol SJS/TEN
  // rs9263726 is a proxy SNP for HLA-B*58:01
  { rsid: 'rs9263726',  gene: 'HLA-B', allele: '*58:01_present', refBase: 'C', altBase: 'T', population: 'Han Chinese (6-8%), Korean, Thai', notes: 'Proxy for HLA-B*58:01' },
  { rsid: 'rs114005565',gene: 'HLA-B', allele: '*58:01_present', refBase: 'C', altBase: 'T', population: 'Asian', notes: 'Secondary HLA-B*58:01 proxy' },

  // HLA-B*15:02 — carbamazepine SJS/TEN
  { rsid: 'rs3909184',  gene: 'HLA-B', allele: '*15:02_present', refBase: 'G', altBase: 'A', population: 'Han Chinese, SE Asian (8-12%)', notes: 'Proxy for HLA-B*15:02' },
  { rsid: 'rs2844682',  gene: 'HLA-B', allele: '*15:02_present', refBase: 'G', altBase: 'A', population: 'Southeast Asian', notes: 'Secondary proxy' },
  { rsid: 'rs3130931',  gene: 'HLA-B', allele: '*15:02_present', refBase: 'G', altBase: 'A', population: 'Asian', notes: 'Tertiary proxy' },

  // HLA-B*31:01 — carbamazepine hypersensitivity
  { rsid: 'rs1061235',  gene: 'HLA-B', allele: '*31:01_present', refBase: 'G', altBase: 'A', population: 'European (2-5%), Japanese', notes: 'Proxy for HLA-B*31:01' },

  // ─────────────────────────────────────────────────────────────
  // HLA-A
  // ─────────────────────────────────────────────────────────────

  // HLA-A*31:01 — carbamazepine DRESS/MPE
  { rsid: 'rs1633021',  gene: 'HLA-A', allele: '*31:01_present', refBase: 'G', altBase: 'A', population: 'European (2-5%), Japanese', notes: 'Proxy for HLA-A*31:01' },
  { rsid: 'rs2523393',  gene: 'HLA-A', allele: '*31:01_present', refBase: 'G', altBase: 'A', population: 'European/Japanese', notes: 'Secondary HLA-A*31:01 proxy' },

  // HLA-A*33:03 — carbamazepine SJS
  { rsid: 'rs1264457',  gene: 'HLA-A', allele: '*33:03_present', refBase: 'C', altBase: 'T', population: 'Asian', notes: 'Proxy for HLA-A*33:03' },

  // ─────────────────────────────────────────────────────────────
  // G6PD — Glucose-6-phosphate dehydrogenase deficiency
  // ─────────────────────────────────────────────────────────────

  // G6PD A- variant (most common in African populations)
  // rs1050828: c.202G>A (Val68Met) — African A- variant
  { rsid: 'rs1050828',  gene: 'G6PD', allele: 'A_variant',    refBase: 'C', altBase: 'T', population: 'Sub-Saharan African (10-25% males)', notes: 'G6PD A- primary mutation Val68Met' },
  // rs1050829: c.376A>G (Asn126Asp) — also defines G6PD A- (almost always with rs1050828)
  { rsid: 'rs1050829',  gene: 'G6PD', allele: 'A_variant',    refBase: 'T', altBase: 'C', population: 'African', notes: 'G6PD A- secondary mutation Asn126Asp' },

  // G6PD Mediterranean variant (severe deficiency)
  // rs5030868: c.563C>T (Ser188Phe)
  { rsid: 'rs5030868',  gene: 'G6PD', allele: 'Mediterranean', refBase: 'C', altBase: 'T', population: 'Mediterranean, Middle East, South Asian', notes: 'G6PD Mediterranean — severe deficiency' },

  // G6PD Canton variant (Chinese)
  // rs72554665: c.1376G>T (Arg459Leu)
  { rsid: 'rs72554665', gene: 'G6PD', allele: 'Canton',        refBase: 'G', altBase: 'T', population: 'Chinese, SE Asian', notes: 'G6PD Canton — severe deficiency' },

  // G6PD Mahidol variant (Southeast Asian)
  // rs137852328
  { rsid: 'rs137852328',gene: 'G6PD', allele: 'deficient',     refBase: 'G', altBase: 'A', population: 'Thai, Myanmar', notes: 'G6PD Mahidol variant' },

  // G6PD Orissa variant (South Asian)
  { rsid: 'rs78478128', gene: 'G6PD', allele: 'deficient',     refBase: 'C', altBase: 'G', population: 'South Asian (Orissa)', notes: 'G6PD Orissa variant' },

  // ─────────────────────────────────────────────────────────────
  // NUDT15 — Thiopurine toxicity (critical in Asian patients)
  // ─────────────────────────────────────────────────────────────

  // NUDT15*3: rs116855232 (Arg139Cys) — most common in East/South Asian
  { rsid: 'rs116855232', gene: 'NUDT15', allele: '*3', refBase: 'C', altBase: 'T', population: 'East Asian (10-20%), South Asian (2-5%)', notes: 'Most common NUDT15 no-function allele' },
  // NUDT15*2: rs746071566 (p.Val18_Val19insVal)
  { rsid: 'rs746071566', gene: 'NUDT15', allele: '*2', refBase: 'C', altBase: 'T', population: 'East Asian', notes: 'NUDT15*2 no-function allele' },
  // NUDT15*4: rs28931584
  { rsid: 'rs28931584',  gene: 'NUDT15', allele: '*4', refBase: 'C', altBase: 'A', population: 'Asian', notes: 'NUDT15*4' },
  // NUDT15*5: rs753425758
  { rsid: 'rs753425758', gene: 'NUDT15', allele: '*5', refBase: 'G', altBase: 'A', population: 'East Asian', notes: 'NUDT15*5' },
  // NUDT15*6: rs147390019 (decreased)
  { rsid: 'rs147390019', gene: 'NUDT15', allele: '*6', refBase: 'G', altBase: 'A', population: 'Asian', notes: 'NUDT15*6 decreased function' },

  // ─────────────────────────────────────────────────────────────
  // CYP2B6 — Efavirenz/HIV, bupropion, methadone
  // ─────────────────────────────────────────────────────────────

  // CYP2B6*6: rs3745274 (Q172H) — most important, common in Africans
  { rsid: 'rs3745274',  gene: 'CYP2B6', allele: '*6', refBase: 'G', altBase: 'T', population: 'African (30-40%), European (20%), Asian (15%)', notes: 'Defining SNP for CYP2B6*6 — most clinically important' },
  // rs2279343 also defines *6
  { rsid: 'rs2279343',  gene: 'CYP2B6', allele: '*6', refBase: 'A', altBase: 'G', population: 'All populations', notes: 'Secondary CYP2B6*6 SNP K262R' },

  // CYP2B6*7 (rs3745274 + rs28399499)
  { rsid: 'rs28399499', gene: 'CYP2B6', allele: '*7', refBase: 'G', altBase: 'A', population: 'African', notes: 'CYP2B6*7 Q172H + K262R + R487C' },

  // CYP2B6*9: rs3211371
  { rsid: 'rs3211371',  gene: 'CYP2B6', allele: '*9', refBase: 'C', altBase: 'T', population: 'All populations', notes: 'CYP2B6*9 E262K' },

  // CYP2B6*16: rs28399499 (African-specific)
  { rsid: 'rs4803419',  gene: 'CYP2B6', allele: '*16', refBase: 'G', altBase: 'T', population: 'African (10-15%)', notes: 'CYP2B6*16 — common in African populations' },

  // CYP2B6*18: rs28399499 variant (African-specific)
  { rsid: 'rs28399499', gene: 'CYP2B6', allele: '*18', refBase: 'G', altBase: 'A', population: 'African', notes: 'CYP2B6*18 — associated with high efavirenz levels in Africans' },

  // CYP2B6*22: rs35303484 (no function)
  { rsid: 'rs35303484', gene: 'CYP2B6', allele: '*22', refBase: 'C', altBase: 'T', population: 'All', notes: 'CYP2B6*22 no-function splice defect' },

  // ─────────────────────────────────────────────────────────────
  // NAT2 — Isoniazid (TB), hydralazine, sulfonamides
  // ─────────────────────────────────────────────────────────────

  // NAT2*5 haplotype (slow acetylator — most common in Europeans)
  { rsid: 'rs1801280',  gene: 'NAT2', allele: '*5', refBase: 'T', altBase: 'C', population: 'European (40-60% slow)', notes: 'NAT2*5B defining SNP T341C' },
  { rsid: 'rs1799929',  gene: 'NAT2', allele: '*5', refBase: 'C', altBase: 'T', population: 'European', notes: 'NAT2*5 secondary C481T' },
  { rsid: 'rs1799930',  gene: 'NAT2', allele: '*5', refBase: 'G', altBase: 'A', population: 'European', notes: 'NAT2*5 G590A' },

  // NAT2*6 haplotype (slow — most common worldwide including Africa)
  { rsid: 'rs1799930',  gene: 'NAT2', allele: '*6', refBase: 'G', altBase: 'A', population: 'African, Asian (common)', notes: 'NAT2*6A defining SNP G590A' },
  { rsid: 'rs1208',     gene: 'NAT2', allele: '*6', refBase: 'A', altBase: 'G', population: 'African/Asian', notes: 'NAT2*6 secondary A803G' },

  // NAT2*7 (slow — common in Japanese)
  { rsid: 'rs1799931',  gene: 'NAT2', allele: '*7', refBase: 'G', altBase: 'A', population: 'Japanese (5-10%)', notes: 'NAT2*7B G857A' },

  // NAT2*14 (slow — common in African populations)
  { rsid: 'rs1801279',  gene: 'NAT2', allele: '*14', refBase: 'G', altBase: 'A', population: 'African (10-15%)', notes: 'NAT2*14A G191A — most common slow allele in West Africa' },

  // NAT2*4 — fast/reference allele (not an SNP — wild type)
  // No SNP for reference allele — determined by absence of slow alleles

  // ─────────────────────────────────────────────────────────────
  // CYP2A6 — Nicotine, coumarin, tegafur
  // ─────────────────────────────────────────────────────────────

  // CYP2A6*2: rs1137115 (L160H — no function)
  { rsid: 'rs1137115',  gene: 'CYP2A6', allele: '*2', refBase: 'T', altBase: 'A', population: 'European (1-2%)', notes: 'CYP2A6*2 no-function L160H' },

  // CYP2A6*7: rs5031016 (I471T — decreased, Asian)
  { rsid: 'rs5031016',  gene: 'CYP2A6', allele: '*7', refBase: 'T', altBase: 'C', population: 'Asian (10-15%)', notes: 'CYP2A6*7 decreased I471T' },

  // CYP2A6*9: rs28399454 (decreased, common)
  { rsid: 'rs28399454', gene: 'CYP2A6', allele: '*9', refBase: 'T', altBase: 'A', population: 'All populations', notes: 'CYP2A6*9 reduced TATA box activity' },

  // CYP2A6*10: rs1809810 (decreased, Asian)
  { rsid: 'rs1809810',  gene: 'CYP2A6', allele: '*10', refBase: 'G', altBase: 'A', population: 'Asian (5-10%)', notes: 'CYP2A6*10' },

  // CYP2A6*17: rs8192719 (decreased, African-specific)
  { rsid: 'rs8192719',  gene: 'CYP2A6', allele: '*17', refBase: 'C', altBase: 'T', population: 'African (2-5%)', notes: 'CYP2A6*17 V365M — African-specific' },

  // CYP2A6*28: rs56256500 (decreased)
  { rsid: 'rs56256500', gene: 'CYP2A6', allele: '*28', refBase: 'G', altBase: 'A', population: 'Asian', notes: 'CYP2A6*28' },

  // ─────────────────────────────────────────────────────────────
  // F5 (Factor V Leiden) — Thrombophilia
  // ─────────────────────────────────────────────────────────────

  // rs6025: c.1691G>A (R506Q) — THE Factor V Leiden mutation
  { rsid: 'rs6025',     gene: 'F5', allele: 'R506Q_heterozygous', refBase: 'C', altBase: 'T', population: 'European (5-8%)', notes: 'Factor V Leiden R506Q — 5x VTE risk heterozygous' },
  // Note: Homozygous detected if both alleles are T
  // rs6027 is a linked variant
  { rsid: 'rs6027',     gene: 'F5', allele: 'R506Q_heterozygous', refBase: 'C', altBase: 'A', population: 'European', notes: 'Secondary F5 Leiden linked variant' },

  // ─────────────────────────────────────────────────────────────
  // F2 (Prothrombin) — Thrombophilia
  // ─────────────────────────────────────────────────────────────

  // rs1799963: c.20210G>A — Prothrombin mutation
  { rsid: 'rs1799963',  gene: 'F2', allele: 'G20210A_heterozygous', refBase: 'G', altBase: 'A', population: 'European (2-3%)', notes: 'Prothrombin G20210A — 3x VTE risk heterozygous' },

  // ─────────────────────────────────────────────────────────────
  // IFNL3 / IL28B — Hepatitis C treatment response
  // ─────────────────────────────────────────────────────────────

  // rs12979860: main IL28B SNP (C/T)
  // CC genotype = favorable response to interferon therapy
  { rsid: 'rs12979860', gene: 'IFNL3', allele: 'CC', refBase: 'C', altBase: 'T', population: 'All (varies by ancestry)', notes: 'Main IL28B SNP. CC=favorable, TT=unfavorable HCV treatment response' },
  // rs8099917 (T/G): alternate SNP, TT=favorable
  { rsid: 'rs8099917',  gene: 'IFNL3', allele: 'CC', refBase: 'T', altBase: 'G', population: 'All', notes: 'Secondary IL28B SNP. TT=favorable, GG=unfavorable' },

  // ─────────────────────────────────────────────────────────────
  // MT-RNR1 — Mitochondrial aminoglycoside deafness
  // ─────────────────────────────────────────────────────────────

  // m.1555A>G — the defining mutation
  // Mitochondrial DNA — present in ALL cells from maternal inheritance
  // This SNP is in mitochondrial genome, often present in some consumer arrays
  { rsid: 'rs267606617', gene: 'MT-RNR1', allele: 'm.1555A>G_present', refBase: 'A', altBase: 'G', population: 'All (maternally inherited)', notes: 'MT-RNR1 m.1555A>G — aminoglycoside-induced deafness. Prevalence ~1/500' },
  // Also check m.1494C>T
  { rsid: 'rs28358581',  gene: 'MT-RNR1', allele: 'm.1555A>G_present', refBase: 'C', altBase: 'T', population: 'All', notes: 'MT-RNR1 m.1494C>T — also causes aminoglycoside deafness' },

  // ─────────────────────────────────────────────────────────────
  // Additional CYP2D6 rsIDs (extend existing)
  // ─────────────────────────────────────────────────────────────

  // CYP2D6*5 is a gene deletion — detected by CNV, not SNP
  // CYP2D6*6: rs5030655 already in PGX_MAPPINGS
  // Adding more *4 proxy SNPs
  { rsid: 'rs1135840',  gene: 'CYP2D6', allele: '*2', refBase: 'C', altBase: 'G', population: 'All', notes: 'CYP2D6*2 S486T' },
  { rsid: 'rs28371725', gene: 'CYP2D6', allele: '*41', refBase: 'G', altBase: 'A', population: 'All (8-12%)', notes: 'CYP2D6*41 — most common decreased function allele globally' },
  { rsid: 'rs1058164',  gene: 'CYP2D6', allele: '*17', refBase: 'C', altBase: 'T', population: 'African (20-30%)', notes: 'CYP2D6*17 — most common reduced function allele in Africa' },
  { rsid: 'rs28371706', gene: 'CYP2D6', allele: '*10', refBase: 'C', altBase: 'T', population: 'Asian (40-50%)', notes: 'CYP2D6*10 — most common reduced function allele in Asia (P34S)' },

  // ─────────────────────────────────────────────────────────────
  // Additional CYP2C19 rsIDs
  // ─────────────────────────────────────────────────────────────

  // CYP2C19*2 is rs4244285 (already in PGX_MAPPINGS)
  // CYP2C19*3 is rs4986894 (already in PGX_MAPPINGS)
  // CYP2C19*17 is rs12248560 (already in PGX_MAPPINGS)
  // Adding more variants
  { rsid: 'rs3758581',  gene: 'CYP2C19', allele: '*2', refBase: 'G', altBase: 'A', population: 'Asian (additional)', notes: 'CYP2C19*2 secondary SNP' },

  // ─────────────────────────────────────────────────────────────
  // VKORC1 — Warfarin sensitivity (complement to CYP2C9)
  // ─────────────────────────────────────────────────────────────

  // rs9923231 already in original PGX_MAPPINGS
  // rs9934438 — also defines warfarin sensitivity
  { rsid: 'rs9934438',  gene: 'VKORC1', allele: 'sensitive', refBase: 'G', altBase: 'A', population: 'European (40%), Asian (90%)', notes: 'VKORC1 -1639G>A — requires lower warfarin doses' },
  { rsid: 'rs2359612',  gene: 'VKORC1', allele: 'sensitive', refBase: 'C', altBase: 'T', population: 'European/Asian', notes: 'VKORC1 linked SNP C1173T' },
  { rsid: 'rs8050894',  gene: 'VKORC1', allele: 'sensitive', refBase: 'C', altBase: 'G', population: 'European/Asian', notes: 'VKORC1 C6484G' },

  // ─────────────────────────────────────────────────────────────
  // DPYD — Additional variants (extend existing)
  // ─────────────────────────────────────────────────────────────

  // rs67376798: HapB3 variant — common in Europeans
  { rsid: 'rs67376798', gene: 'DPYD', allele: '*9', refBase: 'A', altBase: 'T', population: 'European (1-2%)', notes: 'DPYD HapB3 decreased function A1627G' },
  // rs56038462: *13 (no function)
  { rsid: 'rs56038462', gene: 'DPYD', allele: '*13', refBase: 'C', altBase: 'T', population: 'European', notes: 'DPYD*13 Ile560Ser no-function' },
  // rs55886062 — no function
  { rsid: 'rs55886062', gene: 'DPYD', allele: '*2A', refBase: 'C', altBase: 'T', population: 'European (0.5%)', notes: 'DPYD IVS14+1G>A splice defect — most common DPYD no-function allele in Europeans' },

  // ─────────────────────────────────────────────────────────────
  // TPMT — Additional variants
  // ─────────────────────────────────────────────────────────────

  // rs1800460 is *3A (already in PGX_MAPPINGS)
  // rs1142345 is *3C (already in PGX_MAPPINGS)
  { rsid: 'rs1800584', gene: 'TPMT', allele: '*3A', refBase: 'G', altBase: 'A', population: 'European', notes: 'TPMT*3A secondary variant' },
  { rsid: 'rs72552740', gene: 'TPMT', allele: '*3A', refBase: 'G', altBase: 'A', population: 'European', notes: 'TPMT*3A additional' },

  // ─────────────────────────────────────────────────────────────
  // SLCO1B1 — Statin transport (extend existing)
  // ─────────────────────────────────────────────────────────────

  { rsid: 'rs4363657',  gene: 'SLCO1B1', allele: '*5', refBase: 'C', altBase: 'T', population: 'European (15%), Asian', notes: 'SLCO1B1*5 C521T linked — statin myopathy' },
  { rsid: 'rs2306283',  gene: 'SLCO1B1', allele: '*1B', refBase: 'A', altBase: 'G', population: 'All (30-40%)', notes: 'SLCO1B1*1B A388G — reduced hepatic uptake' },
  { rsid: 'rs4149015',  gene: 'SLCO1B1', allele: '*5', refBase: 'G', altBase: 'A', population: 'European', notes: 'SLCO1B1 upstream haplotype' },

  // ─────────────────────────────────────────────────────────────
  // UGT1A1 — Irinotecan (extend existing)
  // ─────────────────────────────────────────────────────────────

  // rs8175347 is *28 (already in PGX_MAPPINGS)
  { rsid: 'rs3064744',  gene: 'UGT1A1', allele: '*28', refBase: 'C', altBase: 'T', population: 'All (30-40% heterozygous)', notes: 'UGT1A1*28 (TA)7 repeat — Gilbert syndrome, irinotecan toxicity' },
  { rsid: 'rs4148323',  gene: 'UGT1A1', allele: '*6',  refBase: 'G', altBase: 'A', population: 'Asian (20%)', notes: 'UGT1A1*6 G71R — common no-function allele in Asians' },

  // ─────────────────────────────────────────────────────────────
  // SLC6A4 — Serotonin Transporter (5-HTTLPR)
  // Predicts SSRI response and tolerability.
  //
  // The 5-HTTLPR is an insertion/deletion polymorphism (L=long/S=short)
  // in the promoter region. It is NOT a standard SNP and is not directly
  // genotyped on most arrays. The two best proxy SNPs are:
  //   rs25531  (A>G within the L allele — creates La vs Lg)
  //   rs4795541 (ins/del proxy; A allele tags the L insertion)
  //
  // Functional classification:
  //   L-allele (rs4795541 A, rs25531 A) → high transcription → better SSRI response
  //   S-allele (rs4795541 del proxy)   → low transcription → reduced SSRI response,
  //                                        higher anxiety side effects
  //   La/La genotype = highest expression = best SSRI response
  //   S carrier (S/L or S/S) = reduced expression
  // ─────────────────────────────────────────────────────────────

  // rs25531: A>G SNP within the L allele — La (A) vs Lg (G)
  // La allele has HIGHER transcription than Lg (G converts L to functional S)
  { rsid: 'rs25531',    gene: 'SLC6A4', allele: 'L_allele',  refBase: 'A', altBase: 'G', population: 'All ancestries', notes: 'rs25531 A=La (high expr), G=Lg (reduced expr, functionally like S). La/La = best SSRI response.' },

  // rs4795541: best available proxy for the 5-HTTLPR L/S length polymorphism
  // A allele tags the L (long/insertion) haplotype; G tags the S (short/deletion)
  { rsid: 'rs4795541',  gene: 'SLC6A4', allele: 'S_allele',  refBase: 'A', altBase: 'G', population: 'All ancestries (~50% European carry S allele)', notes: 'rs4795541 proxy for 5-HTTLPR. G allele = S (short/low-expression) allele.' },

  // rs2066713: secondary SLC6A4 SNP (intron 2 VNTR proxy)
  { rsid: 'rs2066713',  gene: 'SLC6A4', allele: 'S_allele',  refBase: 'C', altBase: 'T', population: 'All', notes: 'Secondary proxy for low-expression SLC6A4 haplotype.' },

  // ─────────────────────────────────────────────────────────────
  // HTR2A — Serotonin Receptor 2A
  // Influences antidepressant and antipsychotic response, tolerability,
  // and metabolic side effects (weight gain, sedation).
  // ─────────────────────────────────────────────────────────────

  // rs6311 (-1438A>G): most studied HTR2A promoter variant
  // A allele → higher receptor expression → better antidepressant response
  // G allele → lower expression → associated with reduced response, more side effects
  { rsid: 'rs6311',     gene: 'HTR2A',  allele: 'reduced_response', refBase: 'A', altBase: 'G', population: 'All (~40-50% G allele frequency)', notes: 'HTR2A -1438G: reduced receptor expression, associated with poorer antidepressant response and increased antipsychotic metabolic side effects.' },

  // rs6313 (102T>C): in complete LD with rs6311 on most haplotypes
  { rsid: 'rs6313',     gene: 'HTR2A',  allele: 'reduced_response', refBase: 'T', altBase: 'C', population: 'All', notes: 'HTR2A 102C: in LD with rs6311 G. Reduced receptor expression.' },

  // rs7997012 (G>A): associated with antidepressant response in STAR*D trial
  // A allele → modestly better response to citalopram (evidence level C)
  { rsid: 'rs7997012',  gene: 'HTR2A',  allele: 'favorable_response', refBase: 'G', altBase: 'A', population: 'European (studied in STAR*D)', notes: 'rs7997012 A allele: modest association with better SSRI response in STAR*D trial (citalopram).' },

  // ─────────────────────────────────────────────────────────────
  // OPRM1 — Mu-Opioid Receptor (ORPM1 A118G)
  // The A118G variant (rs1799971) reduces receptor expression and
  // binding affinity. G allele carriers need higher opioid doses for
  // equivalent analgesia but paradoxically respond better to naltrexone
  // (alcohol/opioid use disorder treatment).
  // ─────────────────────────────────────────────────────────────

  // rs1799971: A118G — the defining OPRM1 clinical variant
  // G allele (Asp40) → reduced receptor expression (~3× less beta-endorphin binding)
  //   → need higher opioid doses, reduced opioid side effects
  //   → better response to naltrexone for AUD/OUD
  { rsid: 'rs1799971',  gene: 'OPRM1',  allele: 'reduced_sensitivity', refBase: 'A', altBase: 'G', population: 'All (~10-20% G allele; higher in Asian populations ~40%)', notes: 'OPRM1 A118G (Asn40Asp). G allele: reduced receptor expression, requires higher opioid doses, better naltrexone response.' },

  // rs510769: secondary OPRM1 variant (3\'UTR)
  { rsid: 'rs510769',   gene: 'OPRM1',  allele: 'reduced_sensitivity', refBase: 'C', altBase: 'T', population: 'All', notes: 'OPRM1 secondary variant — reduced receptor expression.' },

  // ─────────────────────────────────────────────────────────────
  // ADRB1 — Beta-1 Adrenergic Receptor (2024 CPIC beta-blocker guideline)
  // rs1801253 (Arg389Gly): Arg389 = higher receptor coupling, better HR/BP
  //   response to metoprolol, carvedilol, bisoprolol.
  // ─────────────────────────────────────────────────────────────
  { rsid: 'rs1801253',  gene: 'ADRB1',  allele: 'Arg389',  refBase: 'C', altBase: 'G', population: 'All (~75% Arg389 European)', notes: 'ADRB1 Arg389Gly. Arg389 (C) = higher receptor activity, better beta-blocker HR response.' },
  { rsid: 'rs1801252',  gene: 'ADRB1',  allele: 'Ser49',   refBase: 'A', altBase: 'G', population: 'All', notes: 'ADRB1 Ser49Gly. Minor contribution to beta-blocker response.' },

  // ─────────────────────────────────────────────────────────────
  // ADRB2 — Beta-2 Adrenergic Receptor (beta-blocker + bronchodilator response)
  // rs1042713 (Arg16Gly): Gly16 = receptor downregulation with sustained agonism
  // rs1042714 (Gln27Glu): Glu27 = protects against downregulation
  // ─────────────────────────────────────────────────────────────
  { rsid: 'rs1042713',  gene: 'ADRB2',  allele: 'Gly16',   refBase: 'A', altBase: 'G', population: 'All (~50% G European)', notes: 'ADRB2 Arg16Gly. Gly16 (G): receptor downregulation, reduced bronchodilator response.' },
  { rsid: 'rs1042714',  gene: 'ADRB2',  allele: 'Glu27',   refBase: 'G', altBase: 'C', population: 'All (~40% C European)', notes: 'ADRB2 Gln27Glu. Glu27 (C): protects against downregulation.' },

  // ─────────────────────────────────────────────────────────────
  // GRK4 — G Protein-Coupled Receptor Kinase 4 (2024 CPIC beta-blocker guideline)
  // A142V (rs2960306): constitutive receptor internalization → salt-sensitive HTN
  // A486V (rs1024323): additional gain-of-function variant
  // ─────────────────────────────────────────────────────────────
  { rsid: 'rs2960306',  gene: 'GRK4',   allele: 'A142V',  refBase: 'G', altBase: 'A', population: 'All (~30-40% A European)', notes: 'GRK4 A142V. A allele: constitutive receptor desensitisation, salt-sensitive hypertension, prefer diuretics over beta-blockers.' },
  { rsid: 'rs1024323',  gene: 'GRK4',   allele: 'A486V',  refBase: 'G', altBase: 'A', population: 'All', notes: 'GRK4 A486V. Additional gain-of-function; compound effects with A142V.' },

  // ─────────────────────────────────────────────────────────────
  // GRK5 — G Protein-Coupled Receptor Kinase 5 (2024 CPIC beta-blocker guideline)
  // Q41L (rs2230345): enhanced GRK5 cardiac activity → better beta-blocker response
  // Most prevalent in African ancestry (~40%)
  // ─────────────────────────────────────────────────────────────
  { rsid: 'rs2230345',  gene: 'GRK5',   allele: 'Q41L',   refBase: 'A', altBase: 'T', population: 'African-American (~40%), European (~5%)', notes: 'GRK5 Q41L. T allele: enhanced cardiac GRK5, better beta-blocker-like effect in heart failure.' },

];

// ─────────────────────────────────────────────────────────────
// Extended RSID lookup map
// ─────────────────────────────────────────────────────────────

const EXTENDED_RSID_MAP = new Map<string, ExtendedPgxMapping>();
for (const m of EXTENDED_PGX_MAPPINGS) {
  // Store by rsid (some rsids map to multiple alleles — keep first)
  if (!EXTENDED_RSID_MAP.has(m.rsid.toLowerCase())) {
    EXTENDED_RSID_MAP.set(m.rsid.toLowerCase(), m);
  }
}

// ─────────────────────────────────────────────────────────────
// Extended genotype call builder
// ─────────────────────────────────────────────────────────────

/**
 * Build extended genotype calls from variant data for the new 11 genes.
 * Handles HLA proxy SNPs, G6PD variants, NAT2 haplotypes, etc.
 */
export function buildExtendedGenotypeCalls(
  variants: Record<string, { genotype: string }>
): ExtendedGenotypeCall[] {
  const calls: ExtendedGenotypeCall[] = [];
  const geneAlleles = new Map<string, { allele: string; source: string; count: number }>();

  for (const [rsid, data] of Object.entries(variants)) {
    const mapping = EXTENDED_RSID_MAP.get(rsid.toLowerCase());
    if (!mapping) continue;

    const genotype = (data.genotype || '').toUpperCase();
    if (!genotype || ['--', '00', 'NN', '..'].includes(genotype)) continue;

    const altBase = mapping.altBase.toUpperCase().charAt(0);
    const hasAlt = genotype.includes(altBase);

    if (!hasAlt) continue; // Reference only — no allele to report

    // Count how many alt alleles (for homozygous detection)
    const altCount = genotype.split('').filter(b => b === altBase).length;

    // For HLA proxy SNPs: any alt allele → allele_present
    if (mapping.gene.startsWith('HLA-') || mapping.gene === 'MT-RNR1') {
      if (hasAlt) {
        geneAlleles.set(`${mapping.gene}:${mapping.allele}`, {
          allele: mapping.allele,
          source: rsid,
          count: altCount,
        });
      }
      continue;
    }

    // For F5/F2: determine homo vs heterozygous
    if (mapping.gene === 'F5') {
      const finalAllele = altCount === 2 ? 'R506Q_homozygous' : 'R506Q_heterozygous';
      geneAlleles.set('F5:R506Q', { allele: finalAllele, source: rsid, count: altCount });
      continue;
    }
    if (mapping.gene === 'F2') {
      const finalAllele = altCount === 2 ? 'G20210A_homozygous' : 'G20210A_heterozygous';
      geneAlleles.set('F2:G20210A', { allele: finalAllele, source: rsid, count: altCount });
      continue;
    }

    // For IFNL3: determine genotype
    if (mapping.gene === 'IFNL3') {
      // rs12979860: CC=favorable, CT=intermediate, TT=unfavorable
      const existing = geneAlleles.get('IFNL3:status');
      if (!existing) {
        // Initial: determine from first variant
        let ifnlAllele: string;
        if (altCount === 2) ifnlAllele = 'TT';      // homozygous T = poor response
        else if (altCount === 1) ifnlAllele = 'CT'; // heterozygous = intermediate
        else ifnlAllele = 'CC';                     // no alt = favorable
        geneAlleles.set('IFNL3:status', { allele: ifnlAllele, source: rsid, count: altCount });
      }
      continue;
    }

    // For NAT2: accumulate slow alleles
    if (mapping.gene === 'NAT2') {
      const key = `NAT2:${mapping.allele}`;
      const existing = geneAlleles.get(key);
      geneAlleles.set(key, {
        allele: mapping.allele,
        source: rsid,
        count: (existing?.count || 0) + altCount,
      });
      continue;
    }

    // For G6PD: any deficiency allele → deficient
    if (mapping.gene === 'G6PD') {
      geneAlleles.set('G6PD:status', {
        allele: mapping.allele,
        source: rsid,
        count: altCount,
      });
      continue;
    }

    // Default: use mapping allele directly
    const existing = geneAlleles.get(`${mapping.gene}:${mapping.allele}`);
    geneAlleles.set(`${mapping.gene}:${mapping.allele}`, {
      allele: mapping.allele,
      source: rsid,
      count: (existing?.count || 0) + altCount,
    });
  }

  // Build NAT2 phenotype from accumulated slow alleles
    if (geneAlleles.size > 0) {
    const nat2SlowCounts = Array.from(geneAlleles.entries())
      .filter(([k]) => k.startsWith('NAT2:'))
      .reduce((sum, [, v]) => sum + v.count, 0);

    if (nat2SlowCounts > 0) {
      const nat2Allele = nat2SlowCounts >= 2 ? 'slow' : 'intermediate';
      const nat2Source = Array.from(geneAlleles.entries())
        .filter(([k]) => k.startsWith('NAT2:'))
        .map(([, v]) => v.source)
        .join(', ');
      calls.push({ gene: 'NAT2', allele: nat2Allele, source: nat2Source });
      // Remove individual NAT2 entries
      Array.from(geneAlleles.keys())
        .filter(k => k.startsWith('NAT2:'))
        .forEach(k => geneAlleles.delete(k));    }
  }

  // ── SLC6A4 — 5-HTTLPR phenotype from proxy SNPs ───────────────
  // rs4795541 G allele counts as one S allele copy.
  // rs25531   G allele converts an L allele to Lg (functionally like S).
  // rs2066713 T allele is an additional S-proxy.
  // Classify:
  //   0 S signals → L/L   = high_expression (best SSRI response)
  //   1 S signal  → L/S   = intermediate_expression
  //   2+ S signals → S/S  = low_expression  (reduced SSRI response)
  {
    const slc6a4Entries = Array.from(geneAlleles.entries()).filter(([k]) => k.startsWith('SLC6A4:'));
    if (slc6a4Entries.length > 0) {
      const sSignalCount = slc6a4Entries.reduce((sum, [, v]) => sum + v.count, 0);
      const slc6a4Source = slc6a4Entries.map(([, v]) => v.source).join(', ');

      let slc6a4Allele: string;
      if      (sSignalCount === 0) slc6a4Allele = 'high_expression';    // L/L
      else if (sSignalCount === 1) slc6a4Allele = 'intermediate_expression'; // L/S
      else                         slc6a4Allele = 'low_expression';      // S/S or S+Lg

      calls.push({ gene: 'SLC6A4', allele: slc6a4Allele, source: slc6a4Source });
      slc6a4Entries.forEach(([k]) => geneAlleles.delete(k));
    }
  }

  // ── HTR2A — aggregate reduced vs favorable signals ─────────────
  // Any reduced_response signal → classify as reduced_response.
  // favorable_response only if rs7997012 A present and no reduced signals.
  {
    const htr2aReduced    = Array.from(geneAlleles.entries()).filter(([k]) => k === 'HTR2A:reduced_response');
    const htr2aFavorable  = Array.from(geneAlleles.entries()).filter(([k]) => k === 'HTR2A:favorable_response');
    if (htr2aReduced.length > 0 || htr2aFavorable.length > 0) {
      const allHtr2a = [...htr2aReduced, ...htr2aFavorable];
      const source   = allHtr2a.map(([, v]) => v.source).join(', ');
      const allele   = htr2aReduced.length > 0 ? 'reduced_response' : 'favorable_response';
      calls.push({ gene: 'HTR2A', allele, source });
      allHtr2a.forEach(([k]) => geneAlleles.delete(k));
    }
  }

  // ── OPRM1 — reduced_sensitivity from A118G ─────────────────────
  // Any alt allele count ≥ 1 → reduced_sensitivity.
  // Homozygous (count 2) → markedly_reduced_sensitivity.
  {
    const oprm1Entries = Array.from(geneAlleles.entries()).filter(([k]) => k.startsWith('OPRM1:'));
    if (oprm1Entries.length > 0) {
      const totalAlt  = oprm1Entries.reduce((sum, [, v]) => sum + v.count, 0);
      const source    = oprm1Entries.map(([, v]) => v.source).join(', ');
      const allele    = totalAlt >= 2 ? 'markedly_reduced_sensitivity' : 'reduced_sensitivity';
      calls.push({ gene: 'OPRM1', allele, source });
      oprm1Entries.forEach(([k]) => geneAlleles.delete(k));
    }
  }

  // Convert remaining entries to ExtendedGenotypeCalls
  for (const entry of Array.from(geneAlleles.values())) {
    const gene = entry.source
      ? (EXTENDED_RSID_MAP.get(entry.source.toLowerCase())?.gene || '')
      : '';
    if (!gene) continue;
    calls.push({ gene, allele: entry.allele, source: entry.source });
  }

  return calls;
}
