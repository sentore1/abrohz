/**
 * RNA AI Helper
 * Builds AI prompts for RNA-Seq analysis and parses the structured response.
 * Mirrors the pattern in dna-ai-helper.ts but for transcriptomics.
 */

import { type RawGeneEntry, classifyExpression } from "./rna-parser";
import { type AIMessage } from "./ai-provider";
import { jsonrepair } from "jsonrepair";

// ─────────────────────────────────────────────────────────────
// Well-known health-relevant genes the AI should focus on
// ─────────────────────────────────────────────────────────────

const HEALTH_RELEVANT_GENES = new Set([
  // Oncogenes / tumour suppressors
  "TP53","BRCA1","BRCA2","KRAS","MYC","EGFR","PTEN","RB1","APC","CDKN2A",
  "VHL","MLH1","MSH2","MSH6","PALB2","ATM","CHEK2","CDH1","STK11","SMAD4",
  // Inflammation & immune
  "TNF","IL6","IL1B","IL10","IFNG","NFKB1","STAT3","STAT1","CRP","TLR4",
  "IL2","IL4","IL17A","FOXP3","CD4","CD8A","CD19","CD3E",
  // Cardiovascular
  "ACE","AGT","APOE","APOB","LDLR","PCSK9","MYH7","MYBPC3","SCN5A","KCNQ1",
  // Metabolism
  "PPARG","PPARA","ADIPOQ","LEP","LEPR","INS","IRS1","GCK","TCF7L2","HNF1A",
  "G6PC","PHKA2","CPT1A","ACADM","HADHA",
  // Pharmacogenomics
  "CYP1A2","CYP2C9","CYP2C19","CYP2D6","CYP3A4","CYP3A5","TPMT","DPYD",
  "UGT1A1","VKORC1","ABCB1","SLCO1B1","NUDT15",
  // Neurological
  "SNCA","LRRK2","APP","PSEN1","PSEN2","HTT","SOD1","FUS","TARDBP",
  // Aging / longevity
  "SIRT1","SIRT3","FOXO3","TERT","TERC","KLOTHO","IGF1","MTOR","AMPK",
  // Stress response / detox
  "NRF2","HMOX1","SOD2","CAT","GPX1","GSTM1","GSTP1","GSTT1",
]);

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
  },
  dnaVariantGenes?: string[] // gene names from the user's DNA analysis
): AIMessage[] {
  // Separate high-signal genes from the rest
  const highSignal = genes.filter(g => {
    const level = classifyExpression(g);
    return level === "high" || level === "low" || level === "silenced";
  });

  // Flag genes that overlap with the user's known DNA variants
  const dnaGeneSet = new Set((dnaVariantGenes || []).map(g => g.toUpperCase()));

  // Format gene list for the prompt
  const geneLines = genes.map(g => {
    const level  = classifyExpression(g);
    const tpmStr = g.tpm    !== undefined ? ` TPM=${g.tpm.toFixed(2)}`    : "";
    const fcStr  = g.fold_change !== undefined ? ` FC=${g.fold_change > 0 ? "+" : ""}${g.fold_change.toFixed(2)}` : "";
    const cntStr = g.raw_count  !== undefined && g.tpm === undefined ? ` count=${Math.round(g.raw_count)}` : "";
    const name   = g.gene_name && g.gene_name !== g.gene_id ? ` (${g.gene_name})` : "";
    const dnaTag = dnaGeneSet.has((g.gene_name || g.gene_id).toUpperCase()) ? " [DNA_VARIANT]" : "";
    return `${g.gene_id}${name}: ${level}${tpmStr}${fcStr}${cntStr}${dnaTag}`;
  }).join("\n");

  const systemPrompt = `You are a clinical transcriptomics expert and molecular biologist with deep knowledge of RNA-Seq analysis, gene expression biology, pathway analysis, and personalized medicine. You interpret gene expression data to generate clinically meaningful health insights.

Your analysis is grounded in peer-reviewed research and clinical guidelines. You are precise, evidence-based, and clearly distinguish between established findings and emerging research.

IMPORTANT RULES:
- Never invent gene names or pathway names
- Base insights on the expression levels provided
- Flag genes marked [DNA_VARIANT] as priority — these have both a DNA variant AND altered expression
- Always return valid JSON exactly matching the schema provided
- Do not include markdown, code fences, or any text outside the JSON object`;

  const userPrompt = `Analyse the following RNA-Seq gene expression data and return a comprehensive JSON report.

SAMPLE SUMMARY:
- Total genes analysed: ${summary.total_genes.toLocaleString()}
- Overexpressed (high): ${summary.upregulated}
- Underexpressed (low): ${summary.downregulated}
- Silenced: ${summary.silenced}
- Normal expression: ${summary.normal}
- Genes with DNA variant overlap: ${genes.filter(g => dnaGeneSet.has((g.gene_name || g.gene_id).toUpperCase())).length}

GENE EXPRESSION DATA (top ${genes.length} genes by signal strength):
${geneLines}

Return ONLY a valid JSON object matching this exact schema:

{
  "expression_profile": {
    "<gene_id>": {
      "gene_id": string,
      "gene_name": string,
      "expression_level": "high" | "normal" | "low" | "silenced" | "unknown",
      "tpm": number | null,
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
      "gene_count": number,
      "enrichment_score": number,
      "significance": "high" | "medium" | "low",
      "genes": string[],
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
    "key_findings": string[],
    "recommendations": string[],
    "risk_flags": string[]
  }
}

INSTRUCTIONS:
1. expression_profile: Include ALL ${genes.length} genes provided. For each gene give a concise clinical insight (1-2 sentences).
2. health_signals: Include ONLY genes with known health relevance (disease associations, drug metabolism, immune function, oncogenes, etc.). Provide detailed insight.
3. pathway_enrichment: Identify 5-10 enriched biological pathways based on the expressed genes. Score 0-10 (10 = most significant).
4. dna_rna_correlation: Include ONLY genes tagged [DNA_VARIANT]. Explain the combined effect of the DNA variant + altered expression.
5. ai_insights: 2-3 sentence summary, 3-5 key findings, 3-5 actionable recommendations, any risk flags (cancer signatures, immune dysregulation, etc.).
6. If a field has no data, use null for numbers and "" for strings. Use [] for empty arrays.`;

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
    summary:          string;
    key_findings:     string[];
    recommendations:  string[];
    risk_flags:       string[];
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
      summary:         parsed.ai_insights?.summary          || "",
      key_findings:    Array.isArray(parsed.ai_insights?.key_findings)    ? parsed.ai_insights.key_findings    : [],
      recommendations: Array.isArray(parsed.ai_insights?.recommendations) ? parsed.ai_insights.recommendations : [],
      risk_flags:      Array.isArray(parsed.ai_insights?.risk_flags)      ? parsed.ai_insights.risk_flags      : [],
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
