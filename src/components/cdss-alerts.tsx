"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "./ui/dialog";
import {
  AlertTriangle,
  ShieldAlert,
  Shield,
  Activity,
  Pill,
  CheckCircle2,
  Info,
  Zap,
  BookOpen,
  Stethoscope,
  X,
  ChevronRight,
  FileWarning,
  Beaker,
} from "lucide-react";
import AnimatedSpinner from "./animated-spinner";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

interface DrugSafetyAlert {
  id: string;
  drug: string;
  gene: string;
  variant: string;
  alertType: string;
  severity: "info" | "caution" | "warning" | "danger" | "critical";
  title: string;
  description: string;
  recommendation: string;
  evidenceLevel: string;
  source: string;
  fdaLabel: string;
}

interface CpicRecommendation {
  gene: string;
  drug: string;
  diplotype: string;
  phenotype: string;
  activityScore: number;
  recommendation: string;
  doseAdjustment: string;
  classification: string;
  evidenceLevel: string;
  alertLevel: string;
}

interface DoseModification {
  drug: string;
  change: string;
  factor: string;
  rationale: string;
}

interface CdssData {
  alerts: DrugSafetyAlert[];
  interactions: any[];
  contraindicatedDrugs: string[];
  doseModifications: DoseModification[];
  summary: string;
  highestSeverity: string;
}

interface CpicData {
  recommendations: CpicRecommendation[];
  actionable: CpicRecommendation[];
  genotypeCalls: Array<{ gene: string; diplotype: string; phenotype: string }>;
}

// ─────────────────────────────────────────────────────────────
// Severity config
// ─────────────────────────────────────────────────────────────

const SEVERITY_CONFIG = {
  critical: {
    color: "bg-red-100 text-red-800 border-red-300",
    iconColor: "text-red-600",
    bannerBg: "bg-red-50 border-red-200",
    icon: <ShieldAlert className="h-4 w-4 text-red-600" />,
    label: "Critical — FDA Boxed Warning",
  },
  danger: {
    color: "bg-orange-100 text-orange-800 border-orange-300",
    iconColor: "text-orange-600",
    bannerBg: "bg-orange-50 border-orange-200",
    icon: <AlertTriangle className="h-4 w-4 text-orange-600" />,
    label: "Danger — Avoid / Adjust",
  },
  warning: {
    color: "bg-amber-100 text-amber-800 border-amber-300",
    iconColor: "text-amber-600",
    bannerBg: "bg-amber-50 border-amber-200",
    icon: <AlertTriangle className="h-4 w-4 text-amber-600" />,
    label: "Warning — Dose Change Needed",
  },
  caution: {
    color: "bg-blue-100 text-blue-800 border-blue-300",
    iconColor: "text-blue-600",
    bannerBg: "bg-blue-50 border-blue-200",
    icon: <Info className="h-4 w-4 text-blue-600" />,
    label: "Caution — Monitor",
  },
  info: {
    color: "bg-gray-100 text-gray-700 border-gray-300",
    iconColor: "text-gray-500",
    bannerBg: "bg-gray-50 border-gray-200",
    icon: <CheckCircle2 className="h-4 w-4 text-gray-500" />,
    label: "Informational",
  },
};

function SeverityBadge({ severity }: { severity: string }) {
  const cfg = SEVERITY_CONFIG[severity as keyof typeof SEVERITY_CONFIG] || SEVERITY_CONFIG.info;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${cfg.color}`}>
      {cfg.icon}{cfg.label}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────
// Alert detail modal
// ─────────────────────────────────────────────────────────────

function AlertDetailModal({
  alert,
  doseModifications,
  cpicRecs,
  onClose,
}: {
  alert: DrugSafetyAlert | null;
  doseModifications: DoseModification[];
  cpicRecs: CpicRecommendation[];
  onClose: () => void;
}) {
  if (!alert) return null;
  const cfg = SEVERITY_CONFIG[alert.severity as keyof typeof SEVERITY_CONFIG] || SEVERITY_CONFIG.info;

  // Related dose modifications for this drug
  const relatedDose = doseModifications.filter(
    d => d.drug.toLowerCase() === alert.drug.toLowerCase()
  );

  // Related CPIC recommendations for this gene
  const relatedCpic = cpicRecs.filter(
    r => r.gene.toLowerCase() === alert.gene.toLowerCase()
  );

  const alertTypeLabel: Record<string, string> = {
    contraindication: "Contraindication",
    major_adjustment: "Major Dose Adjustment",
    minor_adjustment: "Minor Dose Adjustment",
    monitoring: "Monitoring Required",
    interaction: "Drug Interaction",
    allergy: "Allergy / Hypersensitivity",
  };

  const fdaLabelLabel: Record<string, string> = {
    boxed_warning: "⬛ FDA Boxed Warning",
    contraindication: "FDA Contraindication",
    warning: "FDA Warning",
    precaution: "FDA Precaution",
    adverse_reaction: "Adverse Reaction",
    none: "",
  };

  return (
    <Dialog open={!!alert} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className={`flex items-start gap-3 p-3 rounded-lg border mb-1 ${cfg.bannerBg}`}>
            <div className="mt-0.5">{cfg.icon}</div>
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-sm font-semibold text-gray-900 leading-snug">
                {alert.title}
              </DialogTitle>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="text-[11px] font-mono font-semibold text-purple-700">{alert.gene}</span>
                <span className="text-[11px] text-muted-foreground">·</span>
                <span className="text-[11px] text-muted-foreground font-mono">{alert.variant}</span>
                <span className="text-[11px] text-muted-foreground">·</span>
                <span className="text-[11px] text-muted-foreground">Drug: <span className="font-medium text-gray-700 capitalize">{alert.drug}</span></span>
              </div>
            </div>
          </div>
          <DialogDescription className="sr-only">
            Full clinical detail for {alert.title}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Severity + alert type row */}
          <div className="flex items-center gap-2 flex-wrap">
            <SeverityBadge severity={alert.severity} />
            <Badge variant="outline" className="text-[10px]">
              {alertTypeLabel[alert.alertType] || alert.alertType}
            </Badge>
            {alert.fdaLabel !== "none" && fdaLabelLabel[alert.fdaLabel] && (
              <Badge variant="outline" className="text-[10px] text-red-600 border-red-200">
                {fdaLabelLabel[alert.fdaLabel]}
              </Badge>
            )}
          </div>

          {/* Clinical description */}
          <section>
            <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-1.5">
              <Stethoscope className="h-3.5 w-3.5" /> Clinical Basis
            </h3>
            <p className="text-xs text-gray-700 leading-relaxed bg-gray-50 rounded-lg p-3 border">
              {alert.description}
            </p>
          </section>

          {/* Recommendation */}
          <section>
            <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-1.5">
              <Zap className="h-3.5 w-3.5 text-purple-500" /> Recommendation
            </h3>
            <div className="rounded-lg p-3 bg-purple-50 border border-purple-200">
              <p className="text-xs text-purple-900 font-medium leading-relaxed">
                {alert.recommendation}
              </p>
            </div>
          </section>

          {/* Dose modifications */}
          {relatedDose.length > 0 && (
            <section>
              <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-1.5">
                <Beaker className="h-3.5 w-3.5 text-amber-500" /> Dose Guidance
              </h3>
              <div className="space-y-2">
                {relatedDose.map((d, i) => (
                  <div key={i} className="rounded-lg p-3 bg-amber-50 border border-amber-200">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs font-semibold capitalize text-amber-800">{d.change}</span>
                      {d.factor && d.factor !== "as directed" && (
                        <Badge className="text-[10px] bg-amber-200 text-amber-900 hover:bg-amber-200">{d.factor}</Badge>
                      )}
                    </div>
                    <p className="text-xs text-amber-800 leading-relaxed">{d.rationale}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Related CPIC recs */}
          {relatedCpic.length > 0 && (
            <section>
              <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-1.5">
                <BookOpen className="h-3.5 w-3.5 text-indigo-500" /> CPIC Dose Recommendations for {alert.gene}
              </h3>
              <div className="space-y-2">
                {relatedCpic.map((r, i) => (
                  <div key={i} className="rounded-lg p-3 bg-indigo-50 border border-indigo-200">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="text-xs font-mono font-semibold text-indigo-700">{r.gene}</span>
                      <span className="text-[11px] text-muted-foreground">{r.diplotype}</span>
                      <span className="text-[11px] bg-white px-1.5 py-0.5 rounded border">{r.phenotype}</span>
                      <Badge variant="outline" className="text-[10px]">{r.drug}</Badge>
                    </div>
                    <p className="text-xs text-indigo-900 leading-relaxed">{r.recommendation}</p>
                    {r.doseAdjustment && r.doseAdjustment !== "none" && (
                      <p className="text-[11px] text-indigo-700 font-medium mt-1">
                        Action: {r.doseAdjustment}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Evidence & source */}
          <section className="pt-2 border-t">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg p-2.5 bg-gray-50 border">
                <p className="text-[10px] text-muted-foreground mb-0.5">Evidence Level</p>
                <p className="text-xs font-semibold text-gray-800">{alert.evidenceLevel} — CPIC scale</p>
              </div>
              <div className="rounded-lg p-2.5 bg-gray-50 border">
                <p className="text-[10px] text-muted-foreground mb-0.5">Source</p>
                <p className="text-xs font-semibold text-gray-800">{alert.source}</p>
              </div>
            </div>
          </section>

          {/* Disclaimer */}
          <p className="text-[10px] text-muted-foreground leading-relaxed border-t pt-3">
            This alert is generated from coded clinical rules (FDA labels and CPIC guidelines), not AI inference.
            It is decision-support only — always consult a physician or pharmacist before adjusting medications.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────────────────────
// CPIC detail modal
// ─────────────────────────────────────────────────────────────

function CpicDetailModal({
  rec,
  onClose,
}: {
  rec: CpicRecommendation | null;
  onClose: () => void;
}) {
  if (!rec) return null;

  const classConfig: Record<string, { bg: string; label: string }> = {
    contraindicated: { bg: "bg-red-50 border-red-200", label: "Contraindicated" },
    actionable:      { bg: "bg-amber-50 border-amber-200", label: "Actionable" },
    caution:         { bg: "bg-yellow-50 border-yellow-200", label: "Caution" },
    normal:          { bg: "bg-green-50 border-green-200", label: "Normal" },
  };
  const cls = classConfig[rec.classification] || classConfig.normal;

  return (
    <Dialog open={!!rec} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-sm flex items-center gap-2">
            <span className="font-mono text-purple-700">{rec.gene}</span>
            <span className="text-muted-foreground">·</span>
            <span className="text-gray-700">{rec.drug}</span>
          </DialogTitle>
          <DialogDescription className="sr-only">CPIC dosing detail for {rec.gene} and {rec.drug}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Genotype summary */}
          <div className={`rounded-lg p-3 border ${cls.bg}`}>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-xs font-mono font-semibold text-gray-800">{rec.diplotype}</span>
              <ChevronRight className="h-3 w-3 text-muted-foreground" />
              <span className="text-xs font-medium text-gray-700">{rec.phenotype}</span>
              <Badge variant="outline" className="text-[10px]">{cls.label}</Badge>
            </div>
            {rec.activityScore !== undefined && rec.activityScore !== null && (
              <p className="text-[11px] text-muted-foreground">
                Activity score: <span className="font-semibold text-gray-800">{rec.activityScore}</span>
              </p>
            )}
          </div>

          {/* Recommendation */}
          <section>
            <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-1.5">
              <BookOpen className="h-3.5 w-3.5 text-indigo-500" /> CPIC Recommendation
            </h3>
            <p className="text-xs text-gray-700 leading-relaxed bg-indigo-50 rounded-lg p-3 border border-indigo-100">
              {rec.recommendation}
            </p>
          </section>

          {/* Dose action */}
          {rec.doseAdjustment && rec.doseAdjustment !== "none" && (
            <section>
              <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-1.5">
                <Zap className="h-3.5 w-3.5 text-amber-500" /> Required Action
              </h3>
              <div className="rounded-lg p-3 bg-amber-50 border border-amber-200">
                <p className="text-xs font-semibold text-amber-900 capitalize">{rec.doseAdjustment}</p>
              </div>
            </section>
          )}

          {/* Evidence */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t">
            <div className="rounded-lg p-2.5 bg-gray-50 border">
              <p className="text-[10px] text-muted-foreground mb-0.5">Evidence Level</p>
              <p className="text-xs font-semibold">{rec.evidenceLevel}</p>
            </div>
            <div className="rounded-lg p-2.5 bg-gray-50 border">
              <p className="text-[10px] text-muted-foreground mb-0.5">Alert Level</p>
              <p className="text-xs font-semibold capitalize">{rec.alertLevel}</p>
            </div>
          </div>

          <p className="text-[10px] text-muted-foreground leading-relaxed border-t pt-3">
            Recommendation sourced from CPIC guidelines (cpicpgx.org). For clinical use, confirm with your prescriber.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────────────────────
// Alert card — now clickable
// ─────────────────────────────────────────────────────────────

function AlertCard({
  alert,
  onClick,
}: {
  alert: DrugSafetyAlert;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left border rounded-lg p-4 bg-white hover:shadow-md hover:border-purple-200 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400"
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <Pill className="h-4 w-4 text-purple-500 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-gray-900">{alert.title}</p>
            <p className="text-xs text-muted-foreground">
              {alert.gene} · {alert.variant} · Evidence {alert.evidenceLevel}
            </p>
          </div>
        </div>
        <SeverityBadge severity={alert.severity} />
      </div>

      <p className="text-xs text-gray-600 leading-relaxed mb-2 line-clamp-2">{alert.description}</p>

      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className="text-[10px]">Source: {alert.source}</Badge>
          {alert.fdaLabel !== "none" && (
            <Badge variant="outline" className="text-[10px] text-red-600 border-red-200">
              FDA: {alert.fdaLabel.replace(/_/g, " ")}
            </Badge>
          )}
        </div>
        <span className="text-[10px] text-purple-600 font-medium shrink-0 flex items-center gap-0.5">
          Full detail <ChevronRight className="h-3 w-3" />
        </span>
      </div>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────
// CPIC card — now clickable
// ─────────────────────────────────────────────────────────────

function CpicCard({
  rec,
  onClick,
}: {
  rec: CpicRecommendation;
  onClick: () => void;
}) {
  const isActionable = rec.classification !== "normal";
  return (
    <button
      onClick={onClick}
      className={`w-full text-left border rounded-lg p-3 hover:shadow-md transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-400 ${
        isActionable ? "border-amber-200 bg-amber-50 hover:border-amber-300" : "border-gray-200 bg-white hover:border-gray-300"
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-mono font-semibold text-purple-700">{rec.gene}</span>
          <span className="text-xs text-muted-foreground">{rec.diplotype}</span>
          <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">{rec.phenotype}</span>
        </div>
        <Badge variant="outline" className={`text-[10px] shrink-0 ${isActionable ? "text-amber-700 border-amber-300" : ""}`}>
          {rec.drug}
        </Badge>
      </div>
      <p className="text-xs text-gray-700 leading-relaxed line-clamp-2">{rec.recommendation}</p>
      <div className="flex items-center justify-between mt-1">
        {isActionable && (
          <div className="flex items-center gap-1">
            <span className="text-[10px] font-medium text-amber-700">Action:</span>
            <span className="text-[10px] text-amber-600">{rec.doseAdjustment}</span>
          </div>
        )}
        <span className="text-[10px] text-purple-600 font-medium ml-auto flex items-center gap-0.5">
          Full detail <ChevronRight className="h-3 w-3" />
        </span>
      </div>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────

export default function CdssAlerts() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [selectedAlert, setSelectedAlert] = useState<DrugSafetyAlert | null>(null);
  const [selectedCpic, setSelectedCpic] = useState<CpicRecommendation | null>(null);

  useEffect(() => {
    async function fetchCdss() {
      try {
        const res = await fetch("/api/analyze-dna", { credentials: "include" });
        if (!res.ok) { setError("No analysis found"); return; }
        const d = await res.json();
        if (d.status === "completed" && d.results) {
          setData({
            cdss: d.results.cdss || null,
            cpic: d.results.cpic || null,
          });
        } else {
          setError("Analysis not complete");
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchCdss();
  }, []);

  if (loading) {
    return (
      <Card>
        <CardContent className="flex justify-center items-center py-16">
          <AnimatedSpinner placeholder="Loading clinical alerts..." message="Checking pharmacogenomic data..." />
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Shield className="h-4 w-4 text-purple-600" />
            Drug Safety Alerts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
            <Info className="h-8 w-8 opacity-30" />
            <p className="text-sm">{error || "No pharmacogenomic alerts available."}</p>
            <p className="text-xs">Upload DNA data to receive drug safety recommendations.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const cdss: CdssData = data.cdss;
  const cpic: CpicData = data.cpic;
  const hasAlerts = cdss?.alerts?.length > 0;
  const hasCpic = cpic?.recommendations?.length > 0;
  const hasContraindications = cdss?.contraindicatedDrugs?.length > 0;

  return (
    <>
      {/* ── Modals ─────────────────────────────────────────── */}
      <AlertDetailModal
        alert={selectedAlert}
        doseModifications={cdss?.doseModifications || []}
        cpicRecs={cpic?.recommendations || []}
        onClose={() => setSelectedAlert(null)}
      />
      <CpicDetailModal
        rec={selectedCpic}
        onClose={() => setSelectedCpic(null)}
      />

      <div className="space-y-4">
        {/* Summary banner */}
        {cdss && (
          <Card className={hasContraindications ? "border-red-200 bg-red-50" : "border-purple-100 bg-purple-50"}>
            <CardContent className="pt-4">
              <div className="flex items-center gap-2">
                {hasContraindications ? (
                  <ShieldAlert className="h-5 w-5 text-red-600" />
                ) : (
                  <Shield className="h-5 w-5 text-purple-600" />
                )}
                <p className="text-sm font-medium text-gray-900">{cdss.summary}</p>
              </div>
              {hasContraindications && (
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-medium text-red-700">Contraindicated drugs:</span>
                  {cdss.contraindicatedDrugs.map((drug: string) => (
                    <Badge key={drug} className="text-xs bg-red-600 hover:bg-red-700">{drug}</Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Genotype profile — clickable gene chips */}
        {cpic?.genotypeCalls?.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Activity className="h-4 w-4 text-purple-600" />
                Pharmacogenomic Profile
              </CardTitle>
              <CardDescription className="text-xs">
                Click any gene card below (CPIC Dose Recommendations) for full detail
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                {cpic.genotypeCalls.map((gc, i) => (
                  <div key={i} className="p-2 border rounded bg-gray-50">
                    <p className="text-xs font-mono font-semibold text-purple-700">{gc.gene}</p>
                    <p className="text-xs text-muted-foreground">{gc.diplotype}</p>
                    <Badge variant="outline" className="text-[10px] mt-1">{gc.phenotype}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Safety alerts */}
        {hasAlerts && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-red-500" />
                Drug Safety Alerts ({cdss.alerts.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Deterministic rules from FDA labels and CPIC guidelines — click any alert for full clinical detail
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {cdss.alerts.map((alert, i) => (
                <AlertCard
                  key={i}
                  alert={alert}
                  onClick={() => setSelectedAlert(alert)}
                />
              ))}
            </CardContent>
          </Card>
        )}

        {/* CPIC recommendations */}
        {hasCpic && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Pill className="h-4 w-4 text-purple-500" />
                CPIC Dose Recommendations ({cpic.recommendations.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Genotype-specific drug dosing guidance — click any card for full detail
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {cpic.recommendations.map((rec, i) => (
                <CpicCard
                  key={i}
                  rec={rec}
                  onClick={() => setSelectedCpic(rec)}
                />
              ))}
            </CardContent>
          </Card>
        )}

        {/* No alerts */}
        {!hasAlerts && !hasCpic && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
              <div className="h-14 w-14 rounded-2xl flex items-center justify-center" style={{ backgroundColor: "#0083FF" }}>
                <CheckCircle2 className="h-7 w-7 text-white" />
              </div>
              <p className="text-sm font-medium">No pharmacogenomic alerts found</p>
              <p className="text-xs">No known drug-gene interactions detected in your genetic profile.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
