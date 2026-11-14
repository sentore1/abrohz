/**
 * Pharmacogenomic Genotype Mapper
 * Maps rsIDs from the user's DNA data to CPIC star alleles and GenotypeCall objects.
 *
 * This is the bridge between the rsID-based variant data (from 23andMe/VCF)
 * and the CPIC engine (which uses star allele nomenclature like *1/*4).
 */

import type { GenotypeCall } from './cpic-engine';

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
  variants: Record<string, { genotype: string; chromosome?: string; position?: number }>,
  copyNumbers?: Record<string, number> // gene → copy number (for CYP2D6 CNV)
): GenotypeCall[] {
  // Group variants by gene
  const geneVariants = new Map<string, Array<{ mapping: PgxVariantMapping; genotype: string }>>();

  for (const [rsid, data] of Object.entries(variants)) {
    const mapping = RSID_TO_MAPPING.get(rsid.toLowerCase());
    if (!mapping) continue;

    const genotype = (data.genotype || '').toUpperCase();
    if (!genotype || genotype === '--' || genotype === '00' || genotype === 'NN') continue;

    const existing = geneVariants.get(mapping.gene) || [];
    existing.push({ mapping, genotype });
    geneVariants.set(mapping.gene, existing);
  }

  const calls: GenotypeCall[] = [];

  const geneEntries = Array.from(geneVariants.entries());
  for (const [gene, variants] of geneEntries) {
    // For each gene, determine which alleles the user has
    const detectedAlleles: string[] = [];
    const sourceRsids: string[] = [];

    for (const { mapping, genotype } of variants) {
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

    calls.push({
      gene:      gene,
      allele1:   allele1,
      allele2:   allele2,
      diplotype: `${allele1}/${allele2}`,
      copyNumber: copyNumber,
      source:    sourceRsids.join(', '),
    });
  }

  return calls;
}
