"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  Clock,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Info,
  Dna,
  Shield,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import AnimatedSpinner from "@/components/animated-spinner";
import { getAllAnalyses } from "@/lib/analyses-client";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

interface AnalysisSummary {
  id:         string;
  created_at: string;
  updated_at: string;
  status:     string;
  label:      string;        // human-readable "Analysis 1", "Analysis 2" …
  variantCount: number;
  geneCards:  GeneCardSnap[];
  alerts:     AlertSnap[];
  overallStatus: string;
}

interface GeneCardSnap {
  gene:        string;
  diplotype:   string;
  phenotype:   string;
  actionLevel: string;
  avoid:       string[];
  useWithCaution: string[];
}

interface AlertSnap {
  drug:     string;
  gene:     string;
  severity: string;
  title:    string;
}

// ─────────────────────────────────────────────────────────────
// Diff engine
// ─────────────────────────────────────────────────────────────

type ChangeType = "new" | "resolved" | "improved" | "worsened" | "unchanged";

interface GeneDiff {
  gene:         string;
  changeType:   ChangeType;
  before?:      GeneCardSnap;
  after?:       GeneCardSnap;
  detail:       string;
}

interface AlertDiff {
  drug:       string;
  gene:       string;
  changeType: "new" | "resolved" | "unchanged";
  before?:    AlertSnap;
  after?:     AlertSnap;
}

const ACTION_ORDER = [
  "contraindicated", "major", "minor", "normal", "informational",
];

function compareAnalyses(
  older: AnalysisSummary,
  newer: AnalysisSummary
): { geneDiffs: GeneDiff[]; alertDiffs: AlertDiff[]; summary: string } {
  const geneDiffs: GeneDiff[] = [];
  const alertDiffs: AlertDiff[] = [];

  // ── Gene card diffs ───────────────────────────────────────
  const olderGenes = new Map(older.geneCards.map(g => [g.gene, g]));
  const newerGenes = new Map(newer.geneCards.map(g => [g.gene, g]));
  const allGenes   = new Set([...olderGenes.keys(), ...newerGenes.keys()]);

  for (const gene of allGenes) {
    const before = olderGenes.get(gene);
    const after  = newerGenes.get(gene);

    if (!before && after) {
      geneDiffs.push({ gene, changeType: "new", after, detail: `${gene} now detected — ${after.diplotype} (${after.phenotype})` });
      continue;
    }
    if (before && !after) {
      geneDiffs.push({ gene, changeType: "resolved", before, detail: `${gene} no longer in analysis` });
      continue;
    }
    if (!before || !after) continue;

    // Compare action level
    const beforeIdx = ACTION_ORDER.indexOf(before.actionLevel);
    const afterIdx  = ACTION_ORDER.indexOf(after.actionLevel);

    if (before.diplotype !== after.diplotype || before.phenotype !== after.phenotype) {
      const changeType: ChangeType = afterIdx < beforeIdx ? "worsened"
        : afterIdx > beforeIdx ? "improved" : "unchanged";
      geneDiffs.push({
        gene, changeType, before, after,
        detail: `Diplotype: ${before.diplotype} → ${after.diplotype}  ·  Phenotype: ${before.phenotype} → ${after.phenotype}`,
      });
    } else {
      geneDiffs.push({ gene, changeType: "unchanged", before, after, detail: `${gene} unchanged (${after.diplotype})` });
    }
  }

  // ── Alert diffs ───────────────────────────────────────────
  const olderAlerts = new Map(older.alerts.map(a => [`${a.drug}:${a.gene}`, a]));
  const newerAlerts = new Map(newer.alerts.map(a => [`${a.drug}:${a.gene}`, a]));
  const allKeys     = new Set([...olderAlerts.keys(), ...newerAlerts.keys()]);

  for (const key of allKeys) {
    const before = olderAlerts.get(key);
    const after  = newerAlerts.get(key);
    if (!before && after)         alertDiffs.push({ drug: after.drug, gene: after.gene, changeType: "new", after });
    else if (before && !after)    alertDiffs.push({ drug: before.drug, gene: before.gene, changeType: "resolved", before });
    else if (before && after)     alertDiffs.push({ drug: before.drug, gene: before.gene, changeType: "unchanged", before, after });
  }

  const newCount       = geneDiffs.filter(d => d.changeType === "new").length;
  const worsenedCount  = geneDiffs.filter(d => d.changeType === "worsened").length;
  const improvedCount  = geneDiffs.filter(d => d.changeType === "improved").length;
  const newAlerts      = alertDiffs.filter(d => d.changeType === "new").length;
  const resolvedAlerts = alertDiffs.filter(d => d.changeType === "resolved").length;

  const parts: string[] = [];
  if (newCount)       parts.push(`${newCount} new gene(s) detected`);
  if (worsenedCount)  parts.push(`${worsenedCount} gene call(s) changed to higher risk`);
  if (improvedCount)  parts.push(`${improvedCount} gene call(s) changed to lower risk`);
  if (newAlerts)      parts.push(`${newAlerts} new drug alert(s)`);
  if (resolvedAlerts) parts.push(`${resolvedAlerts} alert(s) resolved`);

  const summary = parts.length > 0 ? parts.join(" · ") : "No changes detected between analyses";
  return { geneDiffs, alertDiffs, summary };
}

// ─────────────────────────────────────────────────────────────
// Extract summary from raw analysis results
// ─────────────────────────────────────────────────────────────

function extractSummary(raw: any, index: number): AnalysisSummary {
  const r = raw.results || {};

  // Gene cards from pgx_report
  const geneCards: GeneCardSnap[] = (r.pgx_report?.geneCards || []).map((c: any) => ({
    gene:           c.gene,
    diplotype:      c.diplotype,
    phenotype:      c.phenotype,
    actionLevel:    c.actionLevel || "informational",
    avoid:          c.avoid || [],
    useWithCaution: c.useWithCaution || [],
  }));

  // Alerts from cdss
  const alerts: AlertSnap[] = (r.cdss?.alerts || []).map((a: any) => ({
    drug:     a.drug,
    gene:     a.gene,
    severity: a.severity,
    title:    a.title,
  }));

  return {
    id:           raw.id,
    created_at:   raw.created_at,
    updated_at:   raw.updated_at,
    status:       raw.status,
    label:        `Analysis ${index + 1}`,
    variantCount: r.batch_info?.total_variants || 0,
    geneCards,
    alerts,
    overallStatus: r.pgx_report?.overallStatus || "unknown",
  };
}

// ─────────────────────────────────────────────────────────────
// Visual pieces
// ─────────────────────────────────────────────────────────────

const CHANGE_CONFIG: Record<ChangeType, { icon: React.ReactNode; color: string; label: string }> = {
  new:       { icon: <TrendingUp   className="h-3.5 w-3.5 text-blue-500" />,   color: "bg-blue-50 border-blue-200",   label: "New"       },
  resolved:  { icon: <CheckCircle2 className="h-3.5 w-3.5 text-gray-400" />,   color: "bg-gray-50 border-gray-200",   label: "Removed"   },
  improved:  { icon: <TrendingDown className="h-3.5 w-3.5 text-green-500" />,  color: "bg-green-50 border-green-200", label: "Improved"  },
  worsened:  { icon: <TrendingUp   className="h-3.5 w-3.5 text-red-500" />,    color: "bg-red-50 border-red-200",     label: "Changed"   },
  unchanged: { icon: <Minus        className="h-3.5 w-3.5 text-gray-400" />,   color: "bg-gray-50 border-gray-200",   label: "Unchanged" },
};

const ALERT_CHANGE_CONFIG = {
  new:       { icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />, color: "bg-amber-50 border-amber-200", label: "New alert"      },
  resolved:  { icon: <CheckCircle2  className="h-3.5 w-3.5 text-green-500" />, color: "bg-green-50 border-green-200", label: "Alert resolved" },
  unchanged: { icon: <Minus         className="h-3.5 w-3.5 text-gray-400" />,  color: "bg-gray-50 border-gray-200",   label: "Unchanged"      },
};

function AnalysisCard({ analysis }: { analysis: AnalysisSummary }) {
  const statusColor = {
    critical:   "text-red-700 bg-red-50 border-red-200",
    actionable: "text-amber-700 bg-amber-50 border-amber-200",
    normal:     "text-green-700 bg-green-50 border-green-200",
    unknown:    "text-gray-600 bg-gray-50 border-gray-200",
  }[analysis.overallStatus] || "text-gray-600 bg-gray-50 border-gray-200";

  return (
    <div className="rounded-xl border p-4 bg-white space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-gray-800">{analysis.label}</p>
        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border capitalize ${statusColor}`}>
          {analysis.overallStatus}
        </span>
      </div>
      <p className="text-[11px] text-muted-foreground">
        {new Date(analysis.created_at).toLocaleDateString(undefined, {
          year: "numeric", month: "short", day: "numeric",
        })}
      </p>
      <div className="flex gap-2 flex-wrap pt-1">
        <Badge variant="outline" className="text-[10px]">
          <Dna className="h-2.5 w-2.5 mr-1" />
          {analysis.variantCount.toLocaleString()} variants
        </Badge>
        <Badge variant="outline" className="text-[10px]">
          {analysis.geneCards.length} genes
        </Badge>
        {analysis.alerts.length > 0 && (
          <Badge variant="outline" className="text-[10px] text-amber-700 border-amber-300">
            {analysis.alerts.length} alerts
          </Badge>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────

export default function ComparisonPage() {
  const router   = useRouter();
  const [loading, setLoading]       = useState(true);
  const [analyses, setAnalyses]     = useState<AnalysisSummary[]>([]);
  const [olderIdx, setOlderIdx]     = useState(0);
  const [newerIdx, setNewerIdx]     = useState(1);
  const [error, setError]           = useState<string | null>(null);

  const fetchAnalyses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/analyze-dna", { credentials: "include" });
      if (!res.ok) { setError("No analysis found."); return; }
      const d = await res.json();

      // Build list from single latest + any extras in the response
      const raws: any[] = Array.isArray(d) ? d : [d];
      const summaries   = raws
        .filter(r => r.status === "completed")
        .map((r, i) => extractSummary(r, i));

      if (summaries.length < 2) {
        setError("You need at least two completed analyses to compare. Upload a new DNA file to create a second analysis.");
        setAnalyses(summaries);
        return;
      }

      setAnalyses(summaries);
      setOlderIdx(summaries.length - 2);
      setNewerIdx(summaries.length - 1);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAnalyses(); }, [fetchAnalyses]);

  const older = analyses[olderIdx];
  const newer = analyses[newerIdx];
  const diff  = older && newer ? compareAnalyses(older, newer) : null;

  const meaningfulGene  = diff?.geneDiffs.filter(d => d.changeType !== "unchanged") ?? [];
  const meaningfulAlert = diff?.alertDiffs.filter(d => d.changeType !== "unchanged") ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-2xl flex items-center justify-center" style={{ backgroundColor: "#0085FF" }}>
            <ArrowLeftRight className="h-4 w-4 text-white" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-semibold">Analysis Comparison</h1>
            <p className="text-xs text-muted-foreground">
              Track what changed between DNA analyses
            </p>
          </div>
        </div>
        <Button size="sm" variant="outline" className="text-xs" onClick={fetchAnalyses}>
          <RefreshCw className="h-3 w-3 mr-1" /> Refresh
        </Button>
      </div>

      {loading ? (
        <Card>
          <CardContent className="flex justify-center items-center py-16">
            <AnimatedSpinner placeholder="Loading analyses…" message="Fetching your analysis history…" />
          </CardContent>
        </Card>
      ) : error && analyses.length < 2 ? (
        <Card className="border-blue-100 bg-blue-50">
          <CardContent className="pt-5">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold text-blue-900">{error}</p>
                <p className="text-xs text-blue-700 mt-1 leading-relaxed">
                  Each time you upload a DNA file, the platform stores a new analysis.
                  Upload a second file — even from a different kit or a re-export — to
                  enable the comparison view.
                </p>
                <Button
                  size="sm"
                  className="mt-3 text-xs"
                  onClick={() => router.push("/dashboard")}
                >
                  Upload DNA file
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Analysis selector */}
          {analyses.length >= 2 && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                  Older analysis
                </p>
                <div className="space-y-2">
                  {analyses.map((a, i) => (
                    <button
                      key={a.id}
                      onClick={() => setOlderIdx(i)}
                      disabled={i === newerIdx}
                      className={`w-full text-left rounded-lg border p-2.5 text-xs transition-all ${
                        i === olderIdx
                          ? "border-blue-400 bg-blue-50 ring-1 ring-blue-400"
                          : i === newerIdx
                          ? "opacity-30 cursor-not-allowed"
                          : "hover:border-gray-300 bg-white"
                      }`}
                    >
                      <p className="font-medium">{a.label}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {new Date(a.created_at).toLocaleDateString()}
                        {" · "}{a.geneCards.length} genes
                      </p>
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-2">
                <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">
                  Newer analysis
                </p>
                <div className="space-y-2">
                  {analyses.map((a, i) => (
                    <button
                      key={a.id}
                      onClick={() => setNewerIdx(i)}
                      disabled={i === olderIdx}
                      className={`w-full text-left rounded-lg border p-2.5 text-xs transition-all ${
                        i === newerIdx
                          ? "border-blue-400 bg-blue-50 ring-1 ring-blue-400"
                          : i === olderIdx
                          ? "opacity-30 cursor-not-allowed"
                          : "hover:border-gray-300 bg-white"
                      }`}
                    >
                      <p className="font-medium">{a.label}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {new Date(a.created_at).toLocaleDateString()}
                        {" · "}{a.geneCards.length} genes
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {diff && older && newer && (
            <>
              {/* Side-by-side overview */}
              <div className="grid grid-cols-2 gap-3">
                <AnalysisCard analysis={older} />
                <AnalysisCard analysis={newer} />
              </div>

              {/* Summary banner */}
              <Card className={
                meaningfulGene.length + meaningfulAlert.length > 0
                  ? "border-amber-200 bg-amber-50"
                  : "border-green-200 bg-green-50"
              }>
                <CardContent className="pt-4">
                  <div className="flex items-center gap-2">
                    {meaningfulGene.length + meaningfulAlert.length > 0
                      ? <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                      : <CheckCircle2  className="h-4 w-4 text-green-600 shrink-0" />}
                    <p className="text-sm font-medium text-gray-900">{diff.summary}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Gene diffs */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Dna className="h-4 w-4 text-purple-600" />
                    Gene Call Changes
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {meaningfulGene.length > 0
                      ? `${meaningfulGene.length} gene(s) changed · ${diff.geneDiffs.filter(d => d.changeType === "unchanged").length} unchanged`
                      : "All gene calls are identical between these two analyses"}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {diff.geneDiffs
                    .sort((a, b) => {
                      const order: Record<ChangeType, number> = { worsened: 0, new: 1, improved: 2, resolved: 3, unchanged: 4 };
                      return order[a.changeType] - order[b.changeType];
                    })
                    .map((d, i) => {
                      const cfg = CHANGE_CONFIG[d.changeType];
                      return (
                        <div key={i} className={`flex items-start gap-2.5 rounded-lg border p-3 ${cfg.color}`}>
                          <div className="mt-0.5 shrink-0">{cfg.icon}</div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-0.5">
                              <span className="text-xs font-mono font-semibold text-purple-700">{d.gene}</span>
                              <Badge variant="outline" className="text-[10px]">{cfg.label}</Badge>
                              {d.after?.actionLevel && d.after.actionLevel !== "normal" && d.after.actionLevel !== "informational" && (
                                <Badge variant="outline" className="text-[10px] text-amber-700 border-amber-300 capitalize">
                                  {d.after.actionLevel}
                                </Badge>
                              )}
                            </div>
                            <p className="text-[11px] text-gray-700 leading-relaxed">{d.detail}</p>
                            {/* Drug list changes */}
                            {d.changeType !== "unchanged" && d.after?.avoid && d.after.avoid.length > 0 && (
                              <div className="mt-1.5 flex items-center gap-1 flex-wrap">
                                <span className="text-[10px] font-semibold text-red-700">Avoid:</span>
                                {d.after.avoid.map(drug => (
                                  <span key={drug} className="text-[10px] bg-red-100 text-red-800 px-1.5 py-0.5 rounded capitalize">{drug}</span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </CardContent>
              </Card>

              {/* Alert diffs */}
              {diff.alertDiffs.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Shield className="h-4 w-4 text-red-500" />
                      Drug Safety Alert Changes
                    </CardTitle>
                    <CardDescription className="text-xs">
                      {meaningfulAlert.length > 0
                        ? `${meaningfulAlert.length} alert(s) changed`
                        : "No alert changes between these analyses"}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {diff.alertDiffs
                      .sort((a, b) => {
                        const order = { new: 0, resolved: 1, unchanged: 2 };
                        return order[a.changeType] - order[b.changeType];
                      })
                      .map((d, i) => {
                        const cfg = ALERT_CHANGE_CONFIG[d.changeType];
                        const alert = d.after ?? d.before;
                        return (
                          <div key={i} className={`flex items-start gap-2.5 rounded-lg border p-3 ${cfg.color}`}>
                            <div className="mt-0.5 shrink-0">{cfg.icon}</div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap mb-0.5">
                                <span className="text-xs font-semibold text-gray-800 capitalize">{alert?.drug}</span>
                                <span className="text-[11px] font-mono text-purple-700">{alert?.gene}</span>
                                <Badge variant="outline" className="text-[10px]">{cfg.label}</Badge>
                                {alert?.severity && (
                                  <Badge variant="outline" className={`text-[10px] capitalize ${
                                    alert.severity === "critical" ? "text-red-700 border-red-300" :
                                    alert.severity === "danger"   ? "text-orange-700 border-orange-300" :
                                    "text-amber-700 border-amber-300"
                                  }`}>{alert.severity}</Badge>
                                )}
                              </div>
                              {alert?.title && (
                                <p className="text-[11px] text-gray-700 leading-relaxed">{alert.title}</p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </CardContent>
                </Card>
              )}

              {/* No changes */}
              {meaningfulGene.length === 0 && meaningfulAlert.length === 0 && (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-10 gap-2 text-muted-foreground">
                    <CheckCircle2 className="h-10 w-10 text-green-400" />
                    <p className="text-sm font-medium">No changes detected</p>
                    <p className="text-xs text-center max-w-sm leading-relaxed">
                      All gene calls, diplotypes, and drug safety alerts are identical
                      between the two selected analyses. This is expected if both files
                      came from the same DNA kit.
                    </p>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
