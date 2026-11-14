"use client";

import { useState, useEffect } from "react";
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
} from "lucide-react";
import AnimatedSpinner from "./animated-spinner";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

export interface GeneExpression {
  gene_id:         string;
  gene_name?:      string;
  tpm?:            number;
  fpkm?:           number;
  raw_count?:      number;
  fold_change?:    number;
  expression_level: "high" | "normal" | "low" | "silenced" | "unknown";
  insight?:        string;
  related_pathways?: string[];
  dna_correlation?:  string | null; // cross-ref with DNA variant if available
  tissue_context?:   string;
}

export interface RnaPathway {
  pathway_id:   string;
  pathway_name: string;
  gene_count:   number;
  enrichment_score: number;
  significance: "high" | "medium" | "low";
  genes:        string[];
  description?: string;
}

export interface RnaResults {
  summary: {
    total_genes:    number;
    upregulated:    number;
    downregulated:  number;
    silenced:       number;
    normal:         number;
    analysis_date:  string;
    tool_source?:   string;
  };
  expression_profile:   Record<string, GeneExpression>;
  health_signals:       Record<string, GeneExpression>;
  pathway_enrichment:   RnaPathway[];
  dna_rna_correlation?: Record<string, { dna_variant: string; rna_expression: GeneExpression; combined_insight: string }>;
  ai_insights?: {
    summary:          string;
    key_findings:     string[];
    recommendations:  string[];
    risk_flags:       string[];
  };
  meta?: {
    total_parsed:    number;
    format_detected: string;
    sample_name:     string | null;
    warnings:        string[];
    ai_provider:     string;
    ai_model:        string;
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

function GeneCard({ geneId, data }: { geneId: string; data: GeneExpression }) {
  const pathways = Array.isArray(data.related_pathways) ? data.related_pathways : [];

  return (
    <div className="border rounded-lg p-3 sm:p-4 bg-white hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-sm font-semibold text-purple-700">
            {data.gene_name || geneId}
          </span>
          {data.gene_name && data.gene_name !== geneId && (
            <span className="font-mono text-xs text-muted-foreground">{geneId}</span>
          )}
          {data.tpm !== undefined && (
            <span className="text-xs bg-purple-50 text-purple-700 px-1.5 py-0.5 rounded border border-purple-100">
              TPM: {data.tpm.toFixed(2)}
            </span>
          )}
          {data.fold_change !== undefined && (
            <span className={`text-xs px-1.5 py-0.5 rounded border ${data.fold_change > 0 ? "bg-orange-50 text-orange-700 border-orange-100" : "bg-blue-50 text-blue-700 border-blue-100"}`}>
              FC: {data.fold_change > 0 ? "+" : ""}{data.fold_change.toFixed(2)}
            </span>
          )}
        </div>
        <ExpressionBadge level={data.expression_level} />
      </div>

      {data.tissue_context && (
        <p className="text-xs text-muted-foreground mb-1.5">
          Tissue context: {data.tissue_context}
        </p>
      )}

      {data.insight && (
        <p className="text-sm text-gray-700 leading-relaxed mb-2">{data.insight}</p>
      )}

      {data.dna_correlation && (
        <div className="flex items-start gap-1.5 p-2 rounded bg-indigo-50 border border-indigo-100 mb-2">
          <Dna className="h-3 w-3 text-indigo-500 mt-0.5 shrink-0" />
          <p className="text-xs text-indigo-700">{data.dna_correlation}</p>
        </div>
      )}

      {pathways.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1">
          {pathways.map((p, i) => (
            <span key={i} className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full border border-purple-100">
              {p}
            </span>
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

  return (
    <div className="border rounded-lg p-3 sm:p-4 bg-white hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-2 mb-2">
        <p className="text-sm font-semibold text-gray-800">{pathway.pathway_name}</p>
        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${sigColor}`}>
          {pathway.significance} significance
        </span>
      </div>
      {pathway.description && (
        <p className="text-xs text-muted-foreground mb-2">{pathway.description}</p>
      )}
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs text-muted-foreground">{pathway.gene_count} genes</span>
        <div className="flex-1">
          <Progress value={Math.min(100, pathway.enrichment_score * 10)} className="h-1.5" />
        </div>
        <span className="text-xs font-mono text-muted-foreground">
          ES: {pathway.enrichment_score.toFixed(2)}
        </span>
      </div>
      {pathway.genes.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {pathway.genes.slice(0, 8).map((g, i) => (
            <span key={i} className="text-xs bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded font-mono">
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
  sortBy?: "expression" | "tpm" | "fold_change";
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
  const total = summary.total_genes || 1;
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
      {[
        { label: "Total Genes",    value: summary.total_genes,   color: "text-purple-700", bg: "bg-purple-50 border-purple-200" },
        { label: "Overexpressed",  value: summary.upregulated,   color: "text-orange-700", bg: "bg-orange-50 border-orange-200" },
        { label: "Underexpressed", value: summary.downregulated, color: "text-blue-700",   bg: "bg-blue-50   border-blue-200" },
        { label: "Silenced",       value: summary.silenced,      color: "text-gray-700",   bg: "bg-gray-50   border-gray-200" },
      ].map(({ label, value, color, bg }) => (
        <div key={label} className={`p-2.5 rounded-lg border ${bg} text-center`}>
          <p className={`text-lg sm:text-xl font-bold ${color}`}>{(value || 0).toLocaleString()}</p>
          <p className="text-[10px] sm:text-xs text-muted-foreground">{label}</p>
          <Progress
            value={Math.round(((value || 0) / total) * 100)}
            className="h-1 mt-1"
          />
        </div>
      ))}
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

  // ── CSV export ────────────────────────────────────────────
  const downloadCsv = () => {
    if (!results?.expression_profile) return;
    setDownloading(true);
    try {
      const rows = [
        ["gene_id", "gene_name", "expression_level", "tpm", "fpkm", "raw_count", "fold_change", "insight"].join(","),
        ...Object.entries(results.expression_profile).map(([id, g]) =>
          [
            id,
            g.gene_name || "",
            g.expression_level,
            g.tpm       ?? "",
            g.fpkm      ?? "",
            g.raw_count ?? "",
            g.fold_change ?? "",
            `"${(g.insight || "").replace(/"/g, "'")}"`,
          ].join(",")
        ),
      ];
      const blob = new Blob([rows.join("\n")], { type: "text/csv" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `4dna-rna-expression-${new Date().toISOString().split("T")[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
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
      doc.text("4DNA — RNA Analysis Report", margin, y);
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
        doc.text(`Source format: ${results.meta.format_detected} · AI provider: ${results.meta.ai_provider || "N/A"}`, margin, y);
        y += 6;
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
          const header = `${g.gene_name || geneId}${g.tpm !== null && g.tpm !== undefined ? "  TPM=" + Number(g.tpm).toFixed(1) : ""}`;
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
          doc.text(level.toUpperCase(), pageW - margin - 30, y);
          y += 5;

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
          doc.text(`${c.rna_expression?.gene_name || geneId} — DNA: ${c.dna_variant || "N/A"}`, margin, y);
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
          checkPage(15);
          doc.setFontSize(10);
          doc.setTextColor(60);
          doc.text(`${pw.pathway_name} (${pw.gene_count} genes, ES=${pw.enrichment_score?.toFixed(1)})`, margin, y);
          y += 5;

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
          `4DNA RNA Report — For informational purposes only. Not medical advice. Page ${p}/${pageCount}`,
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
        </TabsList>

        {/* Expression profile */}
        <TabsContent value="expression" className="mt-4">
          <GenePanel
            data={expression_profile}
            emptyMessage="No expression data available."
            sortBy="tpm"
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
              {[...pathway_enrichment]
                .sort((a, b) => b.enrichment_score - a.enrichment_score)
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
      </Tabs>
    </div>
  );
}
