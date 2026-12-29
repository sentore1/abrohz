/**
 * RNA AI Helper
 * Builds AI prompts for RNA-Seq analysis and parses the structured response.
 * Mirrors the pattern in dna-ai-helper.ts but for transcriptomics.
 */

import { type RawGeneEntry, classifyExpression } from "./rna-parser";
import { type AIMessage } from "./ai-provider";
import { jsonrepair } from "jsonrepair";

// ─────────────────────────────────────────────────────────────
// Health-relevant gene catalogue   grouped by disease category
// Each group is used both for health_signals filtering and to
// give the AI explicit categorical context in the prompt.
// ─────────────────────────────────────────────────────────────

export const GENE_CATEGORIES: Record<string, string[]> = {
  // ── Oncology ──────────────────────────────────────────────
  "Tumour suppressors": [
    "TP53","RB1","PTEN","APC","VHL","CDKN2A","CDKN2B","NF1","NF2",
    "WT1","SMAD4","SMAD2","SMAD3","STK11","CDH1","MLH1","MSH2","MSH6",
    "PMS2","MLH3","EPCAM","BRCA1","BRCA2","PALB2","RAD51C","RAD51D",
    "CHEK2","ATM","ATR","BRIP1","NBN","BARD1","FANCD2","FANCM",
  ],
  "Oncogenes": [
    "MYC","MYCN","KRAS","NRAS","HRAS","BRAF","EGFR","ERBB2","ERBB3",
    "MET","ALK","RET","ROS1","FGFR1","FGFR2","FGFR3","FGFR4","KIT",
    "PDGFRA","PDGFRB","FLT3","JAK2","JAK1","STAT5A","STAT5B","BCL2",
    "BCL6","CCND1","CDK4","CDK6","MDM2","MDM4","PIK3CA","AKT1","AKT2",
    "MTOR","RHEB","TSC1","TSC2",
  ],
  "DNA damage response": [
    "BRCA1","BRCA2","ATM","ATR","CHEK1","CHEK2","RAD51","XRCC1","XRCC3",
    "ERCC1","ERCC2","MLH1","MSH2","PALB2","FANCA","FANCC","FANCD2",
    "FANCE","FANCF","FANCG","FANCI","FANCJ","FANCL","FANCM","FANCN",
    "FANCP","FANCQ","FANCS","FANCT","FANCU","FANCV","FANCW",
  ],

  // ── Inflammation & immune system ──────────────────────────
  "Cytokines & receptors": [
    "TNF","TNFRSF1A","IL1A","IL1B","IL1RN","IL2","IL2RA","IL4","IL4R",
    "IL6","IL6R","IL6ST","IL10","IL10RA","IL12A","IL12B","IL13","IL17A",
    "IL17F","IL17RA","IL18","IL18R1","IL21","IL23A","IL33","IL36A",
    "IL36B","IL36G","TGFB1","TGFB2","TGFB3","IFNA1","IFNB1","IFNG",
    "IFNGR1","IFNGR2","CSF1","CSF2","CSF3","CXCL8","CXCL10","CXCL12",
    "CCL2","CCL5","CCL11","VEGFA","VEGFB","VEGFC",
  ],
  "Immune checkpoints": [
    "PDCD1","CD274","PDCD1LG2","CTLA4","CD80","CD86","LAG3","TIM3",
    "HAVCR2","TIGIT","VSIR","CD276","VTCN1","BTNL2","IDO1","IDO2",
  ],
  "Innate immunity": [
    "TLR1","TLR2","TLR3","TLR4","TLR5","TLR6","TLR7","TLR8","TLR9",
    "MYD88","TRIF","TICAM1","MAVS","STING1","CGAS","IRF3","IRF7",
    "NFKB1","NFKB2","RELA","RELB","NLRP3","NLRP1","CASP1","PYCARD",
    "IRAK1","IRAK4","TRAF3","TRAF6",
  ],
  "Adaptive immunity": [
    "CD4","CD8A","CD8B","CD3E","CD3D","CD3G","CD19","CD20","MS4A1",
    "CD22","CD27","CD28","CD40","CD40LG","CD44","CD45","PTPRC","FOXP3",
    "RORC","TBX21","GATA3","BCL6","PRDM1","IRF4","IRF8","PAX5","EBF1",
  ],

  // ── Cardiovascular ────────────────────────────────────────
  "Cardiomyopathy": [
    "MYH7","MYH6","MYBPC3","TNNT2","TNNI3","TPM1","ACTC1","MYL2",
    "MYL3","TNNC1","TTN","PLN","LMNA","DES","EMD","DSP","PKP2",
    "DSG2","DSC2","JUP","RYR2","SCN5A","KCNQ1","KCNH2","KCNE1",
  ],
  "Lipid & vascular": [
    "APOE","APOB","APOA1","APOA2","APOC3","LDLR","PCSK9","LPL","CETP",
    "LCAT","ABCA1","ABCG5","ABCG8","ACE","ACE2","AGT","AGTR1","AGTR2",
    "NOS3","NOS2","EDN1","EDNRA","EDNRB","CYP11B2","HSD11B1","HSD11B2",
  ],

  // ── Metabolism & endocrine ────────────────────────────────
  "Glucose & insulin": [
    "INS","IGF1","IGF2","IGF1R","INSR","IRS1","IRS2","GCK","HK1","HK2",
    "G6PC","G6PC2","GYS1","GYS2","PYGL","PYGM","TCF7L2","HNF1A","HNF4A",
    "HNF1B","PDX1","NEUROD1","KCNJ11","ABCC8","GCGR","GLP1R","GIPR",
  ],
  "Lipid metabolism": [
    "PPARA","PPARG","PPARD","RXRA","FASN","ACC1","ACACA","ACACB","ACLY",
    "DGAT1","DGAT2","MGAT1","LIPE","PLIN1","ATGL","PNPLA3","PNPLA5",
    "HMGCR","SQLE","FDFT1","DHCR7","CYP51A1","LDLR","IDOL","INSIG1",
  ],
  "Adipokines & energy": [
    "ADIPOQ","LEP","LEPR","RETN","NAMPT","FGF21","FGF19","FGF23",
    "CTRP3","CTRP9","RARRES2","RBP4","ANGPTL3","ANGPTL4","ANGPTL8",
    "SIRT1","SIRT3","SIRT6","AMPK","PRKAA1","PRKAA2","UCP1","UCP2","UCP3",
  ],
  "Thyroid & adrenal": [
    "TSHR","TPO","TG","DIO1","DIO2","DIO3","THRB","THRA","NKX2-1",
    "PAX8","CYP21A2","CYP11B1","CYP11B2","CYP17A1","HSD3B1","HSD3B2",
    "NR5A1","STAR","MC2R","ACTH","POMC","CRH","CRHR1",
  ],

  // ── Pharmacogenomics ──────────────────────────────────────
  "Drug metabolism CYPs": [
    "CYP1A1","CYP1A2","CYP1B1","CYP2A6","CYP2B6","CYP2C8","CYP2C9",
    "CYP2C19","CYP2D6","CYP2E1","CYP3A4","CYP3A5","CYP3A7","CYP4F2",
  ],
  "Drug transporters & conjugation": [
    "ABCB1","ABCB11","ABCC1","ABCC2","ABCC4","ABCG2","SLCO1B1","SLCO1B3",
    "SLC22A1","SLC22A2","SLC22A6","UGT1A1","UGT1A3","UGT1A4","UGT1A6",
    "UGT1A9","UGT2B7","UGT2B15","UGT2B17","TPMT","NUDT15","DPYD",
    "VKORC1","F5","F2","PROS1","PROC",
  ],

  // ── Neurological ─────────────────────────────────────────
  "Neurodegeneration": [
    "SNCA","LRRK2","PINK1","PARK7","VPS35","GBA","MAPT","APP","PSEN1",
    "PSEN2","APOE","CLU","CR1","BIN1","PICALM","ABCA7","CD2AP",
    "EPHA1","CD33","MS4A6A","FERMT2","SLC24A4","PTK2B","MEF2C",
    "NME8","ZCWPW1","CELF1","TOMM40","PVRL2","BCAM","BIN1",
    "HTT","ATXN1","ATXN2","ATXN3","ATXN7","ATXN8OS","CACNA1A",
    "SOD1","FUS","TARDBP","C9orf72","TBK1","OPTN","SQSTM1",
  ],
  "Neurotransmission": [
    "SLC6A4","HTR2A","HTR1A","DRD2","DRD3","DRD4","COMT","MAO A",
    "MAOA","MAOB","GABRA1","GABRA2","GABRB3","GRIN1","GRIN2A","GRIN2B",
    "CHRNA4","CHRNB2","SCN1A","SCN2A","SCN8A","KCNQ2","KCNQ3","TSC1","TSC2",
  ],

  // ── Aging & longevity ─────────────────────────────────────
  "Longevity pathways": [
    "SIRT1","SIRT2","SIRT3","SIRT4","SIRT5","SIRT6","SIRT7",
    "FOXO1","FOXO3","FOXO4","FOXO6","TERT","TERC","DKC1","TINF2",
    "KLOTHO","KLOTHO-B","GHR","IGF1","INSR","MTOR","RPTOR","RICTOR",
    "TSC1","TSC2","AMPK","PRKAA1","PRKAA2","ATG1","ATG5","ATG7",
    "BECN1","LC3","LAMP2","P62","SQSTM1","ULK1","ULK2",
  ],

  // ── Oxidative stress & detox ──────────────────────────────
  "Antioxidant defence": [
    "NFE2L2","KEAP1","NQO1","HMOX1","HMOX2","SOD1","SOD2","SOD3",
    "CAT","GPX1","GPX2","GPX3","GPX4","GSTM1","GSTM3","GSTP1","GSTT1",
    "TXNRD1","TXNRD2","TXN","PRDX1","PRDX2","PRDX3","PRDX4","PRDX5",
    "SRXN1","MT1A","MT2A","SESN1","SESN2","SESN3",
  ],

  // ── Reproductive & hormonal ───────────────────────────────
  "Hormones & reproduction": [
    "ESR1","ESR2","PGR","AR","SHBG","FSH","LH","FSHB","LHB","CGA",
    "GNRH1","GNRHR","PRLR","PRL","GH1","GHR","BRCA1","BRCA2",
    "FOXL2","BMP15","GDF9","AMH","AMHR2","HOXA13","HOXD13","SRY",
    "SOX9","WT1","SF1","NR5A1","DHEA","HSD17B1","CYP19A1",
  ],

  // ── Fibrosis & connective tissue ─────────────────────────
  "Fibrosis": [
    "COL1A1","COL1A2","COL3A1","COL4A1","COL4A2","COL5A1","COL6A1",
    "FN1","VIM","ACTA2","TGFB1","TGFBR1","TGFBR2","SMAD2","SMAD3",
    "MMP2","MMP9","MMP13","TIMP1","TIMP2","LOXL2","CTGF","CCN2",
    "PDGFB","PDGFRB","THY1","ENG","ACVRL1","BMPR2",
  ],
};

// Flat set for fast O(1) lookup (used by filterHealthRelevantGenes)
const HEALTH_RELEVANT_GENES = new Set<string>(
  Object.values(GENE_CATEGORIES).flat()
);

// ─────────────────────────────────────────────────────────────
// Format a gene entry as a compact, information-dense line
// for the AI prompt, including all statistical fields.
// ─────────────────────────────────────────────────────────────

function formatGeneLine(g: RawGeneEntry, dnaGeneSet: Set<string>): string {
  const level  = classifyExpression(g);
  const name   = g.gene_name && g.gene_name !== g.gene_id ? ` (${g.gene_name})` : "";
  const dnaTag = dnaGeneSet.has((g.gene_name || g.gene_id).toUpperCase()) ? " [DNA_VARIANT]" : "";

  const parts: string[] = [`${g.gene_id}${name}: ${level}`];

  // Quantification values
  if (g.tpm !== undefined)      parts.push(`TPM=${g.tpm.toFixed(2)}`);
  if (g.fpkm !== undefined && g.tpm === undefined) parts.push(`FPKM=${g.fpkm.toFixed(2)}`);
  if (g.raw_count !== undefined && g.tpm === undefined && g.fpkm === undefined) {
    parts.push(`count=${Math.round(g.raw_count)}`);
  }

  // DE statistics   the most important fields for the AI
  if (g.log2fc !== undefined) {
    parts.push(`log2FC=${g.log2fc > 0 ? "+" : ""}${g.log2fc.toFixed(3)}`);
  } else if (g.fold_change !== undefined) {
    parts.push(`FC=${g.fold_change > 0 ? "+" : ""}${g.fold_change.toFixed(2)}`);
  }

  if (g.padj !== undefined) {
    // Format very small values in scientific notation for readability
    const padjStr = g.padj < 0.001 ? g.padj.toExponential(2) : g.padj.toFixed(4);
    parts.push(`padj=${padjStr}`);
  } else if (g.pvalue !== undefined) {
    const pStr = g.pvalue < 0.001 ? g.pvalue.toExponential(2) : g.pvalue.toFixed(4);
    parts.push(`pval=${pStr}`);
  }

  // Significance confidence tag
  if (g.padj !== undefined) {
    if      (g.padj < 0.001) parts.push("[SIG***]");
    else if (g.padj < 0.01)  parts.push("[SIG**]");
    else if (g.padj < 0.05)  parts.push("[SIG*]");
    else                      parts.push("[NS]");
  }

  return `${parts.join(" ")}${dnaTag}`;
}

// ─────────────────────────────────────────────────────────────
// Build the AI message array for RNA analysis
// ─────────────────────────────────────────────────────────────

export function buildRnaAIMessages(
  genes: RawGeneEntry[],
  summary: {
    total_genes:   number;
    upregulated:   number;
    downregulated: number;
    silenced:      number;
    normal:        number;
    significant?:  number;
  },
  dnaVariantGenes?: string[]
): AIMessage[] {
  const dnaGeneSet = new Set((dnaVariantGenes || []).map(g => g.toUpperCase()));

  // Determine whether this dataset has statistical testing output
  const hasDE   = genes.some(g => g.padj !== undefined || g.log2fc !== undefined);
  const hasPadj = genes.some(g => g.padj !== undefined);
  const sigCount = summary.significant ?? genes.filter(g => g.padj !== undefined && g.padj < 0.05).length;
  const dnaOverlap = genes.filter(g => dnaGeneSet.has((g.gene_name || g.gene_id).toUpperCase())).length;

  const geneLines = genes.map(g => formatGeneLine(g, dnaGeneSet)).join("\n");

  // ── Build category context for health_signals instruction ──
  const categoryLines = Object.entries(GENE_CATEGORIES)
    .map(([cat, geneList]) => {
      const present = geneList.filter(gn => genes.some(
        g => (g.gene_id.toUpperCase() === gn.toUpperCase()) ||
             (g.gene_name?.toUpperCase() === gn.toUpperCase())
      ));
      return present.length ? `  ${cat}: ${present.join(", ")}` : null;
    })
    .filter(Boolean)
    .join("\n");

  // ── System prompt ─────────────────────────────────────────
  const systemPrompt = `You are a clinical transcriptomics expert with deep expertise in RNA-Seq analysis, differential gene expression, pathway biology, and personalised medicine. You work at the standard of a senior bioinformatician submitting results to a peer-reviewed journal.

STATISTICAL INTERPRETATION RULES:
- A gene is TRULY differentially expressed only when BOTH conditions are met: |log2FC| ≥ 1 AND padj < 0.05.
- If padj is not available, treat TPM-based thresholds (>100 = high, <1 = low, <0.1 = silenced) as exploratory, not definitive.
- Genes tagged [SIG***] (padj<0.001), [SIG**] (padj<0.01), or [SIG*] (padj<0.05) are statistically significant   mention their significance tier explicitly in insights.
- Genes tagged [NS] (not significant) should be noted as "nominally altered but not statistically significant" rather than reported as differentially expressed.
- Never conflate fold-change alone with biological significance.

PATHWAY ENRICHMENT RULES:
- Use established pathway databases: KEGG, Reactome, Gene Ontology (Biological Process), MSigDB Hallmarks.
- Name pathways precisely (e.g., "KEGG: p53 signaling pathway", "Reactome: Interferon gamma signalling", "GO:BP: response to hypoxia").
- Enrichment score (0–10): weight by number of significant genes in pathway, strength of regulation, and clinical relevance. Reserve 8–10 for pathways with ≥3 significant genes all with padj<0.01.
- Assign pathway_id using standard identifiers where known (e.g., "hsa04115", "R-HSA-877300", "GO:0001525").

CONTENT RULES:
- Never invent gene names, pathway names, or database IDs.
- Cite the statistical tier ([SIG*/***/***] or [NS]) in every gene insight.
- Flag genes tagged [DNA_VARIANT] as priority   dual DNA variant + altered expression constitutes compounded molecular evidence.
- Always return valid JSON exactly matching the schema. No markdown, no code fences, no text outside the JSON.`;

  // ── User prompt ───────────────────────────────────────────
  const userPrompt = `Analyse the following RNA-Seq gene expression data and return a comprehensive JSON transcriptomics report.

═══ SAMPLE STATISTICS ═══
Total genes analysed:        ${summary.total_genes.toLocaleString()}
Overexpressed (high):        ${summary.upregulated}
Underexpressed (low):        ${summary.downregulated}
Silenced:                    ${summary.silenced}
Statistically significant:   ${sigCount}${hasPadj ? " (padj < 0.05)" : " (no padj   TPM-based)"}
Genes with DE testing:       ${hasDE ? "YES   log2FC and padj available" : "NO   expression levels only"}
DNA variant overlap:         ${dnaOverlap} genes

═══ HEALTH-RELEVANT GENES DETECTED ═══
${categoryLines || "  (none detected in this gene set)"}

═══ GENE EXPRESSION DATA (top ${genes.length} genes by signal priority) ═══
Format: GENE_ID (name): level  TPM=X  log2FC=±Y  padj=Z  [SIG*/NS]  [DNA_VARIANT]
${geneLines}

═══ OUTPUT SCHEMA ═══
Return ONLY a valid JSON object matching this exact schema:

{
  "expression_profile": {
    "<gene_id>": {
      "gene_id": string,
      "gene_name": string,
      "expression_level": "high" | "normal" | "low" | "silenced" | "unknown",
      "tpm": number | null,
      "log2fc": number | null,
      "padj": number | null,
      "significance_tier": "***" | "**" | "*" | "NS" | "no_test",
      "fold_change": number | null,
      "insight": string,
      "tissue_context": string,
      "related_pathways": string[],
      "dna_correlation": string | null
    }
  },
  "health_signals": {
    "<gene_id>": {
      "gene_id": string,
      "gene_name": string,
      "expression_level": "high" | "normal" | "low" | "silenced" | "unknown",
      "tpm": number | null,
      "log2fc": number | null,
      "padj": number | null,
      "significance_tier": "***" | "**" | "*" | "NS" | "no_test",
      "disease_category": string,
      "insight": string,
      "tissue_context": string,
      "related_pathways": string[],
      "dna_correlation": string | null
    }
  },
  "pathway_enrichment": [
    {
      "pathway_id": string,
      "pathway_name": string,
      "database": "KEGG" | "Reactome" | "GO:BP" | "MSigDB" | "other",
      "gene_count": number,
      "significant_gene_count": number,
      "enrichment_score": number,
      "significance": "high" | "medium" | "low",
      "genes": string[],
      "significant_genes": string[],
      "description": string
    }
  ],
  "dna_rna_correlation": {
    "<gene_id>": {
      "dna_variant": string,
      "rna_expression": {
        "gene_id": string,
        "gene_name": string,
        "expression_level": "high" | "normal" | "low" | "silenced" | "unknown",
        "tpm": number | null,
        "log2fc": number | null,
        "padj": number | null,
        "significance_tier": "***" | "**" | "*" | "NS" | "no_test",
        "insight": string,
        "tissue_context": string,
        "related_pathways": string[],
        "dna_correlation": string | null
      },
      "combined_insight": string
    }
  },
  "ai_insights": {
    "summary": string,
    "data_quality_note": string,
    "key_findings": string[],
    "recommendations": string[],
    "risk_flags": string[]
  }
}

═══ INSTRUCTIONS ═══
1. expression_profile: Include ALL ${genes.length} genes. For each gene write a 1–2 sentence insight that MUST cite the significance tier ([SIG*], [SIG**], [SIG***], or [NS]/[no_test]) and explain the biological consequence.
2. health_signals: Include only genes from known disease-associated categories (oncogenes, tumour suppressors, immune, cardiovascular, metabolic, PGx, neurological, aging). Provide a 2–3 sentence insight citing statistical evidence. Add "disease_category" matching the category headers above.
3. pathway_enrichment: Identify 6–12 enriched pathways using KEGG/Reactome/GO. Count separately how many genes in the pathway are statistically significant. Score 0–10; reserve ≥8 for pathways with ≥3 genes at padj<0.01.
4. dna_rna_correlation: Include ONLY genes tagged [DNA_VARIANT]. Explain how the germline/somatic variant compounds the transcriptomic alteration.
5. ai_insights: data_quality_note must state whether this is a DE analysis (padj available) or expression-only (TPM/count), and what interpretive limitations that creates. Summary 2–3 sentences. 3–5 key findings citing gene names and significance tiers. 3–5 actionable recommendations with clinical rationale. Risk flags: cancer signatures, immune dysregulation, PGx interactions (mention specific drugs), metabolic syndrome signals.
6. significance_tier: "***" if padj<0.001, "**" if padj<0.01, "*" if padj<0.05, "NS" if padj≥0.05, "no_test" if padj not available.
7. Use null for absent numbers and "" for absent strings. Use [] for empty arrays.`;

  return [
    { role: "system", content: systemPrompt },
    { role: "user",   content: userPrompt },
  ];
}

// ─────────────────────────────────────────────────────────────
// Parse and validate AI response
// ─────────────────────────────────────────────────────────────

export interface ParsedRnaAIResponse {
  expression_profile:   Record<string, any>;
  health_signals:       Record<string, any>;
  pathway_enrichment:   any[];
  dna_rna_correlation:  Record<string, any>;
  ai_insights:          {
    summary:            string;
    data_quality_note?: string;
    key_findings:       string[];
    recommendations:    string[];
    risk_flags:         string[];
  };
}

export function parseRnaAIResponse(raw: string): ParsedRnaAIResponse {
  // Strip any markdown fences the model might have added despite instructions
  let cleaned = raw.trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");

  // Use jsonrepair to handle minor JSON errors
  let parsed: any;
  try {
    parsed = JSON.parse(jsonrepair(cleaned));
  } catch {
    // Last resort: extract JSON object from surrounding text
    const match = cleaned.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("Could not extract JSON from AI response");
    parsed = JSON.parse(jsonrepair(match[0]));
  }

  // Normalise and provide defaults for all required keys
  return {
    expression_profile:  parsed.expression_profile  || {},
    health_signals:      parsed.health_signals       || {},
    pathway_enrichment:  Array.isArray(parsed.pathway_enrichment) ? parsed.pathway_enrichment : [],
    dna_rna_correlation: parsed.dna_rna_correlation  || {},
    ai_insights: {
      summary:           parsed.ai_insights?.summary          || "",
      data_quality_note: parsed.ai_insights?.data_quality_note || "",
      key_findings:      Array.isArray(parsed.ai_insights?.key_findings)    ? parsed.ai_insights.key_findings    : [],
      recommendations:   Array.isArray(parsed.ai_insights?.recommendations) ? parsed.ai_insights.recommendations : [],
      risk_flags:        Array.isArray(parsed.ai_insights?.risk_flags)      ? parsed.ai_insights.risk_flags      : [],
    },
  };
}

// ─────────────────────────────────────────────────────────────
// Filter genes that are health-relevant (pre-AI quick pass)
// ─────────────────────────────────────────────────────────────

export function filterHealthRelevantGenes(genes: RawGeneEntry[]): RawGeneEntry[] {
  return genes.filter(g => {
    const id   = (g.gene_id   || "").toUpperCase();
    const name = (g.gene_name || "").toUpperCase();
    return HEALTH_RELEVANT_GENES.has(id) || HEALTH_RELEVANT_GENES.has(name);
  });
}
