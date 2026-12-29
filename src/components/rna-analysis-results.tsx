"use client";

import { useState, useEffect, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Progress } from "./ui/progress";
import {
  FlaskConical,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Dna,
  Heart,
  Activity,
  Loader2,
  Download,
  BarChart2,
  Layers,
  Zap,
  ScatterChart as ScatterIcon,
  ExternalLink,
  BookOpen,
  LayoutGrid,
} from "lucide-react";
import AnimatedSpinner from "./animated-spinner";
import VolcanoPlot, { type VolcanoGene } from "./rna-volcano-plot";
import RnaHeatmap,  { type HeatmapGene } from "./rna-heatmap";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface GeneExpression {
  gene_id:          string;
  gene_name?:       string;
  tpm?:             number;
  fpkm?:            number;
  raw_count?:       number;
  fold_change?:     number;
  /** log₂ fold-change from DESeq2 / edgeR */
  log2fc?:          number | null;
  /** Nominal p-value from differential expression test */
  pvalue?:          number | null;
  /** BH-adjusted p-value */
  padj?:            number | null;
  /** Significance tier from AI: "***" | "**" | "*" | "NS" | "no_test" */
  significance_tier?: string;
  /** Disease category assigned by AI (e.g. "Oncogenes", "Cytokines & receptors") */
  disease_category?: string;
  expression_level:  "high" | "normal" | "low" | "silenced" | "unknown";
  insight?:          string;
  related_pathways?: string[];
  dna_correlation?:  string | null;
  tissue_context?:   string;
  /** GTEx tissue context added server-side */
  gtex_context?: {
    fold_vs_normal:  number;
    /** Qualitative level: "very_high" | "high" | "normal" | "low" | "very_low" | "unknown" */
    context_level:   string;
    interpretation:  string;
    gtex_median_tpm: number;
    tissue:          string;
  } | null;
  /** Evidence links added server-side: ClinVar, PubMed, GeneCards, CPIC */
  _evidenceLinks?: Array<{
    source: string;
    url:    string;
    label:  string;
    type?:  string;
  }> | null;
}

export interface RnaPathway {
  pathway_id:   string;
  pathway_name: string;
  /** Database source: KEGG, Reactome, GO:BP, MSigDB, other */
  database?:    string;
  gene_count:   number;
  /** How many overlap genes are statistically significant (padj < 0.05) */
  significant_gene_count?: number;
  enrichment_score: number;
  significance: "high" | "medium" | "low";
  genes:        string[];
  /** Subset of genes with statistical significance */
  significant_genes?: string[];
  description?: string;
  /** Raw Fisher's exact p-value */
  pvalue?:      number | null;
  /** BH-adjusted p-value from Fisher's test */
  padj?:        number | null;
  /** Odds ratio */
  odds_ratio?:  number | null;
  /** Significance tier from Fisher's test */
  significance_tier?: string;
  /** "fisher" = computed by Fisher's exact; "ai" = AI-inferred */
  source?:      "fisher" | "ai";
}

export interface RnaResults {
  summary: {
    total_genes:    number;
    upregulated:    number;
    downregulated:  number;
    silenced:       number;
    normal:         number;
    /** Count of genes with padj < 0.05 (only present for DE datasets) */
    significant?:   number;
    analysis_date:  string;
    tool_source?:   string;
  };
  expression_profile:   Record<string, GeneExpression>;
  health_signals:       Record<string, GeneExpression>;
  pathway_enrichment:   RnaPathway[];
  dna_rna_correlation?: Record<string, { dna_variant: string; rna_expression: GeneExpression; combined_insight: string }>;
  ai_insights?: {
    summary:            string;
    /** Note on data quality / statistical limitations */
    data_quality_note?: string;
    key_findings:       string[];
    recommendations:    string[];
    risk_flags:         string[];
  };
  meta?: {
    total_parsed:    number;
    format_detected: string;
    sample_name:     string | null;
    warnings:        string[];
    ai_provider:     string;
    ai_model:        string;
    /** "fisher_de" | "fisher_expression" */
    enrichment_mode?:      string;
    fisher_pathway_count?: number;
    /** GTEx tissue used for population baseline comparisons */
    tissue?:               string;
  };
}

// ─────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────

const EXPR_CONFIG = {
  high:    { color: "bg-orange-100 text-orange-800 border-orange-200",   icon: <TrendingUp   className="h-3 w-3" />, label: "Overexpressed" },
  normal:  { color: "bg-green-100  text-green-800  border-green-200",    icon: <Minus        className="h-3 w-3" />, label: "Normal" },
  low:     { color: "bg-blue-100   text-blue-800   border-blue-200",     icon: <TrendingDown className="h-3 w-3" />, label: "Underexpressed" },
  silenced:{ color: "bg-gray-100   text-gray-700   border-gray-200",     icon: <Minus        className="h-3 w-3" />, label: "Silenced" },
  unknown: { color: "bg-slate-100  text-slate-700  border-slate-200",    icon: <HelpCircle   className="h-3 w-3" />, label: "Unknown" },
};

function ExpressionBadge({ level }: { level?: string }) {
  const cfg = EXPR_CONFIG[(level as keyof typeof EXPR_CONFIG) || "unknown"] || EXPR_CONFIG.unknown;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${cfg.color}`}>
      {cfg.icon}{cfg.label}
    </span>
  );
}

// ── Significance badge (task 3) ───────────────────────────────
const SIG_CONFIG: Record<string, { color: string; label: string; title: string }> = {
  "***": { color: "bg-red-100 text-red-800 border-red-300",        label: "★★★ p<0.001", title: "Highly significant (padj < 0.001)" },
  "**":  { color: "bg-orange-100 text-orange-800 border-orange-300", label: "★★ p<0.01",   title: "Significant (padj < 0.01)" },
  "*":   { color: "bg-yellow-100 text-yellow-800 border-yellow-300", label: "★ p<0.05",    title: "Significant (padj < 0.05)" },
  "NS":  { color: "bg-slate-100 text-slate-500 border-slate-200",   label: "NS",           title: "Not significant (padj ≥ 0.05)" },
};

function SignificanceBadge({ tier }: { tier?: string | null }) {
  if (!tier || tier === "no_test") return null;
  const cfg = SIG_CONFIG[tier] || SIG_CONFIG["NS"];
  return (
    <span
      title={cfg.title}
      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold border ${cfg.color}`}
    >
      {cfg.label}
    </span>
  );
}

function GeneCard({ geneId, data }: { geneId: string; data: GeneExpression }) {
  const pathways = Array.isArray(data.related_pathways) ? data.related_pathways : [];
  const gtex     = data.gtex_context;

  // GTEx fold display helpers
  const gtexFoldLabel = gtex
    ? `${Math.abs(gtex.fold_vs_normal).toFixed(1)}× ${gtex.fold_vs_normal >= 0 ? "above" : "below"} population median`
    : null;
  const gtexFoldColor = gtex
    ? gtex.fold_vs_normal >= 2
      ? "text-orange-700 bg-orange-50 border-orange-200"
      : gtex.fold_vs_normal <= -2
        ? "text-blue-700 bg-blue-50 border-blue-200"
        : "text-green-700 bg-green-50 border-green-200"
    : "";

  return (
    <div className="border rounded-lg p-3 sm:p-4 bg-white hover:shadow-sm transition-shadow">
      {/* ── Header row ── */}
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-sm font-semibold text-purple-700">
            {data.gene_name || geneId}
          </span>
          {data.gene_name && data.gene_name !== geneId && (
            <span className="font-mono text-xs text-muted-foreground">{geneId}</span>
          )}

          {/* TPM chip */}
          {data.tpm !== undefined && data.tpm !== null && (
            <span className="text-xs bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded border border-purple-100">
              TPM: {Number(data.tpm).toFixed(2)}
            </span>
          )}

          {/* log2FC chip   preferred over raw FC */}
          {data.log2fc !== undefined && data.log2fc !== null ? (
            <span className={`text-xs px-1.5 py-0.5 rounded border font-mono
              ${data.log2fc > 0
                ? "bg-orange-50 text-orange-700 border-orange-100"
                : "bg-blue-50 text-blue-700 border-blue-100"}`}
            >
              log₂FC: {data.log2fc > 0 ? "+" : ""}{Number(data.log2fc).toFixed(3)}
            </span>
          ) : data.fold_change !== undefined && data.fold_change !== null ? (
            <span className={`text-xs px-1.5 py-0.5 rounded border
              ${data.fold_change > 0
                ? "bg-orange-50 text-orange-700 border-orange-100"
                : "bg-blue-50 text-blue-700 border-blue-100"}`}
            >
              FC: {data.fold_change > 0 ? "+" : ""}{Number(data.fold_change).toFixed(2)}
            </span>
          ) : null}

          {/* padj chip */}
          {data.padj !== undefined && data.padj !== null && (
            <span className="text-xs bg-slate-50 text-slate-600 px-1.5 py-0.5 rounded border border-slate-200 font-mono">
              padj: {Number(data.padj) < 0.001
                ? Number(data.padj).toExponential(2)
                : Number(data.padj).toFixed(4)}
            </span>
          )}

          {/* Significance badge */}
          <SignificanceBadge tier={data.significance_tier} />
        </div>
        <ExpressionBadge level={data.expression_level} />
      </div>

      {/* Disease category tag */}
      {data.disease_category && (
        <p className="text-[10px] text-purple-600 font-medium mb-1 uppercase tracking-wide">
          {data.disease_category}
        </p>
      )}

      {/* Tissue context */}
      {data.tissue_context && (
        <p className="text-xs text-muted-foreground mb-1.5">
          Tissue context: {data.tissue_context}
        </p>
      )}

      {/* AI insight */}
      {data.insight && (
        <p className="text-sm text-gray-700 leading-relaxed mb-2">{data.insight}</p>
      )}

      {/* GTEx population baseline */}
      {gtex && (
        <div className={`flex items-start gap-2 p-2 rounded border mb-2 ${gtexFoldColor}`}>
          <Activity className="h-3 w-3 mt-0.5 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-medium flex items-center gap-1.5 flex-wrap">
              GTEx {gtex.tissue}: {gtexFoldLabel}
              {gtex.context_level && gtex.context_level !== "unknown" && gtex.context_level !== "normal" && (
                <span className="text-[10px] font-semibold px-1 py-0.5 rounded bg-white/60 border border-current opacity-80">
                  {gtex.context_level.replace("_", " ")}
                </span>
              )}
            </p>
            <p className="text-[10px] opacity-80">
              Population median TPM: {Number(gtex.gtex_median_tpm).toFixed(2)} · {gtex.interpretation}
            </p>
          </div>
        </div>
      )}

      {/* DNA correlation callout */}
      {data.dna_correlation && (
        <div className="flex items-start gap-1.5 p-2 rounded bg-indigo-50 border border-indigo-100 mb-2">
          <Dna className="h-3 w-3 text-indigo-500 mt-0.5 shrink-0" />
          <p className="text-xs text-indigo-700">{data.dna_correlation}</p>
        </div>
      )}

      {/* Pathway tags */}
      {pathways.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1">
          {pathways.map((p, i) => (
            <span key={i} className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full border border-purple-100">
              {p}
            </span>
          ))}
        </div>
      )}

      {/* Evidence links */}
      {data._evidenceLinks && data._evidenceLinks.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-gray-100">
          <span className="text-[10px] text-muted-foreground flex items-center gap-0.5 mr-0.5">
            <BookOpen className="h-2.5 w-2.5" /> Evidence:
          </span>
          {data._evidenceLinks.map((link, i) => (
            <a
              key={i}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 text-[10px] px-1.5 py-0.5 rounded border
                bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-800 transition-colors"
            >
              {link.source}
              <ExternalLink className="h-2 w-2" />
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

function PathwayCard({ pathway }: { pathway: RnaPathway }) {
  const sigColor = {
    high:   "bg-red-50    text-red-700    border-red-200",
    medium: "bg-amber-50  text-amber-700  border-amber-200",
    low:    "bg-green-50  text-green-700  border-green-200",
  }[pathway.significance] || "bg-gray-50 text-gray-700 border-gray-200";

  const sigGenes   = pathway.significant_genes ?? [];
  const otherGenes = pathway.genes.filter(g => !sigGenes.includes(g));

  const isFisher = pathway.source === "fisher" || pathway.padj != null;

  const padjStr = pathway.padj != null
    ? (pathway.padj < 0.001 ? pathway.padj.toExponential(2) : pathway.padj.toFixed(4))
    : null;
  const pvalStr = pathway.pvalue != null
    ? (pathway.pvalue < 0.001 ? pathway.pvalue.toExponential(2) : pathway.pvalue.toFixed(4))
    : null;

  return (
    <div className="border rounded-lg p-3 sm:p-4 bg-white hover:shadow-sm transition-shadow">

      {/* ── Header: name + source badge + significance ── */}
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
            <p className="text-sm font-semibold text-gray-800 leading-snug">{pathway.pathway_name}</p>
            {isFisher ? (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-semibold bg-green-50 text-green-700 border border-green-200 shrink-0">
                ✓ Fisher's exact
              </span>
            ) : (
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                AI inferred
              </span>
            )}
          </div>
          {pathway.database && (
            <p className="text-[10px] text-muted-foreground font-mono">
              {pathway.database}{pathway.pathway_id ? ` · ${pathway.pathway_id}` : ""}
            </p>
          )}
        </div>
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border shrink-0 ${sigColor}`}>
          {pathway.significance} sig.
        </span>
      </div>

      {/* ── Statistical badges (Fisher's only) ── */}
      {isFisher && (padjStr || pvalStr || pathway.odds_ratio != null) && (
        <div className="flex flex-wrap gap-1.5 mb-2">
          {padjStr && (
            <span className="text-[10px] font-mono bg-slate-50 border border-slate-200 text-slate-700 px-1.5 py-0.5 rounded">
              FDR: {padjStr}
              {pathway.significance_tier && pathway.significance_tier !== "NS" && (
                <span className="ml-1 text-red-600 font-bold">{pathway.significance_tier}</span>
              )}
            </span>
          )}
          {pvalStr && (
            <span className="text-[10px] font-mono bg-slate-50 border border-slate-200 text-slate-500 px-1.5 py-0.5 rounded">
              p: {pvalStr}
            </span>
          )}
          {pathway.odds_ratio != null && (
            <span className="text-[10px] font-mono bg-slate-50 border border-slate-200 text-slate-700 px-1.5 py-0.5 rounded">
              OR: {Number(pathway.odds_ratio).toFixed(1)}×
            </span>
          )}
        </div>
      )}

      {pathway.description && (
        <p className="text-xs text-muted-foreground mb-2">{pathway.description}</p>
      )}

      {/* ── Score bar ── */}
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs text-muted-foreground shrink-0">
          {isFisher
            ? `${sigGenes.length} sig. / ${pathway.gene_count} in pathway`
            : `${pathway.gene_count} genes`}
        </span>
        <div className="flex-1">
          <Progress value={Math.min(100, pathway.enrichment_score * 10)} className="h-1.5" />
        </div>
        <span className="text-xs font-mono text-muted-foreground shrink-0">
          {isFisher
            ? `−log₁₀: ${Number(pathway.enrichment_score).toFixed(1)}`
            : `ES: ${Number(pathway.enrichment_score).toFixed(2)}`}
        </span>
      </div>

      {/* ── Gene chips: significant (red★) then others ── */}
      {(sigGenes.length > 0 || otherGenes.length > 0) && (
        <div className="flex flex-wrap gap-1">
          {sigGenes.map((g, i) => (
            <span key={`sig-${i}`} className="text-xs bg-red-50 text-red-700 px-1.5 py-0.5 rounded font-mono border border-red-200">
              {g}★
            </span>
          ))}
          {otherGenes.slice(0, Math.max(0, 8 - sigGenes.length)).map((g, i) => (
            <span key={`oth-${i}`} className="text-xs bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded font-mono">
              {g}
            </span>
          ))}
          {pathway.genes.length > 8 && (
            <span className="text-xs text-muted-foreground px-1.5 py-0.5">
              +{pathway.genes.length - 8} more
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function GenePanel({
  data,
  emptyMessage,
  sortBy = "expression",
}: {
  data?: Record<string, GeneExpression>;
  emptyMessage: string;
  sortBy?: "expression" | "tpm" | "fold_change" | "log2fc";
}) {
  const entries = Object.entries(data || {}).filter(([, v]) => v && typeof v === "object");

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2">
        <HelpCircle className="h-8 w-8 opacity-30" />
        <p className="text-sm">{emptyMessage}</p>
      </div>
    );
  }

  const exprOrder = { high: 0, low: 1, silenced: 2, normal: 3, unknown: 4 };
  const sorted = [...entries].sort(([, a], [, b]) => {
    if (sortBy === "log2fc") {
      // Significant genes first (padj < 0.05), then by |log2FC| descending
      const aSig = a.padj != null && a.padj < 0.05 ? 0 : 1;
      const bSig = b.padj != null && b.padj < 0.05 ? 0 : 1;
      if (aSig !== bSig) return aSig - bSig;
      const aL = Math.abs(Number(a.log2fc ?? a.fold_change ?? 0));
      const bL = Math.abs(Number(b.log2fc ?? b.fold_change ?? 0));
      return bL - aL;
    }
    if (sortBy === "tpm" && a.tpm !== undefined && b.tpm !== undefined) {
      return b.tpm - a.tpm;
    }
    if (sortBy === "fold_change" && a.fold_change !== undefined && b.fold_change !== undefined) {
      return Math.abs(b.fold_change) - Math.abs(a.fold_change);
    }
    return (exprOrder[a.expression_level as keyof typeof exprOrder] ?? 4) -
           (exprOrder[b.expression_level as keyof typeof exprOrder] ?? 4);
  });

  return (
    <div className="space-y-3">
      {sorted.map(([geneId, gene]) => (
        <GeneCard key={geneId} geneId={geneId} data={gene} />
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Summary stat bar
// ─────────────────────────────────────────────────────────────

function SummaryBar({ summary }: { summary: RnaResults["summary"] }) {
  const total   = summary.total_genes || 1;
  const hasDe   = summary.significant !== undefined;
  const sigPct  = hasDe ? Math.round(((summary.significant ?? 0) / total) * 100) : null;

  return (
    <div className="space-y-3">
      {/* DE-mode indicator */}
      <div className={`flex items-center gap-1.5 text-[10px] font-medium px-2 py-1 rounded-md w-fit
        ${hasDe
          ? "bg-green-50 text-green-700 border border-green-200"
          : "bg-amber-50 text-amber-700 border border-amber-200"}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${hasDe ? "bg-green-500" : "bg-amber-500"}`} />
        {hasDe
          ? `Differential expression mode · ${summary.tool_source ?? "DE table"} · padj available`
          : "Expression-only mode · no p-values · fold-change is exploratory"}
      </div>

      {/* Stat boxes */}
      <div className={`grid gap-2 sm:gap-3 ${hasDe ? "grid-cols-2 sm:grid-cols-5" : "grid-cols-2 sm:grid-cols-4"}`}>
        {[
          { label: "Total Genes",    value: summary.total_genes,   color: "text-purple-700", bg: "bg-purple-50 border-purple-200" },
          { label: "Overexpressed",  value: summary.upregulated,   color: "text-orange-700", bg: "bg-orange-50 border-orange-200" },
          { label: "Underexpressed", value: summary.downregulated, color: "text-blue-700",   bg: "bg-blue-50   border-blue-200" },
          { label: "Silenced",       value: summary.silenced,      color: "text-gray-700",   bg: "bg-gray-50   border-gray-200" },
          ...(hasDe ? [{
            label: "Significant",
            value: summary.significant ?? 0,
            color: "text-red-700",
            bg: "bg-red-50 border-red-200",
            subtitle: sigPct !== null ? `${sigPct}% of total (padj<0.05)` : undefined,
          }] : []),
        ].map(({ label, value, color, bg, subtitle }: any) => (
          <div key={label} className={`p-2.5 rounded-lg border ${bg} text-center`}>
            <p className={`text-lg sm:text-xl font-bold ${color}`}>{(value || 0).toLocaleString()}</p>
            <p className="text-[10px] sm:text-xs text-muted-foreground leading-tight">{label}</p>
            {subtitle && (
              <p className="text-[10px] text-muted-foreground mt-0.5 opacity-70">{subtitle}</p>
            )}
            <Progress
              value={Math.round(((value || 0) / total) * 100)}
              className="h-1 mt-1"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────

export default function RnaAnalysisResults() {
  const [results, setResults]   = useState<RnaResults | null>(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState<string | null>(null);
  const [downloading, setDownloading]       = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    async function fetchResults() {
      try {
        const res = await fetch("/api/rna-analysis");
        if (!res.ok) {
          if (res.status === 404) {
            setError("No RNA analysis found. Upload your RNA-Seq data first.");
            return;
          }
          if (res.status === 401) {
            setError("Please sign in again.");
            return;
          }
          const d = await res.json().catch(() => ({}));
          throw new Error(d.error || "Failed to fetch RNA results");
        }
        const data = await res.json();
        if (data.results && Object.keys(data.results).length > 0) {
          setResults(data.results);
        } else {
          setError("No RNA results available yet.");
        }
      } catch (err: any) {
        setError(err.message || "Failed to load RNA results.");
      } finally {
        setLoading(false);
      }
    }
    fetchResults();
  }, []);

  // ── CSV export (genes) ───────────────────────────────────
  const downloadCsv = () => {
    if (!results?.expression_profile) return;
    setDownloading(true);
    try {
      // Helper: escape a cell value for CSV
      const cell = (v: any) => {
        if (v === null || v === undefined) return "";
        const s = String(v);
        // Wrap in quotes if the value contains a comma, quote, or newline
        return s.includes(",") || s.includes('"') || s.includes("\n")
          ? `"${s.replace(/"/g, '""').replace(/\n/g, " ")}"`
          : s;
      };

      const GENE_HEADER = [
        "section","gene_id","gene_name","expression_level",
        "tpm","fpkm","raw_count","log2fc","fold_change","pvalue","padj",
        "significance_tier","disease_category",
        "gtex_fold_vs_normal","gtex_median_tpm","gtex_tissue","gtex_context_level","gtex_interpretation",
        "insight",
      ];

      const geneRow = (section: string, id: string, g: any) => [
        section,
        id,
        g.gene_name   || "",
        g.expression_level,
        g.tpm         ?? "",
        g.fpkm        ?? "",
        g.raw_count   ?? "",
        g.log2fc      ?? "",
        g.fold_change ?? "",
        g.pvalue      ?? "",
        g.padj        ?? "",
        g.significance_tier ?? "",
        g.disease_category  ?? "",
        g.gtex_context?.fold_vs_normal  ?? "",
        g.gtex_context?.gtex_median_tpm ?? "",
        g.gtex_context?.tissue          ?? "",
        g.gtex_context?.context_level   ?? "",
        cell(g.gtex_context?.interpretation ?? ""),
        cell(g.insight || ""),
      ].join(",");

      const exprRows  = Object.entries(results.expression_profile || {}).map(([id, g]) => geneRow("expression_profile", id, g));
      const sigRows   = Object.entries(results.health_signals     || {}).map(([id, g]) => geneRow("health_signals",      id, g));

      const rows = [GENE_HEADER.join(","), ...exprRows, ...sigRows];

      const blob = new Blob([rows.join("\n")], { type: "text/csv" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `4dna-rna-genes-${new Date().toISOString().split("T")[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  };

  // ── Pathway CSV export ────────────────────────────────────
  const [downloadingPathways, setDownloadingPathways] = useState(false);

  const downloadPathwayCsv = () => {
    const pathways = results?.pathway_enrichment;
    if (!pathways?.length) return;
    setDownloadingPathways(true);
    try {
      const HEADER = [
        "source","pathway_id","pathway_name","database","significance",
        "pvalue","fdr","odds_ratio","significance_tier",
        "gene_count","overlap_genes","overlap_gene_count",
        "enrichment_score","description",
      ].join(",");

      const cell = (v: any) => {
        if (v === null || v === undefined) return "";
        const s = String(v);
        return s.includes(",") || s.includes('"') || s.includes("\n")
          ? `"${s.replace(/"/g, '""').replace(/\n/g, " ")}"`
          : s;
      };

      const rows = pathways.map(pw => [
        pw.source    || "ai",
        pw.pathway_id,
        cell(pw.pathway_name),
        pw.database  || "",
        pw.significance,
        pw.pvalue    ?? "",
        pw.padj      ?? "",
        pw.odds_ratio != null ? Number(pw.odds_ratio).toFixed(3) : "",
        pw.significance_tier ?? "",
        pw.gene_count,
        cell((pw.significant_genes?.length ? pw.significant_genes : pw.genes).join("; ")),
        pw.significant_genes?.length ?? pw.genes.length,
        pw.enrichment_score?.toFixed(3) ?? "",
        cell(pw.description || ""),
      ].join(","));

      const blob = new Blob([[HEADER, ...rows].join("\n")], { type: "text/csv" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `4dna-rna-pathways-${new Date().toISOString().split("T")[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingPathways(false);
    }
  };

  // ── PDF export ────────────────────────────────────────────
  const downloadPdf = async () => {
    if (!results) return;
    setDownloadingPdf(true);

    try {
      const jsPDF    = (await import("jspdf")).default;
      const doc      = new jsPDF({ unit: "mm", format: "a4" });
      const pageW    = doc.internal.pageSize.getWidth();
      const margin   = 15;
      const maxW     = pageW - margin * 2;
      let y          = 20;

      const checkPage = (needed = 20) => {
        if (y + needed > 275) { doc.addPage(); y = 20; }
      };

      // ── Title ──────────────────────────────────────────────
      doc.setFontSize(20);
      doc.setTextColor(100, 50, 150); // purple
      doc.text("4DNA   RNA Analysis Report", margin, y);
      y += 8;

      doc.setFontSize(9);
      doc.setTextColor(120);
      const s = results.summary || {};
      doc.text(
        `Generated: ${new Date().toLocaleDateString()} · ` +
        `${(s.total_genes || 0).toLocaleString()} genes analysed · ` +
        `${s.upregulated || 0} overexpressed · ${s.downregulated || 0} underexpressed · ${s.silenced || 0} silenced`,
        margin, y
      );
      y += 7;

      if (results.meta?.format_detected) {
        doc.setTextColor(80, 80, 80);
        const tissueLabel = results.meta.tissue ? ` · GTEx: ${results.meta.tissue.replace(/_/g, " ")}` : "";
        const sigLabel    = results.summary?.significant != null ? ` · ${results.summary.significant} sig. genes` : "";
        doc.text(`Source: ${results.meta.format_detected} · AI: ${results.meta.ai_provider || "N/A"}${tissueLabel}${sigLabel}`, margin, y);
        y += 6;
        if (results.meta.sample_name) {
          doc.setTextColor(100);
          doc.text(`Sample: ${results.meta.sample_name}`, margin, y);
          y += 5;
        }
      }

      // ── Data quality note ──────────────────────────────────
      if (results.ai_insights?.data_quality_note) {
        checkPage(14);
        doc.setFontSize(8);
        doc.setTextColor(160, 100, 0);
        const noteLines = doc.splitTextToSize(`⚠ ${results.ai_insights.data_quality_note}`, maxW);
        checkPage(noteLines.length * 3.5 + 2);
        doc.text(noteLines, margin, y);
        y += noteLines.length * 3.5 + 3;
      }

      // ── AI Summary ─────────────────────────────────────────
      if (results.ai_insights?.summary) {
        checkPage(20);
        y += 4;
        doc.setDrawColor(200, 180, 240);
        doc.line(margin, y, pageW - margin, y);
        y += 5;
        doc.setFontSize(13);
        doc.setTextColor(100, 50, 150);
        doc.text("AI Summary", margin, y);
        y += 6;

        doc.setFontSize(9);
        doc.setTextColor(60);
        const sumLines = doc.splitTextToSize(results.ai_insights.summary, maxW);
        checkPage(sumLines.length * 4 + 4);
        doc.text(sumLines, margin, y);
        y += sumLines.length * 4 + 2;

        if (results.ai_insights.key_findings?.length) {
          doc.setFontSize(10);
          doc.setTextColor(100, 50, 150);
          doc.text("Key Findings:", margin, y);
          y += 5;
          doc.setFontSize(9);
          doc.setTextColor(60);
          for (const f of results.ai_insights.key_findings) {
            checkPage(8);
            const lines = doc.splitTextToSize("• " + f, maxW - 2);
            doc.text(lines, margin + 2, y);
            y += lines.length * 4 + 1;
          }
          y += 2;
        }

        if (results.ai_insights.risk_flags?.length) {
          checkPage(12);
          doc.setFontSize(10);
          doc.setTextColor(200, 50, 50);
          doc.text("Risk Flags:", margin, y);
          y += 5;
          doc.setFontSize(9);
          doc.setTextColor(150, 30, 30);
          for (const f of results.ai_insights.risk_flags) {
            checkPage(8);
            const lines = doc.splitTextToSize("! " + f, maxW - 2);
            doc.text(lines, margin + 2, y);
            y += lines.length * 4 + 1;
          }
          y += 2;
        }

        if (results.ai_insights.recommendations?.length) {
          checkPage(12);
          doc.setFontSize(10);
          doc.setTextColor(80, 80, 80);
          doc.text("Recommendations:", margin, y);
          y += 5;
          doc.setFontSize(9);
          doc.setTextColor(60);
          for (const r of results.ai_insights.recommendations) {
            checkPage(8);
            const lines = doc.splitTextToSize("• " + r, maxW - 2);
            doc.text(lines, margin + 2, y);
            y += lines.length * 4 + 1;
          }
        }
      }

      // ── Expression Profile ────────────────────────────────
      const exprEntries = Object.entries(results.expression_profile || {})
        .filter(([, v]) => v && typeof v === "object" && v.insight);

      if (exprEntries.length > 0) {
        checkPage(20);
        y += 4;
        doc.setDrawColor(200, 180, 240);
        doc.line(margin, y, pageW - margin, y);
        y += 5;
        doc.setFontSize(13);
        doc.setTextColor(100, 50, 150);
        doc.text(`Gene Expression Profile (${exprEntries.length} genes)`, margin, y);
        y += 6;

        // Sort: high first
        const order = { high: 0, low: 1, silenced: 2, normal: 3, unknown: 4 };
        const sorted = [...exprEntries].sort(([, a], [, b]) =>
          (order[a.expression_level as keyof typeof order] ?? 4) -
          (order[b.expression_level as keyof typeof order] ?? 4)
        );

        for (const [geneId, gene] of sorted.slice(0, 50)) { // top 50 for PDF
          checkPage(20);
          const g = gene as any;

          doc.setFontSize(10);
          doc.setTextColor(100, 50, 150);
          const header = `${g.gene_name || geneId}${g.tpm !== null && g.tpm !== undefined ? "  TPM=" + Number(g.tpm).toFixed(1) : ""}${g.log2fc !== null && g.log2fc !== undefined ? "  log2FC=" + (Number(g.log2fc) > 0 ? "+" : "") + Number(g.log2fc).toFixed(2) : ""}`;
          doc.text(header, margin, y);

          const level = g.expression_level || "unknown";
          const levelColors: Record<string, [number, number, number]> = {
            high:     [200, 100, 0],
            normal:   [30, 150, 80],
            low:      [0, 100, 200],
            silenced: [120, 120, 120],
            unknown:  [120, 120, 120],
          };
          const [r, gr, b] = levelColors[level] || levelColors.unknown;
          doc.setTextColor(r, gr, b);
          const sigLabel = g.significance_tier && g.significance_tier !== "no_test"
            ? ` [${g.significance_tier}]`
            : "";
          doc.text(level.toUpperCase() + sigLabel, pageW - margin - 35, y);
          y += 5;

          if (g.padj !== null && g.padj !== undefined) {
            doc.setFontSize(8);
            doc.setTextColor(100);
            const padjStr = Number(g.padj) < 0.001 ? Number(g.padj).toExponential(2) : Number(g.padj).toFixed(4);
            doc.text(`padj: ${padjStr}`, margin, y);
            y += 4;
          }

          if (g.gtex_context?.fold_vs_normal != null) {
            doc.setFontSize(8);
            const fold    = Number(g.gtex_context.fold_vs_normal);
            const foldStr = `${Math.abs(fold).toFixed(1)}× ${fold >= 0 ? "above" : "below"} GTEx ${g.gtex_context.tissue || "population"} median (${Number(g.gtex_context.gtex_median_tpm).toFixed(1)} TPM)`;
            doc.setTextColor(fold >= 2 ? 180 : fold <= -2 ? 0 : 60, fold >= 2 ? 80 : fold <= -2 ? 100 : 60, fold >= 2 ? 0 : fold <= -2 ? 200 : 60);
            checkPage(5);
            doc.text(foldStr, margin + 2, y);
            y += 4;
          }

          if (g.insight) {
            doc.setFontSize(9);
            doc.setTextColor(60);
            const lines = doc.splitTextToSize(g.insight, maxW);
            checkPage(lines.length * 4 + 4);
            doc.text(lines, margin, y);
            y += lines.length * 4 + 2;
          }
          y += 1;
        }
      }

      // ── Health Signals ────────────────────────────────────
      const healthEntries = Object.entries(results.health_signals || {})
        .filter(([, v]) => v && typeof v === "object" && v.insight);

      if (healthEntries.length > 0) {
        checkPage(20);
        y += 4;
        doc.setDrawColor(180, 100, 240);
        doc.line(margin, y, pageW - margin, y);
        y += 5;
        doc.setFontSize(13);
        doc.setTextColor(120, 40, 160);
        doc.text(`Health Signals (${healthEntries.length} genes)`, margin, y);
        y += 6;

        const hOrder = { high: 0, low: 1, silenced: 2, normal: 3, unknown: 4 };
        const hSorted = [...healthEntries].sort(([, a], [, b]) =>
          (hOrder[a.expression_level as keyof typeof hOrder] ?? 4) -
          (hOrder[b.expression_level as keyof typeof hOrder] ?? 4)
        );

        for (const [geneId, gene] of hSorted.slice(0, 40)) {
          checkPage(22);
          const g = gene as any;

          doc.setFontSize(10);
          doc.setTextColor(120, 40, 160);
          const hdr = `${g.gene_name || geneId}`
            + (g.disease_category ? `  [${g.disease_category}]` : "")
            + (g.tpm != null ? `  TPM=${Number(g.tpm).toFixed(1)}` : "")
            + (g.log2fc != null ? `  log2FC=${Number(g.log2fc) > 0 ? "+" : ""}${Number(g.log2fc).toFixed(2)}` : "");
          doc.text(hdr, margin, y);

          if (g.padj != null) {
            const padjStr = Number(g.padj) < 0.001 ? Number(g.padj).toExponential(2) : Number(g.padj).toFixed(4);
            const tierStr = g.significance_tier && g.significance_tier !== "no_test" ? ` [${g.significance_tier}]` : "";
            doc.setFontSize(8);
            doc.setTextColor(150);
            doc.text(`padj: ${padjStr}${tierStr}`, pageW - margin - 40, y);
          }
          y += 5;

          if (g.insight) {
            doc.setFontSize(9);
            doc.setTextColor(60);
            const lines = doc.splitTextToSize(g.insight, maxW);
            checkPage(lines.length * 4 + 3);
            doc.text(lines, margin, y);
            y += lines.length * 4 + 1;
          }

          if (g.gtex_context?.fold_vs_normal != null) {
            doc.setFontSize(8);
            doc.setTextColor(100, 60, 160);
            const fold    = Number(g.gtex_context.fold_vs_normal);
            const fStr    = `GTEx ${g.gtex_context.tissue || ""}: ${Math.abs(fold).toFixed(1)}× ${fold >= 0 ? "above" : "below"} median (${Number(g.gtex_context.gtex_median_tpm).toFixed(1)} TPM)`;
            checkPage(5);
            doc.text(fStr, margin + 2, y);
            y += 4;
          }
          y += 2;
        }
      }

      // ── DNA × RNA Correlation ──────────────────────────────
      const corrEntries = Object.entries(results.dna_rna_correlation || {});
      if (corrEntries.length > 0) {
        checkPage(20);
        y += 4;
        doc.setDrawColor(180, 180, 220);
        doc.line(margin, y, pageW - margin, y);
        y += 5;
        doc.setFontSize(13);
        doc.setTextColor(50, 50, 150);
        doc.text(`DNA × RNA Correlation (${corrEntries.length} genes)`, margin, y);
        y += 6;

        for (const [geneId, corr] of corrEntries) {
          const c = corr as any;
          checkPage(15);
          doc.setFontSize(10);
          doc.setTextColor(50, 50, 150);
          doc.text(`${c.rna_expression?.gene_name || geneId}   DNA: ${c.dna_variant || "N/A"}`, margin, y);
          y += 5;

          doc.setFontSize(9);
          doc.setTextColor(60);
          const lines = doc.splitTextToSize(c.combined_insight || "", maxW);
          checkPage(lines.length * 4 + 4);
          doc.text(lines, margin, y);
          y += lines.length * 4 + 3;
        }
      }

      // ── Pathway Enrichment ─────────────────────────────────
      const pathways = results.pathway_enrichment || [];
      if (pathways.length > 0) {
        checkPage(20);
        y += 4;
        doc.setDrawColor(200, 180, 240);
        doc.line(margin, y, pageW - margin, y);
        y += 5;
        doc.setFontSize(13);
        doc.setTextColor(100, 50, 150);
        doc.text(`Pathway Enrichment (${pathways.length} pathways)`, margin, y);
        y += 6;

        for (const pw of pathways) {
          checkPage(18);
          doc.setFontSize(10);
          doc.setTextColor(60);
          const isFisher = pw.source === "fisher" || pw.padj != null;
          const srcLabel = isFisher ? " ✓" : " (AI)";
          const sigNote  = pw.significant_gene_count ? ` · ${pw.significant_gene_count} sig.` : "";
          doc.text(`${pw.pathway_name}${srcLabel} (${pw.gene_count} genes${sigNote})`, margin, y);
          y += 5;

          if (isFisher && pw.padj != null) {
            doc.setFontSize(8);
            doc.setTextColor(40, 120, 40);
            const fdrStr = Number(pw.padj) < 0.001 ? Number(pw.padj).toExponential(2) : Number(pw.padj).toFixed(4);
            const orStr  = pw.odds_ratio != null ? `  OR=${Number(pw.odds_ratio).toFixed(1)}×` : "";
            const tierStr = pw.significance_tier && pw.significance_tier !== "NS" ? `  [${pw.significance_tier}]` : "";
            doc.text(`FDR: ${fdrStr}${orStr}${tierStr}  ${pw.database || ""}`, margin + 2, y);
            y += 4;
          }

          if (pw.description) {
            doc.setFontSize(9);
            doc.setTextColor(120);
            const lines = doc.splitTextToSize(pw.description, maxW - 4);
            checkPage(lines.length * 4 + 2);
            doc.text(lines, margin + 2, y);
            y += lines.length * 4 + 2;
          }
          y += 1;
        }
      }

      // ── Footer ─────────────────────────────────────────────
      const pageCount = (doc.internal as any).getNumberOfPages();
      for (let p = 1; p <= pageCount; p++) {
        doc.setPage(p);
        doc.setFontSize(7);
        doc.setTextColor(160);
        doc.text(
          `4DNA RNA Report   For informational purposes only. Not medical advice. Page ${p}/${pageCount}`,
          margin,
          doc.internal.pageSize.getHeight() - 8
        );
      }

      doc.save(`4dna-rna-report-${new Date().toISOString().split("T")[0]}.pdf`);
    } catch (err) {
      console.error("RNA PDF generation failed:", err);
      // Fallback: JSON download
      const blob = new Blob([JSON.stringify(results, null, 2)], { type: "application/json" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `4dna-rna-report-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingPdf(false);
    }
  };

  // ── Loading / error ───────────────────────────────────────
  if (loading) {
    return (
      <Card>
        <CardContent className="flex justify-center items-center py-16">
          <AnimatedSpinner placeholder="Loading RNA results..." message="Fetching your gene expression data..." />
        </CardContent>
      </Card>
    );
  }

  if (error || !results) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-purple-600" />
            RNA Analysis Results
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center items-center py-12">
          <div className="text-center space-y-3">
            <p className="text-muted-foreground">{error || "No results available."}</p>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const { summary, expression_profile, health_signals, pathway_enrichment, dna_rna_correlation, ai_insights } = results;
  const correlationEntries = Object.entries(dna_rna_correlation || {});
  const totalExprGenes = Object.keys(expression_profile || {}).length;
  const totalHealthSig = Object.keys(health_signals || {}).length;

  // ── Volcano plot data   built from expression_profile where padj exists ──
  const volcanoGenes = useMemo<VolcanoGene[]>(() => {
    const genes: VolcanoGene[] = [];
    for (const [geneId, g] of Object.entries(expression_profile || {})) {
      if (g.log2fc === undefined || g.log2fc === null) continue;
      if (g.padj   === undefined || g.padj   === null) continue;
      genes.push({
        gene_id:   geneId,
        gene_name: g.gene_name || geneId,
        log2fc:    Number(g.log2fc),
        padj:      Number(g.padj),
        tpm:       g.tpm ?? null,
      });
    }
    return genes;
  }, [expression_profile]);

  const hasVolcanoData = volcanoGenes.length > 0;

  // ── Heatmap data   top genes by |log2FC| or TPM ──────────
  const heatmapGenes = useMemo<HeatmapGene[]>(() => {
    return Object.entries(expression_profile || {})
      .map(([geneId, g]) => ({
        gene_id:          geneId,
        gene_name:        g.gene_name || geneId,
        log2fc:           g.log2fc   ?? null,
        tpm:              g.tpm      ?? null,
        padj:             g.padj     ?? null,
        significance_tier: g.significance_tier,
        expression_level: g.expression_level,
      }))
      .filter(g => g.log2fc != null || g.tpm != null);
  }, [expression_profile]);

  const hasHeatmapData = heatmapGenes.length > 0;

  // ── Tabs ──────────────────────────────────────────────────
  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header card */}
      <Card className="bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-200">
        <CardHeader className="pb-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-5 w-5 text-purple-600" />
              <div>
                <CardTitle className="text-sm sm:text-base">RNA Analysis Results</CardTitle>
                <CardDescription className="text-xs">
                  Gene expression profile
                  {summary.tool_source && ` · ${summary.tool_source}`}
                  {results.meta?.tissue && ` · GTEx: ${results.meta.tissue.replace(/_/g, " ")}`}
                  {summary.analysis_date && ` · ${new Date(summary.analysis_date).toLocaleDateString()}`}
                </CardDescription>
              </div>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="text-xs border-purple-300 hover:bg-purple-100 self-start sm:self-auto"
              onClick={downloadCsv}
              disabled={downloading}
            >
              {downloading
                ? <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                : <Download className="h-3 w-3 mr-1" />}
              Export CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-xs border-purple-300 hover:bg-purple-100 self-start sm:self-auto"
              onClick={downloadPdf}
              disabled={downloadingPdf}
            >
              {downloadingPdf
                ? <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                : <Download className="h-3 w-3 mr-1" />}
              Export PDF
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-xs border-purple-300 hover:bg-purple-100 self-start sm:self-auto"
              onClick={downloadPathwayCsv}
              disabled={downloadingPathways || !(results?.pathway_enrichment?.length)}
            >
              {downloadingPathways
                ? <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                : <Download className="h-3 w-3 mr-1" />}
              Pathways CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <SummaryBar summary={summary} />
        </CardContent>
      </Card>

      {/* AI insights banner */}
      {ai_insights && (
        <Card className="border-purple-200 bg-purple-50">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
              <Zap className="h-3.5 w-3.5 text-purple-600" />
              AI Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {ai_insights.data_quality_note && (
              <div className="flex items-start gap-1.5 p-2 rounded bg-amber-50 border border-amber-200">
                <AlertTriangle className="h-3 w-3 text-amber-600 mt-0.5 shrink-0" />
                <p className="text-[11px] text-amber-800 leading-relaxed">{ai_insights.data_quality_note}</p>
              </div>
            )}
            {ai_insights.summary && (
              <p className="text-xs sm:text-sm text-purple-900 leading-relaxed">{ai_insights.summary}</p>
            )}
            {ai_insights.key_findings?.length > 0 && (
              <div>
                <p className="text-xs font-medium text-purple-800 mb-1">Key findings</p>
                <ul className="space-y-1">
                  {ai_insights.key_findings.map((f, i) => (
                    <li key={i} className="flex gap-1.5 text-xs text-purple-800">
                      <CheckCircle2 className="h-3 w-3 text-purple-500 mt-0.5 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {ai_insights.risk_flags?.length > 0 && (
              <div>
                <p className="text-xs font-medium text-red-700 mb-1">Risk flags</p>
                <ul className="space-y-1">
                  {ai_insights.risk_flags.map((f, i) => (
                    <li key={i} className="flex gap-1.5 text-xs text-red-700">
                      <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {ai_insights.recommendations?.length > 0 && (
              <div>
                <p className="text-xs font-medium text-gray-700 mb-1">Recommendations</p>
                <ul className="space-y-1">
                  {ai_insights.recommendations.map((r, i) => (
                    <li key={i} className="flex gap-1.5 text-xs text-gray-700">
                      <span className="text-purple-400 mt-0.5">•</span>
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Main tabs */}
      <Tabs defaultValue="expression">
        <TabsList className="flex flex-wrap h-auto gap-1 bg-muted p-1">
          <TabsTrigger value="expression" className="text-xs flex items-center gap-1">
            <BarChart2 className="h-3 w-3" />
            Expression
            <Badge variant="secondary" className="ml-1 text-[10px] h-4 px-1">{totalExprGenes}</Badge>
          </TabsTrigger>
          <TabsTrigger value="health" className="text-xs flex items-center gap-1">
            <Heart className="h-3 w-3" />
            Health Signals
            <Badge variant="secondary" className="ml-1 text-[10px] h-4 px-1">{totalHealthSig}</Badge>
          </TabsTrigger>
          <TabsTrigger value="pathways" className="text-xs flex items-center gap-1">
            <Layers className="h-3 w-3" />
            Pathways
            <Badge variant="secondary" className="ml-1 text-[10px] h-4 px-1">
              {(pathway_enrichment || []).length}
            </Badge>
          </TabsTrigger>
          {correlationEntries.length > 0 && (
            <TabsTrigger value="correlation" className="text-xs flex items-center gap-1">
              <Dna className="h-3 w-3" />
              DNA × RNA
              <Badge variant="secondary" className="ml-1 text-[10px] h-4 px-1">
                {correlationEntries.length}
              </Badge>
            </TabsTrigger>
          )}
          {hasVolcanoData && (
            <TabsTrigger value="volcano" className="text-xs flex items-center gap-1">
              <ScatterIcon className="h-3 w-3" />
              Volcano
              <Badge variant="secondary" className="ml-1 text-[10px] h-4 px-1">
                {volcanoGenes.length}
              </Badge>
            </TabsTrigger>
          )}
          {hasHeatmapData && (
            <TabsTrigger value="heatmap" className="text-xs flex items-center gap-1">
              <LayoutGrid className="h-3 w-3" />
              Heatmap
            </TabsTrigger>
          )}
        </TabsList>

        {/* Expression profile */}
        <TabsContent value="expression" className="mt-4">
          <GenePanel
            data={expression_profile}
            emptyMessage="No expression data available."
            sortBy={hasVolcanoData ? "log2fc" : "tpm"}
          />
        </TabsContent>

        {/* Health signals */}
        <TabsContent value="health" className="mt-4">
          <GenePanel
            data={health_signals}
            emptyMessage="No health-relevant gene signals detected."
            sortBy="expression"
          />
        </TabsContent>

        {/* Pathway enrichment */}
        <TabsContent value="pathways" className="mt-4">
          {!pathway_enrichment || pathway_enrichment.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2">
              <HelpCircle className="h-8 w-8 opacity-30" />
              <p className="text-sm">No enriched pathways detected.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Enrichment method banner */}
              {(() => {
                const fisherCount  = pathway_enrichment.filter(p => p.source === "fisher" || p.padj != null).length;
                const aiCount      = pathway_enrichment.length - fisherCount;
                const enrichMode   = results.meta?.enrichment_mode;
                return (
                  <div className={`flex items-center gap-1.5 text-[10px] font-medium px-2.5 py-1.5 rounded-md
                    ${fisherCount > 0
                      ? "bg-green-50 text-green-700 border border-green-200"
                      : "bg-amber-50 text-amber-700 border border-amber-200"}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${fisherCount > 0 ? "bg-green-500" : "bg-amber-500"}`} />
                    {fisherCount > 0
                      ? `${fisherCount} pathway${fisherCount !== 1 ? "s" : ""} computed by Fisher's exact test (BH FDR) · ${enrichMode === "fisher_de" ? "DE mode   padj-significant genes" : "expression mode   top expressed genes"}`
                      : "AI-inferred pathways only   upload a DESeq2/edgeR file for statistical enrichment"}
                    {aiCount > 0 && fisherCount > 0 && (
                      <span className="ml-1 text-amber-600">· {aiCount} AI-inferred supplement{aiCount !== 1 ? "s" : ""}</span>
                    )}
                  </div>
                );
              })()}

              {[...pathway_enrichment]
                .sort((a, b) => {
                  // Fisher's pathways first, then by enrichment score
                  const aFisher = a.source === "fisher" || a.padj != null ? 0 : 1;
                  const bFisher = b.source === "fisher" || b.padj != null ? 0 : 1;
                  if (aFisher !== bFisher) return aFisher - bFisher;
                  return b.enrichment_score - a.enrichment_score;
                })
                .map((pw) => (
                  <PathwayCard key={pw.pathway_id} pathway={pw} />
                ))}
            </div>
          )}
        </TabsContent>

        {/* DNA × RNA correlation */}
        {correlationEntries.length > 0 && (
          <TabsContent value="correlation" className="mt-4">
            <div className="space-y-3">
              {correlationEntries.map(([geneId, corr]) => (
                <div key={geneId} className="border border-indigo-200 rounded-lg p-3 sm:p-4 bg-indigo-50">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <span className="font-mono text-sm font-semibold text-indigo-700">
                      {corr.rna_expression.gene_name || geneId}
                    </span>
                    <Badge variant="outline" className="text-[10px] border-indigo-300 text-indigo-700">
                      DNA: {corr.dna_variant}
                    </Badge>
                    <ExpressionBadge level={corr.rna_expression.expression_level} />
                  </div>
                  <p className="text-xs sm:text-sm text-indigo-900 leading-relaxed">
                    {corr.combined_insight}
                  </p>
                </div>
              ))}
            </div>
          </TabsContent>
        )}

        {/* Volcano plot */}
        {hasVolcanoData && (
          <TabsContent value="volcano" className="mt-4">
            <VolcanoPlot genes={volcanoGenes} />
          </TabsContent>
        )}

        {/* Heatmap */}
        {hasHeatmapData && (
          <TabsContent value="heatmap" className="mt-4">
            <RnaHeatmap
              genes={heatmapGenes}
              topN={50}
              sampleLabel={results.meta?.sample_name ?? "Sample"}
            />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
