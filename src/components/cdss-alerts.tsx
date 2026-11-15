"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  AlertTriangle,
  ShieldAlert,
  Shield,
  Activity,
  Pill,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Info,
  Zap,
} from "lucide-react";
import AnimatedSpinner from "./animated-spinner";

// ─────────────────────────────────────────────────────────────
// Types (match the CDSS engine output)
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
  critical: { color: "bg-red-100 text-red-800 border-red-300",    icon: <ShieldAlert className="h-4 w-4 text-red-600" />,    label: "Critical — FDA Boxed Warning" },
  danger:   { color: "bg-orange-100 text-orange-800 border-orange-300", icon: <AlertTriangle className="h-4 w-4 text-orange-600" />, label: "Danger — Avoid/Adjust" },
  warning:  { color: "bg-amber-100 text-amber-800 border-amber-300", icon: <AlertTriangle className="h-4 w-4 text-amber-600" />,  label: "Warning — Dose Change Needed" },
  caution:  { color: "bg-blue-100 text-blue-800 border-blue-300",   icon: <Info className="h-4 w-4 text-blue-600" />,         label: "Caution — Monitor" },
  info:     { color: "bg-gray-100 text-gray-700 border-gray-300",   icon: <CheckCircle2 className="h-4 w-4 text-gray-500" />,  label: "Informational" },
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
// Alert card
// ─────────────────────────────────────────────────────────────

function AlertCard({ alert }: { alert: DrugSafetyAlert }) {
  return (
    <div className="border rounded-lg p-4 bg-white hover:shadow-sm transition-shadow">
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

      <p className="text-xs text-gray-600 leading-relaxed mb-2">{alert.description}</p>

      <div className="flex items-start gap-2 p-2 rounded bg-purple-50 border border-purple-100 mb-2">
        <Zap className="h-3 w-3 text-purple-500 mt-0.5 shrink-0" />
        <p className="text-xs text-purple-900 font-medium">{alert.recommendation}</p>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <Badge variant="outline" className="text-[10px]">Source: {alert.source}</Badge>
        {alert.fdaLabel !== 'none' && (
          <Badge variant="outline" className="text-[10px] text-red-600 border-red-200">
            FDA: {alert.fdaLabel.replace(/_/g, ' ')}
          </Badge>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// CPIC recommendation card
// ─────────────────────────────────────────────────────────────

function CpicCard({ rec }: { rec: CpicRecommendation }) {
  const isActionable = rec.classification !== 'normal';
  return (
    <div className={`border rounded-lg p-3 ${isActionable ? 'border-amber-200 bg-amber-50' : 'border-gray-200 bg-white'}`}>
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-mono font-semibold text-purple-700">{rec.gene}</span>
          <span className="text-xs text-muted-foreground">{rec.diplotype}</span>
          <span className="text-xs bg-gray-100 px-1.5 py-0.5 rounded">{rec.phenotype}</span>
        </div>
        <Badge variant="outline" className={`text-[10px] ${isActionable ? 'text-amber-700 border-amber-300' : ''}`}>
          {rec.drug}
        </Badge>
      </div>
      <p className="text-xs text-gray-700 leading-relaxed">{rec.recommendation}</p>
      {isActionable && (
        <div className="mt-1 flex items-center gap-1">
          <span className="text-[10px] font-medium text-amber-700">Action needed:</span>
          <span className="text-[10px] text-amber-600">{rec.doseAdjustment}</span>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────

export default function CdssAlerts() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
            therapy: d.results.therapy || null,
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
  const hasAlerts = cdss && cdss.alerts && cdss.alerts.length > 0;
  const hasCpic = cpic && cpic.recommendations && cpic.recommendations.length > 0;
  const hasContraindications = cdss && cdss.contraindicatedDrugs && cdss.contraindicatedDrugs.length > 0;

  return (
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

      {/* Genotype summary */}
      {cpic && cpic.genotypeCalls && cpic.genotypeCalls.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <Activity className="h-4 w-4 text-purple-600" />
              Pharmacogenomic Profile
            </CardTitle>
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
              Deterministic rules from FDA labels and CPIC guidelines — not AI-generated
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {cdss.alerts.map((alert, i) => (
              <AlertCard key={i} alert={alert} />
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
              Genotype-specific drug dosing guidance
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {cpic.recommendations.map((rec, i) => (
              <CpicCard key={i} rec={rec} />
            ))}
          </CardContent>
        </Card>
      )}

      {/* No alerts message */}
      {!hasAlerts && !hasCpic && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
            <div className="h-14 w-14 rounded-2xl flex items-center justify-center" style={{ backgroundColor: '#0083FF' }}>
              <CheckCircle2 className="h-7 w-7 text-white" />
            </div>
            <p className="text-sm font-medium">No pharmacogenomic alerts found</p>
            <p className="text-xs">No known drug-gene interactions detected in your genetic profile.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
