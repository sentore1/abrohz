/**
 * PGx Molecular Structure Data
 *
 * Maps drug-metabolising genes to:
 *   1. PDB (Protein Data Bank) IDs for crystal/predicted structures
 *   2. Variant rsIDs to specific residue positions (missense only)
 *   3. Drug names to PubChem CIDs for 3D molecule fetching
 *
 * Used by the MolecularViewer component to render interactive 3D
 * protein structures with variant positions highlighted.
 *
 * Sources: RCSB PDB, PubChem, UniProt, CPIC allele definitions.
 */

export interface GeneStructure {
  gene:        string;
  geneName:    string;
  pdbId:       string | null;        // RCSB PDB ID (null = no structure available)
  alphafoldId?: string;              // AlphaFold UniProt ID (fallback)
  uniprotId:   string;               // UniProt accession for reference
  /** Variant rsID → residue position + amino acid change */
  variants:    VariantResidue[];
  /** Key drugs metabolised by this gene → PubChem CID */
  substrateDrugs: DrugMolecule[];
  /** Active site residues (to highlight the binding pocket) */
  activeSiteResidues?: number[];
  /** Description shown in the viewer */
  description: string;
}

export interface VariantResidue {
  rsid:       string;
  allele:     string;        // Star allele name (e.g. "*4")
  position:   number;        // Residue number in the protein
  refAA:      string;        // Reference amino acid (1-letter)
  altAA:      string;        // Variant amino acid (1-letter)
  effect:     string;        // Functional effect description
}

export interface DrugMolecule {
  name:       string;
  pubchemCid: number;        // PubChem CID for 3D SDF fetch
  smiles:     string;        // SMILES for 2D fallback
  drugClass:  string;
}

// ─────────────────────────────────────────────────────────────
// Gene → Structure mappings
// ─────────────────────────────────────────────────────────────

export const GENE_STRUCTURES: Record<string, GeneStructure> = {
  // ═══════════════════════════════════════════════════════════
  // CYP2D6   Crystal structure with codeine analog
  // PDB: 2F9M (human CYP2D6 with codeine-bound)
  // UniProt: P10635
  // ═══════════════════════════════════════════════════════════
  CYP2D6: {
    gene: 'CYP2D6',
    geneName: 'Cytochrome P450 2D6',
    pdbId: '2F9M',
    uniprotId: 'P10635',
    activeSiteResidues: [37, 304, 216], // Asp37, Thr304, Asp216   active site
    description: 'CYP2D6 metabolises ~25% of clinically used drugs, including opioids, antidepressants, and beta-blockers. The heme group (shown in red) is the catalytic centre. Variants in the active site alter drug binding and metabolism rate.',
    variants: [
      { rsid: 'rs28371725', allele: '*10', position: 34, refAA: 'P', altAA: 'S', effect: 'Pro34Ser   decreased protein stability, reduced enzyme activity ~50%' },
      { rsid: 'rs5030855',  allele: '*7',  position: 324, refAA: 'R', altAA: 'H', effect: 'Arg324His   disrupts heme binding, no function' },
      // *4 and *3 are splice-site variants   no missense residue to show
      // *4 (rs3892097): splice defect → no functional protein produced
      // *3 (rs5030655): frameshift → truncated protein
    ],
    substrateDrugs: [
      { name: 'codeine',    pubchemCid: 5462507, smiles: 'CN1CC[C@]23c4c5ccc(O)c4O[C@H2][C@@H1]Oc1c2CCc1c3C(=O)CC1', drugClass: 'Opioid analgesic' },
      { name: 'metoprolol', pubchemCid: 4171,   smiles: 'CC(C)NCC(O)COc1cccc(CCOC)c1', drugClass: 'Beta-blocker' },
      { name: 'tamoxifen',  pubchemCid: 2733526, smiles: 'CC(C)(C)Oc1ccc(/C=C(/c2ccc(O)cc2)c3ccccc3)cc1', drugClass: 'SERM (breast cancer)' },
      { name: 'atomoxetine',pubchemCid: 54841,  smiles: 'C[C@H](NCCCc1ccccc1)c2ccccc2O', drugClass: 'ADHD medication' },
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // CYP2C19   Crystal structure
  // PDB: 4GQS (human CYP2C19)
  // UniProt: P33261
  // ═══════════════════════════════════════════════════════════
  CYP2C19: {
    gene: 'CYP2C19',
    geneName: 'Cytochrome P450 2C19',
    pdbId: '4GQS',
    uniprotId: 'P33261',
    activeSiteResidues: [147, 300, 329], // active site residues
    description: 'CYP2C19 metabolises proton pump inhibitors, clopidogrel, antidepressants, and antifungals. The *2 allele is a splice-site defect (no protein produced), while *17 increases enzyme activity.',
    variants: [
      // *2 (rs4244285): splice site defect → no residue
      // *3 (rs4986894): stop codon → truncated protein
      // *17 (rs12248560): promoter variant → increased expression
      // No missense variants for the common alleles   note this to users
    ],
    substrateDrugs: [
      { name: 'clopidogrel',  pubchemCid: 60606,   smiles: 'COC(=O)c1ccccc1S(=O)Cc2nc3cc(Cl)ccc3n2', drugClass: 'Antiplatelet' },
      { name: 'omeprazole',   pubchemCid: 5482,    smiles: 'COc1ccc2c(c1)C(Cc1n(C)c(CCN3C(C)=NC(C)(C)C3=O)ncc1S(=O)(=O)C)nn2C', drugClass: 'PPI' },
      { name: 'voriconazole', pubchemCid: 71903,   smiles: 'O[C@@H](COc1ccc(F)cc1F)c2ncc(F)c(C)c2-c3ccccc3', drugClass: 'Antifungal' },
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // CYP2C9   Crystal structure with warfarin
  // PDB: 1OG2 (CYP2C9 with warfarin bound)
  // UniProt: P11712
  // ═══════════════════════════════════════════════════════════
  CYP2C9: {
    gene: 'CYP2C9',
    geneName: 'Cytochrome P450 2C9',
    pdbId: '1OG2',
    uniprotId: 'P11712',
    activeSiteResidues: [99, 298, 365], // active site
    description: 'CYP2C9 metabolises warfarin, NSAIDs, and phenytoin. The *2 variant (Arg144Cys) disrupts the protein surface, while *3 (Ile359Leu) alters the active site   both reduce enzyme activity. The warfarin molecule is shown in the binding pocket.',
    variants: [
      { rsid: 'rs1799853', allele: '*2', position: 144, refAA: 'R', altAA: 'C', effect: 'Arg144Cys   disrupts protein folding, ~30% reduced activity' },
      { rsid: 'rs1057910', allele: '*3', position: 359, refAA: 'I', altAA: 'L', effect: 'Ile359Leu   alters active site substrate binding, ~90% reduced activity' },
    ],
    substrateDrugs: [
      { name: 'warfarin',    pubchemCid: 54678486, smiles: 'CC(=O)CC(C)c1c(O)c2ccccc2oc1=O', drugClass: 'Anticoagulant' },
      { name: 'celecoxib',   pubchemCid: 2662,     smiles: 'Cc1ccc(S(=O)(=O)C(F)(F)F)cc1N2C(=O)c3ccccc3C2=O', drugClass: 'NSAID (COX-2)' },
      { name: 'phenytoin',   pubchemCid: 1775,     smiles: 'c1ccc(NC(=O)C(Nc2ccccc2)c2ccccc2)cc1', drugClass: 'Anticonvulsant' },
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // CYP3A4   Crystal structure
  // PDB: 5VCC (CYP3A4 with erythromycin)
  // UniProt: P08684
  // ═══════════════════════════════════════════════════════════
  CYP3A4: {
    gene: 'CYP3A4',
    geneName: 'Cytochrome P450 3A4',
    pdbId: '5VCC',
    uniprotId: 'P08684',
    activeSiteResidues: [370, 309, 305],
    description: 'CYP3A4 is the most abundant hepatic CYP, metabolising ~50% of all drugs. The *22 variant reduces enzyme expression via intronic effects (no visible protein change), while the *17 variant reduces activity. Tacrolimus, midazolam, and cyclosporine are key substrates.',
    variants: [
      // *22 (rs35599367): intronic   no missense residue
      // *17 (rs4986910): I369T   but not well characterised structurally
    ],
    substrateDrugs: [
      { name: 'tacrolimus',   pubchemCid: 445643,  smiles: 'CC1CCC2CC(C(C(C2=CC3=CC(=O)C(=O)C4=C3C(C1C(=O)CC(=O)C(C4O)OC(=O)C)OC)OC(=O)CCN(C)C)COC)C(=O)C)C5CCC5=O)OC', drugClass: 'Immunosuppressant' },
      { name: 'midazolam',    pubchemCid: 4192,    smiles: 'Cc1ncc2cn(cn2c1)c3ccc(C(=O)NC4C5CCC6CCN5C4C6)cc3', drugClass: 'Benzodiazepine' },
      { name: 'fentanyl',     pubchemCid: 3345,     smiles: 'CCC(=O)N(c1ccccc1)C2CCN(Cc3ccccc3)CC2', drugClass: 'Opioid analgesic' },
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // CYP3A5   Crystal structure
  // PDB: 6VNF (human CYP3A5)
  // ═══════════════════════════════════════════════════════════
  CYP3A5: {
    gene: 'CYP3A5',
    geneName: 'Cytochrome P450 3A5',
    pdbId: '6VNF',
    uniprotId: 'P20815',
    activeSiteResidues: [370, 309],
    description: 'CYP3A5 metabolises tacrolimus and is the primary CYP3A isoform in kidney and lung. The *3 allele (most common) causes a splicing defect that abolishes function   ~85% of Europeans and ~30% of Africans are non-expressors.',
    variants: [
      // *3 (rs776746): intron splicing   no missense residue
    ],
    substrateDrugs: [
      { name: 'tacrolimus', pubchemCid: 445643, smiles: 'CC1CCC2CC(C(C(C2=CC3=CC(=O)C(=O)C4=C3C(C1C(=O)CC(=O)C(C4O)OC(=O)C)OC)OC(=O)CCN(C)C)COC)C(=O)C)C5CCC5=O)OC', drugClass: 'Immunosuppressant' },
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // TPMT   Crystal structure
  // PDB: 2BZG (human TPMT)
  // UniProt: P51580
  // ═══════════════════════════════════════════════════════════
  TPMT: {
    gene: 'TPMT',
    geneName: 'Thiopurine S-methyltransferase',
    pdbId: '2BZG',
    uniprotId: 'P51580',
    activeSiteResidues: [79, 146], // active site
    description: 'TPMT methylates thiopurines (azathioprine, mercaptopurine). The *2 (Ala80Pro) and *3A (Ala154Thr + Tyr240Cys) variants destabilise the protein   homozygous carriers risk fatal myelosuppression at standard doses.',
    variants: [
      { rsid: 'rs1800462', allele: '*2',  position: 80,  refAA: 'A', altAA: 'P', effect: 'Ala80Pro   protein misfolding, rapid degradation, no function' },
      { rsid: 'rs1800460', allele: '*3A', position: 154, refAA: 'A', altAA: 'T', effect: 'Ala154Thr   destabilises protein structure (part of *3A haplotype)' },
      { rsid: 'rs1142345', allele: '*3C', position: 240, refAA: 'Y', altAA: 'C', effect: 'Tyr240Cys   part of *3A haplotype, protein degradation' },
    ],
    substrateDrugs: [
      { name: 'azathioprine', pubchemCid: 2256, smiles: 'c1ccc(N2C(=O)C(=Nc3nc4c(s3)ncn4C2)[S-])cc1', drugClass: 'Immunosuppressant' },
      { name: 'mercaptopurine',pubchemCid: 667490, smiles: 'Sc1nc2c(ncn2)c(=O)[nH]1', drugClass: 'Antineoplastic' },
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // DPYD   No crystal structure; AlphaFold predicted
  // UniProt: Q12882
  // AlphaFold: AF-Q12882-F1
  // ═══════════════════════════════════════════════════════════
  DPYD: {
    gene: 'DPYD',
    geneName: 'Dihydropyrimidine dehydrogenase',
    pdbId: null,
    alphafoldId: 'AF-Q12882-F1',
    uniprotId: 'Q12882',
    description: 'DPYD degrades >80% of administered fluorouracil. The *2A variant (splice site) and *13 (Ile560Ser) abolish function   carriers risk severe fluorouracil toxicity. No crystal structure exists; the AlphaFold prediction is shown.',
    variants: [
      // *2A (rs3935071): splice site   no missense
      { rsid: 'rs55886062', allele: '*13', position: 560, refAA: 'I', altAA: 'S', effect: 'Ile560Ser   abolishes enzyme function' },
      { rsid: 'rs67376798', allele: '*9',  position: 534, refAA: 'I', altAA: 'T', effect: 'Ile534Thr   reduced activity' },
    ],
    substrateDrugs: [
      { name: 'fluorouracil',  pubchemCid: 3385,   smiles: 'c1[nH]c(=O)nc(F)c1F', drugClass: 'Chemotherapy' },
      { name: 'capecitabine',  pubchemCid: 60953,  smiles: 'CCCCCOC(=O)NC1CC(O)COC1n2cc(F)c(=O)[nH]c2=O', drugClass: 'Chemotherapy (prodrug)' },
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // SLCO1B1   No crystal structure (membrane transporter)
  // AlphaFold predicted only
  // ═══════════════════════════════════════════════════════════
  SLCO1B1: {
    gene: 'SLCO1B1',
    geneName: 'OATP1B1 (organic anion transporter)',
    pdbId: null,
    alphafoldId: 'AF-Q9Y6L6-F1',
    uniprotId: 'Q9Y6L6',
    description: 'SLCO1B1 transports statins from blood into liver. The *5 variant (Val174Ala) reduces transport function   carriers accumulate statins in plasma, increasing myopathy risk. This is a membrane protein (12 transmembrane helices shown).',
    variants: [
      { rsid: 'rs4149056', allele: '*5', position: 174, refAA: 'V', altAA: 'A', effect: 'Val174Ala   reduced transport function, higher statin plasma levels' },
    ],
    substrateDrugs: [
      { name: 'simvastatin',  pubchemCid: 54454,   smiles: 'CCC(C)(C)C(=O)O[C@H]1C[C@H](C)C2=C3C=C4C(=O)C=C(C)C4=C(O)C3=C(C)C2=C1C', drugClass: 'Statin' },
      { name: 'rosuvastatin',  pubchemCid: 446157,  smiles: 'OC(=O)CC(=O)C(c1ccccc1)c2nc(C(F)(F)F)cc(C(C)C)c2S(=O)(=O)N', drugClass: 'Statin' },
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // ABCG2   No crystal structure (membrane transporter)
  // PDB: 6VXH (human ABCG2   published 2020)
  // ═══════════════════════════════════════════════════════════
  ABCG2: {
    gene: 'ABCG2',
    geneName: 'BCRP (breast cancer resistance protein)',
    pdbId: '6VXH',
    uniprotId: 'Q9UNQ0',
    description: 'ABCG2 is an efflux transporter that pumps statins and uric acid out of cells. The Q141K variant (rs2231142) reduces transport   higher rosuvastatin levels and gout risk. The structure shows the homodimer with ATP-binding domains.',
    variants: [
      { rsid: 'rs2231142', allele: 'Q141K', position: 141, refAA: 'Q', altAA: 'K', effect: 'Gln141Lys   reduced transport function, higher statin/urate levels' },
    ],
    substrateDrugs: [
      { name: 'rosuvastatin', pubchemCid: 446157,  smiles: 'OC(=O)CC(=O)C(c1ccccc1)c2nc(C(F)(F)F)cc(C(C)C)c2S(=O)(=O)N', drugClass: 'Statin' },
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // MTHFR   Crystal structure
  // PDB: 6V4V (human MTHFR)
  // ═══════════════════════════════════════════════════════════
  MTHFR: {
    gene: 'MTHFR',
    geneName: 'Methylenetetrahydrofolate reductase',
    pdbId: '6V4V',
    uniprotId: 'P42898',
    description: 'MTHFR converts 5,10-methylenetetrahydrofolate to 5-methyltetrahydrofolate (active folate). The C677T variant (Ala222Val) destabilises the protein, reducing enzyme activity by 30–70%. This affects methotrexate toxicity and folate metabolism.',
    variants: [
      { rsid: 'rs1801133', allele: 'C677T', position: 222, refAA: 'A', altAA: 'V', effect: 'Ala222Val   thermolabile protein, 30–70% reduced activity' },
    ],
    substrateDrugs: [
      { name: 'methotrexate', pubchemCid: 126941,  smiles: 'CN(c1cc2ncnc(N)c2cc1)C(=O)C3CC(CCC3)C(=O)O', drugClass: 'Antineoplastic/immunosuppressant' },
      { name: 'folic acid',   pubchemCid: 6037,    smiles: 'O=C(O)CCC(NC(=O)c1cc(ccc1N)N)c2cc3cc4nc(N)nc(=O)c4nc3cc2', drugClass: 'Vitamin B9' },
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // VKORC1   Small membrane protein, no good PDB structure
  // AlphaFold: AF-Q9QB47-F1
  // ═══════════════════════════════════════════════════════════
  VKORC1: {
    gene: 'VKORC1',
    geneName: 'Vitamin K epoxide reductase complex 1',
    pdbId: null,
    alphafoldId: 'AF-Q9QB47-F1',
    uniprotId: 'Q9QB47',
    description: 'VKORC1 is the molecular target of warfarin. The -1639G>A variant (rs9923231) increases promoter sensitivity to warfarin   AA genotype requires 20–30% lower warfarin dose. This is a small transmembrane protein.',
    variants: [
      // rs9923231: promoter variant   no missense residue
    ],
    substrateDrugs: [
      { name: 'warfarin', pubchemCid: 54678486, smiles: 'CC(=O)CC(C)c1c(O)c2ccccc2oc1=O', drugClass: 'Anticoagulant' },
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // UGT1A1   No crystal structure; AlphaFold predicted
  // ═══════════════════════════════════════════════════════════
  UGT1A1: {
    gene: 'UGT1A1',
    geneName: 'UDP-glucuronosyltransferase 1A1',
    pdbId: null,
    alphafoldId: 'AF-Q9UNQ0-F1',
    uniprotId: 'P22309',
    description: 'UGT1A1 conjugates bilirubin and drugs like irinotecan. The *28 variant (TA7 repeat in promoter) reduces expression   carriers risk irinotecan toxicity (severe neutropenia). Gilbert syndrome is caused by UGT1A1*28.',
    variants: [
      // *28 (rs8175347): promoter TA repeat   no missense
      { rsid: 'rs4148323', allele: '*6', position: 71, refAA: 'G', altAA: 'R', effect: 'Gly71Arg   reduced glucuronidation activity' },
    ],
    substrateDrugs: [
      { name: 'irinotecan', pubchemCid: 60819, smiles: 'CC1(C(=O)O)OCC2OC3=C4C=C5CC(C6=CC=CC=C6N5CC5=C4C(=O)NC3=O)OC2C1', drugClass: 'Chemotherapy' },
    ],
  },

  // ═══════════════════════════════════════════════════════════
  // ADRB1   Beta-1 adrenergic receptor
  // PDB: 6IB8 (beta-1 adrenergic receptor GPCR)
  // ═══════════════════════════════════════════════════════════
  ADRB1: {
    gene: 'ADRB1',
    geneName: 'Beta-1 adrenergic receptor',
    pdbId: '6IB8',
    uniprotId: 'P08588',
    description: 'ADRB1 is the beta-1 adrenergic receptor targeted by beta-blockers (metoprolol, bisoprolol). The Arg389Gly variant (rs1801253) affects receptor-G protein coupling   Gly389 carriers have ~30% reduced HR response to beta-blockers.',
    variants: [
      { rsid: 'rs1801253', allele: 'Arg389Gly', position: 389, refAA: 'R', altAA: 'G', effect: 'Arg389 → Gly389   reduced receptor coupling, attenuated beta-blocker response' },
    ],
    substrateDrugs: [
      { name: 'metoprolol', pubchemCid: 4171,   smiles: 'CC(C)NCC(O)COc1cccc(CCOC)c1', drugClass: 'Beta-blocker' },
      { name: 'bisoprolol', pubchemCid: 2405,   smiles: 'CC(C)NCC(O)COc1ccc2OCCOC2c1', drugClass: 'Beta-blocker' },
    ],
  },
};

// ─────────────────────────────────────────────────────────────
// Helper: get structure for a gene (case-insensitive)
// ─────────────────────────────────────────────────────────────

export function getGeneStructure(gene: string): GeneStructure | null {
  return GENE_STRUCTURES[gene.toUpperCase()] || null;
}

// ─────────────────────────────────────────────────────────────
// Helper: get drug molecule data by drug name
// ─────────────────────────────────────────────────────────────

export function getDrugMolecule(drugName: string): DrugMolecule | null {
  const lower = drugName.toLowerCase();
  for (const structure of Object.values(GENE_STRUCTURES)) {
    const found = structure.substrateDrugs.find(d => d.name.toLowerCase() === lower);
    if (found) return found;
  }
  return null;
}

// ─────────────────────────────────────────────────────────────
// List of all genes with structures available
// ─────────────────────────────────────────────────────────────

export const GENES_WITH_STRUCTURES = Object.keys(GENE_STRUCTURES).sort();
