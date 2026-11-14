"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Button } from "./ui/button";
import {
  Activity,
  Salad,
  Heart,
  Brain,
  Shield,
  Download,
  Leaf,
  FlaskConical,
  Sun,
  Dna,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
} from "lucide-react";
import AnimatedSpinner from "./animated-spinner";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

interface VariantInsight {
  genotype?:              string;
  insight?:               string;
  risk_level?:            "high" | "medium" | "low" | "neutral" | "unknown";
  confidence?:            "high" | "medium" | "low";
  clinical_significance?: string;
  recommendations?:       string[];
  related_conditions?:    string[];
  gene?:                  string;
  drug_data?:             any;
  allele_frequency?:      number;
  [key: string]:          any;
}

type SectionData = Record<string, VariantInsight>;

interface AnalysisResults {
  health_insights?:          SectionData;
  fitness_recommendations?:  SectionData;
  nutrition_advice?:         SectionData;
  drug_response?:            SectionData;
  reproductive_health?:      SectionData;
  exercise_genomics?:        SectionData;
  environmental_sensitivity?:SectionData;
  longevity_aging?:          SectionData;
  food_sensitivities?:       SectionData;
  batch_info?:               any;
  [key: string]:             any;
}

// ─────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────

const RISK_CONFIG = {
  high:    { color: "bg-red-100 text-red-800 border-red-200",    icon: <AlertTriangle className="h-3 w-3" />,  label: "High Risk" },
  medium:  { color: "bg-amber-100 text-amber-800 border-amber-200", icon: <AlertTriangle className="h-3 w-3" />, label: "Medium" },
  low:     { color: "bg-green-100 text-green-800 border-green-200", icon: <CheckCircle2 className="h-3 w-3" />,  label: "Low Risk" },
  neutral: { color: "bg-blue-100 text-blue-800 border-blue-200",    icon: <CheckCircle2 className="h-3 w-3" />,  label: "Neutral" },
  unknown: { color: "bg-gray-100 text-gray-700 border-gray-200",    icon: <HelpCircle className="h-3 w-3" />,    label: "Unknown" },
};

function RiskBadge({ level }: { level?: string }) {
  const cfg = RISK_CONFIG[(level as keyof typeof RISK_CONFIG) || "unknown"] || RISK_CONFIG.unknown;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${cfg.color}`}>
      {cfg.icon}{cfg.label}
    </span>
  );
}

function VariantCard({ rsid, data }: { rsid: string; data: VariantInsight }) {
  const insight = data.insight || data.advice || data.recommendation || "";
  const recs    = Array.isArray(data.recommendations) ? data.recommendations : [];
  const conds   = Array.isArray(data.related_conditions) ? data.related_conditions : [];
  const drugs   = data.drug_data?.drugs;

  return (
    <div className="border rounded-lg p-4 bg-white hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span className="font-mono text-sm font-semibold text-blue-700">{rsid}</span>
          {data.genotype && (
            <span className="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">
              {data.genotype}
            </span>
          )}
          {data.gene && (
            <span className="text-xs text-muted-foreground font-medium">{data.gene}</span>
          )}
        </div>
        <RiskBadge level={data.risk_level} />
      </div>

      {data.clinical_significance && data.clinical_significance !== "Unknown" && (
        <p className="text-xs text-muted-foreground mb-2">{data.clinical_significance}</p>
      )}

      {insight && <p className="text-sm text-gray-700 leading-relaxed mb-2">{insight}</p>}

      {conds.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {conds.map((c, i) => (
            <span key={i} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full border border-blue-100">
              {c}
            </span>
          ))}
        </div>
      )}

      {drugs && drugs.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {drugs.map((d: string, i: number) => (
            <span key={i} className="text-xs bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full border border-purple-100">
              {d}
            </span>
          ))}
        </div>
      )}

      {recs.length > 0 && (
        <ul className="text-xs text-gray-600 space-y-1 mt-2">
          {recs.slice(0, 3).map((r, i) => (
            <li key={i} className="flex gap-1.5">
              <span className="text-blue-400 mt-0.5">•</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function SectionPanel({
  data,
  emptyMessage,
}: {
  data?: SectionData;
  emptyMessage: string;
}) {
  const PAGE_SIZE = 50;
  const [page, setPage] = useState(0);

  const entries = Object.entries(data || {}).filter(
    ([, v]) => v && typeof v === "object"
  );

  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-muted-foreground gap-2">
        <HelpCircle className="h-8 w-8 opacity-30" />
        <p className="text-sm">{emptyMessage}</p>
      </div>
    );
  }

  // Sort: high risk first
  const order = { high: 0, medium: 1, low: 2, neutral: 3, unknown: 4 };
  const sorted = [...entries].sort(
    ([, a], [, b]) =>
      (order[a.risk_level as keyof typeof order] ?? 4) -
      (order[b.risk_level as keyof typeof order] ?? 4)
  );

  // Paginate — show (page+1)*PAGE_SIZE items
  const visibleCount = (page + 1) * PAGE_SIZE;
  const visible      = sorted.slice(0, visibleCount);
  const hasMore      = sorted.length > visibleCount;
  const remaining    = sorted.length - visibleCount;

  return (
    <div className="space-y-3">
      {visible.map(([rsid, variant]) => (
        <VariantCard key={rsid} rsid={rsid} data={variant} />
      ))}

      {/* Load-more button */}
      {hasMore && (
        <div className="flex flex-col items-center gap-1 pt-2">
          <button
            onClick={() => setPage(p => p + 1)}
            className="px-4 py-2 text-xs text-blue-600 border border-blue-200 rounded-lg bg-blue-50 hover:bg-blue-100 transition-colors"
          >
            Show {Math.min(PAGE_SIZE, remaining).toLocaleString()} more
            &nbsp;({remaining.toLocaleString()} remaining)
          </button>
          <p className="text-[10px] text-muted-foreground">
            Showing {visibleCount.toLocaleString()} of {sorted.length.toLocaleString()} variants
          </p>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────

export default function DnaAnalysisResults() {
  const [results, setResults]           = useState<AnalysisResults | null>(null);
  const [status, setStatus]             = useState<string>("loading");
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  useEffect(() => {
    async function fetchResults() {
      try {
        const res = await fetch("/api/analyze-dna");
        if (!res.ok) {
          if (res.status === 404) {
            setError("No DNA analysis found. Please upload your DNA data first.");
            return;
          }
          if (res.status === 401) {
            setError("Please sign in again.");
            return;
          }
          const d = await res.json().catch(() => ({}));
          throw new Error(d.error || "Failed to fetch results");
        }

        const data = await res.json();
        setStatus(data.status || "completed");

        if (data.results && Object.keys(data.results).length > 0) {
          setResults(data.results);
        } else {
          setError("No results available yet.");
        }
      } catch (err: any) {
        setError(err.message || "Failed to load results.");
      } finally {
        setLoading(false);
      }
    }

    fetchResults();
  }, []);

  // ── Stats summary ─────────────────────────────────────────
  const sectionCounts = results
    ? {
        health:      Object.keys(results.health_insights          || {}).length,
        fitness:     Object.keys(results.fitness_recommendations   || {}).length,
        nutrition:   Object.keys(results.nutrition_advice         || {}).length,
        drug:        Object.keys(results.drug_response            || {}).length,
        reproductive:Object.keys(results.reproductive_health      || {}).length,
        exercise:    Object.keys(results.exercise_genomics        || {}).length,
        environment: Object.keys(results.environmental_sensitivity || {}).length,
        longevity:   Object.keys(results.longevity_aging          || {}).length,
        food:        Object.keys(results.food_sensitivities       || {}).length,
      }
    : null;

  const totalInsights = sectionCounts
    ? Object.values(sectionCounts).reduce((a, b) => a + b, 0)
    : 0;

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

      // Title
      doc.setFontSize(20);
      doc.setTextColor(30, 80, 180);
      doc.text("4DNA — Genetic Analysis Report", margin, y);
      y += 8;

      doc.setFontSize(9);
      doc.setTextColor(120);
      doc.text(
        `Generated: ${new Date().toLocaleDateString()} · ` +
        `${results.batch_info?.total_variants?.toLocaleString() || "?"} variants analysed · ` +
        `${totalInsights} insights found`,
        margin,
        y
      );
      y += 8;

      if (results.batch_info?.used_local_db) {
        doc.setTextColor(30, 150, 80);
        doc.text(`✓ Verified against local ClinVar/PharmGKB database (${results.batch_info.db_coverage_pct || 0}% coverage)`, margin, y);
        y += 7;
      }

      const SECTIONS: [string, string, SectionData | undefined][] = [
        ["Health Insights",            "health_insights",           results.health_insights],
        ["Fitness Recommendations",    "fitness_recommendations",   results.fitness_recommendations],
        ["Nutrition Advice",           "nutrition_advice",          results.nutrition_advice],
        ["Drug Response",              "drug_response",             results.drug_response],
        ["Reproductive Health",        "reproductive_health",       results.reproductive_health],
        ["Exercise Genomics",          "exercise_genomics",         results.exercise_genomics],
        ["Environmental Sensitivity",  "environmental_sensitivity", results.environmental_sensitivity],
        ["Longevity & Aging",          "longevity_aging",           results.longevity_aging],
        ["Food Sensitivities",         "food_sensitivities",        results.food_sensitivities],
      ];

      for (const [title, , sectionData] of SECTIONS) {
        const entries = Object.entries(sectionData || {});
        if (entries.length === 0) continue;

        checkPage(20);
        y += 4;
        doc.setDrawColor(200, 210, 240);
        doc.line(margin, y, pageW - margin, y);
        y += 5;

        doc.setFontSize(13);
        doc.setTextColor(30, 80, 180);
        doc.text(`${title} (${entries.length})`, margin, y);
        y += 6;

        for (const [rsid, variant] of entries) {
          checkPage(25);

          // rsID + genotype + risk
          doc.setFontSize(10);
          doc.setTextColor(40, 100, 200);
          const header = `${rsid}${variant.genotype ? "  [" + variant.genotype + "]" : ""}${variant.gene ? "  " + variant.gene : ""}`;
          doc.text(header, margin, y);

          const risk = variant.risk_level || "unknown";
          const riskColors: Record<string, [number, number, number]> = {
            high: [200, 50, 50], medium: [200, 130, 0], low: [30, 150, 80], unknown: [120, 120, 120],
          };
          const [r, g, b] = riskColors[risk] || riskColors.unknown;
          doc.setTextColor(r, g, b);
          doc.text(risk.toUpperCase(), pageW - margin - 25, y);
          y += 5;

          // Insight text
          const insightText = variant.insight || variant.advice || variant.recommendation || "";
          if (insightText) {
            doc.setFontSize(9);
            doc.setTextColor(60);
            const lines = doc.splitTextToSize(insightText, maxW);
            checkPage(lines.length * 4 + 4);
            doc.text(lines, margin, y);
            y += lines.length * 4 + 2;
          }

          // Recommendations
          const recs = Array.isArray(variant.recommendations) ? variant.recommendations : [];
          if (recs.length > 0) {
            doc.setFontSize(8);
            doc.setTextColor(80);
            for (const rec of recs.slice(0, 2)) {
              checkPage(8);
              const recLines = doc.splitTextToSize("• " + rec, maxW - 4);
              doc.text(recLines, margin + 2, y);
              y += recLines.length * 3.5 + 1;
            }
          }

          y += 2;
        }
      }

      // Footer
      const pageCount = (doc.internal as any).getNumberOfPages();
      for (let p = 1; p <= pageCount; p++) {
        doc.setPage(p);
        doc.setFontSize(7);
        doc.setTextColor(160);
        doc.text(
          `4DNA Genetic Report — For informational purposes only. Not medical advice. Page ${p}/${pageCount}`,
          margin,
          doc.internal.pageSize.getHeight() - 8
        );
      }

      doc.save(`4dna-report-${new Date().toISOString().split("T")[0]}.pdf`);

    } catch (err) {
      console.error("PDF generation failed:", err);
      // Fallback: JSON download
      const blob = new Blob([JSON.stringify(results, null, 2)], { type: "application/json" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = `4dna-report-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setDownloadingPdf(false);
    }
  };

  // ── Loading / error states ────────────────────────────────
  if (loading) {
    return (
      <Card>
        <CardContent className="flex justify-center items-center py-16">
          <AnimatedSpinner placeholder="Loading results..." message="Fetching your analysis..." />
        </CardContent>
      </Card>
    );
  }

  if (error || !results) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Dna className="h-5 w-5 text-blue-600" />
            DNA Analysis Results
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

  // ── Tab definitions ────────────────────────────────────────
  const TABS = [
    {
      id:      "health",
      label:   "Health",
      icon:    <Heart className="h-4 w-4" />,
      count:   sectionCounts?.health,
      section: "health_insights" as keyof AnalysisResults,
      empty:   "No health variants found in your DNA data.",
      gradient:"from-blue-50 to-indigo-50",
    },
    {
      id:      "fitness",
      label:   "Fitness",
      icon:    <Activity className="h-4 w-4" />,
      count:   sectionCounts?.fitness,
      section: "fitness_recommendations" as keyof AnalysisResults,
      empty:   "No fitness-related variants found.",
      gradient:"from-green-50 to-emerald-50",
    },
    {
      id:      "nutrition",
      label:   "Nutrition",
      icon:    <Salad className="h-4 w-4" />,
      count:   sectionCounts?.nutrition,
      section: "nutrition_advice" as keyof AnalysisResults,
      empty:   "No nutrition-related variants found.",
      gradient:"from-amber-50 to-orange-50",
    },
    {
      id:      "drugs",
      label:   "Drugs",
      icon:    <Shield className="h-4 w-4" />,
      count:   sectionCounts?.drug,
      section: "drug_response" as keyof AnalysisResults,
      empty:   "No pharmacogenomic variants found.",
      gradient:"from-purple-50 to-violet-50",
    },
    {
      id:      "reproductive",
      label:   "Reproductive",
      icon:    <Heart className="h-4 w-4" />,
      count:   sectionCounts?.reproductive,
      section: "reproductive_health" as keyof AnalysisResults,
      empty:   "No reproductive health variants found.",
      gradient:"from-pink-50 to-rose-50",
    },
    {
      id:      "exercise",
      label:   "Exercise",
      icon:    <Activity className="h-4 w-4" />,
      count:   sectionCounts?.exercise,
      section: "exercise_genomics" as keyof AnalysisResults,
      empty:   "No exercise genomics variants found.",
      gradient:"from-teal-50 to-cyan-50",
    },
    {
      id:      "environment",
      label:   "Environment",
      icon:    <Leaf className="h-4 w-4" />,
      count:   sectionCounts?.environment,
      section: "environmental_sensitivity" as keyof AnalysisResults,
      empty:   "No environmental sensitivity variants found.",
      gradient:"from-lime-50 to-green-50",
    },
    {
      id:      "longevity",
      label:   "Longevity",
      icon:    <Brain className="h-4 w-4" />,
      count:   sectionCounts?.longevity,
      section: "longevity_aging" as keyof AnalysisResults,
      empty:   "No longevity variants found.",
      gradient:"from-violet-50 to-purple-50",
    },
    {
      id:      "food",
      label:   "Food",
      icon:    <FlaskConical className="h-4 w-4" />,
      count:   sectionCounts?.food,
      section: "food_sensitivities" as keyof AnalysisResults,
      empty:   "No food sensitivity variants found.",
      gradient:"from-orange-50 to-red-50",
    },
  ];

  return (
    <Card className="shadow-lg border-2 border-primary/10">
      {/* Header */}
      <CardHeader className="flex flex-row items-center justify-between bg-gradient-to-r from-blue-50 to-green-50 flex-wrap gap-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-xl">
            <Dna className="h-6 w-6 text-blue-600" />
            DNA Analysis Results
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            {totalInsights} genetic insights across {TABS.filter((t) => (sectionCounts as any)?.[t.id.replace(/s$/, "")] > 0 || (sectionCounts as any)?.[t.id] > 0).length} categories
            {results.batch_info?.used_local_db && (
              <span className="ml-2 text-green-700 font-medium">
                · {results.batch_info.db_coverage_pct}% verified from local DB
              </span>
            )}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={downloadPdf}
          disabled={downloadingPdf}
          className="bg-white"
        >
          {downloadingPdf ? (
            <><Loader2 className="h-4 w-4 animate-spin mr-2" />Generating PDF...</>
          ) : (
            <><Download className="h-4 w-4 mr-2" />Download PDF</>
          )}
        </Button>
        <a
          href="/api/export-csv"
          download
          className="inline-flex items-center gap-2 px-3 py-1.5 text-sm border rounded-md bg-white hover:bg-gray-50 transition-colors"
        >
          <Download className="h-4 w-4" />
          CSV
        </a>
      </CardHeader>

      <CardContent className="p-6">
        <Tabs defaultValue="health" className="w-full">
          {/* Tab list — scrollable on mobile */}
          <div className="overflow-x-auto pb-1 mb-6">
            <TabsList className="inline-flex gap-1 h-auto min-w-max">
              {TABS.map((tab) => (
                <TabsTrigger
                  key={tab.id}
                  value={tab.id}
                  className="flex items-center gap-1.5 text-xs font-medium px-3 py-2"
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.count != null && tab.count > 0 && (
                    <span className="bg-blue-100 text-blue-700 text-xs rounded-full px-1.5 py-0.5 font-semibold">
                      {tab.count}
                    </span>
                  )}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {/* Tab panels */}
          {TABS.map((tab) => (
            <TabsContent key={tab.id} value={tab.id}>
              <SectionPanel
                data={results[tab.section] as SectionData | undefined}
                emptyMessage={tab.empty}
              />
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
