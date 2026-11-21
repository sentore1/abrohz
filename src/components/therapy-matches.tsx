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
  Dna,
  Target,
  FlaskConical,
  CheckCircle2,
  AlertCircle,
  Info,
  Loader2,
  Pill,
  Activity,
  ExternalLink,
  ChevronRight,
  Stethoscope,
  BookOpen,
  Shield,
  Beaker,
  Users,
  Zap,
} from "lucide-react";
import AnimatedSpinner from "./animated-spinner";

// ─────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────

interface TherapyMatch {
  gene: string;
  variant: string;
  alteration: string;
  therapy: string;
  therapyClass: string;
  level: string;
  indication: string;
  evidence: string;
  fdaApproved: boolean;
  oncokbLevel?: string;
  notes: string;
}

interface TherapyData {
  matches: TherapyMatch[];
  immunotherapyEligible: boolean;
  immunotherapyRationale: string;
  parpInhibitorCandidate: boolean;
  parpRationale: string;
  summary: string;
}

interface ClinicalTrial {
  nctId: string;
  title: string;
  phase: string;
  status: string;
  url: string;
  locations: string[];
}

// ─────────────────────────────────────────────────────────────
// Therapy detail modal
// ─────────────────────────────────────────────────────────────

function TherapyDetailModal({
  match,
  trials,
  loadingTrials,
  onClose,
}: {
  match: TherapyMatch | null;
  trials: ClinicalTrial[];
  loadingTrials: boolean;
  onClose: () => void;
}) {
  if (!match) return null;

  const levelColors: Record<string, string> = {
    "1": "bg-green-100 text-green-800 border-green-300",
    "2": "bg-blue-100 text-blue-800 border-blue-300",
    "3": "bg-amber-100 text-amber-800 border-amber-300",
    "4": "bg-gray-100 text-gray-700 border-gray-300",
    R1:  "bg-red-100 text-red-800 border-red-300",
    R2:  "bg-orange-100 text-orange-800 border-orange-300",
  };
  const levelClass = levelColors[match.level] ?? levelColors["4"];

  return (
    <Dialog open={!!match} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          {/* Top banner */}
          <div className="flex items-start gap-3 p-3 rounded-lg border bg-indigo-50 border-indigo-200 mb-1">
            <Target className="h-4 w-4 text-indigo-600 mt-0.5 shrink-0" />
            <div className="flex-1 min-w-0">
              <DialogTitle className="text-sm font-semibold text-gray-900 leading-snug">
                {match.therapy}
              </DialogTitle>
              <p className="text-[11px] text-muted-foreground mt-0.5">{match.therapyClass}</p>
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <span className="text-[11px] font-mono font-semibold text-indigo-700">
                  {match.gene}
                </span>
                <span className="text-[11px] text-muted-foreground">·</span>
                <span className="text-[11px] text-gray-600">{match.alteration}</span>
                <span className="text-[11px] text-muted-foreground">·</span>
                <span className="text-[11px] font-mono text-gray-500">{match.variant}</span>
              </div>
            </div>
          </div>
          <DialogDescription className="sr-only">
            Full clinical detail for {match.therapy} matched to {match.gene}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Approval / level badges */}
          <div className="flex items-center gap-2 flex-wrap">
            {match.fdaApproved && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border bg-green-100 text-green-800 border-green-300">
                <CheckCircle2 className="h-3 w-3" /> FDA Approved
              </span>
            )}
            {!match.fdaApproved && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border bg-amber-100 text-amber-800 border-amber-300">
                <Beaker className="h-3 w-3" /> Investigational
              </span>
            )}
            {match.level && (
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${levelClass}`}>
                Evidence Level {match.level}
              </span>
            )}
            {match.oncokbLevel && (
              <Badge variant="outline" className="text-[10px]">
                OncoKB {match.oncokbLevel}
              </Badge>
            )}
          </div>

          {/* Evidence */}
          <section>
            <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-1.5">
              <Stethoscope className="h-3.5 w-3.5" /> Clinical Evidence
            </h3>
            <p className="text-xs text-gray-700 leading-relaxed bg-gray-50 border rounded-lg p-3">
              {match.evidence}
            </p>
          </section>

          {/* Indication */}
          {match.indication && (
            <section>
              <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-1.5">
                <Activity className="h-3.5 w-3.5 text-indigo-500" /> Indication
              </h3>
              <div className="rounded-lg p-3 bg-indigo-50 border border-indigo-200">
                <p className="text-xs text-indigo-900 leading-relaxed">{match.indication}</p>
              </div>
            </section>
          )}

          {/* Genetic context */}
          <section>
            <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-1.5">
              <Dna className="h-3.5 w-3.5 text-purple-500" /> Genetic Context
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg p-2.5 bg-gray-50 border">
                <p className="text-[10px] text-muted-foreground mb-0.5">Gene</p>
                <p className="text-xs font-mono font-semibold text-purple-700">{match.gene}</p>
              </div>
              <div className="rounded-lg p-2.5 bg-gray-50 border">
                <p className="text-[10px] text-muted-foreground mb-0.5">Alteration</p>
                <p className="text-xs font-semibold text-gray-800">{match.alteration}</p>
              </div>
              <div className="rounded-lg p-2.5 bg-gray-50 border col-span-2">
                <p className="text-[10px] text-muted-foreground mb-0.5">Variant (rsID)</p>
                <p className="text-xs font-mono text-gray-700">{match.variant}</p>
              </div>
            </div>
          </section>

          {/* Notes */}
          {match.notes && (
            <section>
              <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-1.5">
                <BookOpen className="h-3.5 w-3.5 text-gray-500" /> Additional Notes
              </h3>
              <p className="text-xs text-gray-600 italic leading-relaxed">{match.notes}</p>
            </section>
          )}

          {/* Clinical trials */}
          <section>
            <h3 className="text-xs font-semibold text-gray-700 flex items-center gap-1.5 mb-1.5">
              <FlaskConical className="h-3.5 w-3.5 text-green-500" /> Open Clinical Trials
            </h3>
            {loadingTrials ? (
              <div className="flex items-center gap-2 py-3 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Searching ClinicalTrials.gov…
              </div>
            ) : trials.length > 0 ? (
              <div className="space-y-2">
                {trials.map((trial, i) => (
                  <a
                    key={i}
                    href={trial.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start gap-2 p-2.5 rounded-lg border border-green-100 bg-green-50 hover:bg-green-100 transition-colors"
                  >
                    <ExternalLink className="h-3 w-3 text-green-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="text-[11px] font-semibold text-green-800">
                        {trial.nctId} — {trial.phase}
                      </p>
                      <p className="text-[10px] text-green-700 leading-relaxed mt-0.5">
                        {trial.title.substring(0, 120)}{trial.title.length > 120 ? "…" : ""}
                      </p>
                      {trial.locations.length > 0 && (
                        <p className="text-[10px] text-muted-foreground mt-1">
                          📍 {trial.locations.slice(0, 3).join(", ")}
                        </p>
                      )}
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                {match.fdaApproved
                  ? "No open trials found for this therapy/gene pair at this time."
                  : "Clinical trial search is available for FDA-approved matches only."}
              </p>
            )}
          </section>

          {/* Disclaimer */}
          <p className="text-[10px] text-muted-foreground leading-relaxed border-t pt-3">
            Therapy matching uses a rule-based database of gene-drug associations from FDA
            approval data and OncoKB. These findings are informational and do not constitute
            a treatment recommendation. Consult an oncologist or clinical geneticist before
            acting on this information.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ─────────────────────────────────────────────────────────────
// Therapy card — now clickable
// ─────────────────────────────────────────────────────────────

function TherapyCard({
  match,
  onClick,
}: {
  match: TherapyMatch;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full text-left border rounded-lg p-4 bg-white hover:shadow-md hover:border-indigo-200 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-indigo-500 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-gray-900">{match.therapy}</p>
            <p className="text-xs text-muted-foreground">{match.therapyClass}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {match.fdaApproved && (
            <Badge className="text-[10px] bg-green-600 hover:bg-green-700">FDA Approved</Badge>
          )}
          {match.oncokbLevel && (
            <Badge variant="outline" className="text-[10px]">OncoKB {match.oncokbLevel}</Badge>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 mb-2 flex-wrap">
        <span className="text-xs font-mono font-semibold text-indigo-700">{match.gene}</span>
        <span className="text-xs text-muted-foreground">·</span>
        <span className="text-xs text-gray-600">{match.alteration}</span>
        <span className="text-xs text-muted-foreground">·</span>
        <span className="text-xs text-gray-500">{match.variant}</span>
      </div>

      <p className="text-xs text-gray-700 leading-relaxed mb-2 line-clamp-2">{match.evidence}</p>

      {match.indication && (
        <div className="flex items-start gap-1.5 p-2 rounded bg-indigo-50 border border-indigo-100 mb-2">
          <FlaskConical className="h-3 w-3 text-indigo-500 mt-0.5 shrink-0" />
          <p className="text-xs text-indigo-900">
            <span className="font-medium">Indication:</span>{" "}
            {match.indication.length > 80
              ? match.indication.substring(0, 80) + "…"
              : match.indication}
          </p>
        </div>
      )}

      <div className="flex items-center justify-end">
        <span className="text-[10px] text-indigo-600 font-medium flex items-center gap-0.5">
          Full detail <ChevronRight className="h-3 w-3" />
        </span>
      </div>
    </button>
  );
}

// ─────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────

export default function TherapyMatches() {
  const [data, setData] = useState<TherapyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trialsMap, setTrialsMap] = useState<Record<string, ClinicalTrial[]>>({});
  const [loadingTrials, setLoadingTrials] = useState(false);

  // Modal state
  const [selectedMatch, setSelectedMatch] = useState<TherapyMatch | null>(null);

  useEffect(() => {
    async function fetchTherapy() {
      try {
        const res = await fetch("/api/analyze-dna", { credentials: "include" });
        if (!res.ok) { setError("No analysis found"); return; }
        const d = await res.json();
        if (d.status === "completed" && d.results?.therapy) {
          setData(d.results.therapy);
          // Pre-load stored trials from the analysis result if available
          if (d.results.clinical_trials) {
            setTrialsMap(d.results.clinical_trials);
          }
        } else {
          setError("No therapy data available");
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    fetchTherapy();
  }, []);

  // Lazy-fetch trials for FDA-approved matches on demand
  const loadTrials = async (matches: TherapyMatch[]) => {
    setLoadingTrials(true);
    const map: Record<string, ClinicalTrial[]> = { ...trialsMap };
    const toFetch = matches
      .filter(m => m.fdaApproved && !map[`${m.gene}:${m.therapy}`])
      .slice(0, 5);

    for (const m of toFetch) {
      try {
        const res = await fetch(
          `/api/clinical-trials?gene=${encodeURIComponent(m.gene)}&drug=${encodeURIComponent(m.therapy)}`
        );
        if (res.ok) {
          const d = await res.json();
          if (d.trials?.length > 0) map[`${m.gene}:${m.therapy}`] = d.trials;
        }
      } catch { /* non-fatal */ }
    }
    setTrialsMap(map);
    setLoadingTrials(false);
  };

  // Trials for the currently open modal
  const modalTrials = selectedMatch
    ? trialsMap[`${selectedMatch.gene}:${selectedMatch.therapy}`] ?? []
    : [];

  // Is the modal currently fetching trials for this specific match?
  const modalLoadingTrials =
    loadingTrials && !!selectedMatch && !trialsMap[`${selectedMatch.gene}:${selectedMatch.therapy}`];

  if (loading) {
    return (
      <Card>
        <CardContent className="flex justify-center items-center py-16">
          <AnimatedSpinner
            placeholder="Loading therapy matches..."
            message="Checking targeted therapy options..."
          />
        </CardContent>
      </Card>
    );
  }

  if (error || !data) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Target className="h-4 w-4 text-indigo-600" />
            Targeted Therapy Matches
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground gap-2">
            <Info className="h-8 w-8 opacity-30" />
            <p className="text-sm font-medium">No therapy data in your analysis</p>
            <p className="text-xs text-center max-w-sm">
              Targeted therapy matching requires specific actionable variants (BRCA1/2, EGFR,
              KRAS, etc.). Your DNA data has been analysed but none of your variants matched
              the therapy rules database. This is normal for germline/ancestry DNA files.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const fdaMatches = data.matches.filter(m => m.fdaApproved);
  const otherMatches = data.matches.filter(m => !m.fdaApproved);

  return (
    <>
      {/* Detail modal */}
      <TherapyDetailModal
        match={selectedMatch}
        trials={modalTrials}
        loadingTrials={modalLoadingTrials}
        onClose={() => setSelectedMatch(null)}
      />

      <div className="space-y-4">
        {/* Summary */}
        <Card className="border-indigo-100 bg-indigo-50">
          <CardContent className="pt-4">
            <p className="text-sm font-medium text-indigo-900">{data.summary}</p>
          </CardContent>
        </Card>

        {/* Immunotherapy eligibility */}
        {data.immunotherapyEligible && (
          <Card className="border-green-200 bg-green-50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
                <p className="text-sm font-semibold text-green-800">Immunotherapy Eligible</p>
              </div>
              <p className="text-xs text-green-700">{data.immunotherapyRationale}</p>
            </CardContent>
          </Card>
        )}

        {/* PARP inhibitor candidacy */}
        {data.parpInhibitorCandidate && (
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="pt-4">
              <div className="flex items-center gap-2 mb-1">
                <Pill className="h-5 w-5 text-blue-600" />
                <p className="text-sm font-semibold text-blue-800">PARP Inhibitor Candidate</p>
              </div>
              <p className="text-xs text-blue-700">{data.parpRationale}</p>
            </CardContent>
          </Card>
        )}

        {/* FDA-approved matches */}
        {fdaMatches.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <Target className="h-4 w-4 text-green-600" />
                FDA-Approved Targeted Therapies ({fdaMatches.length})
              </CardTitle>
              <CardDescription className="text-xs flex items-center justify-between gap-2">
                <span>Variants in your profile match FDA-approved targeted treatments — click any card for full detail</span>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-[10px] shrink-0"
                  onClick={() => loadTrials(fdaMatches)}
                  disabled={loadingTrials}
                >
                  {loadingTrials ? (
                    <><Loader2 className="h-3 w-3 mr-1 animate-spin" />Loading…</>
                  ) : (
                    <><ExternalLink className="h-3 w-3 mr-1" />Load open trials</>
                  )}
                </Button>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {fdaMatches.map((match, i) => (
                <TherapyCard
                  key={i}
                  match={match}
                  onClick={() => setSelectedMatch(match)}
                />
              ))}
            </CardContent>
          </Card>
        )}

        {/* Investigational matches */}
        {otherMatches.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-sm flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-amber-500" />
                Investigational / Clinical Trial Options ({otherMatches.length})
              </CardTitle>
              <CardDescription className="text-xs">
                Click any card for full clinical detail
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {otherMatches.map((match, i) => (
                <TherapyCard
                  key={i}
                  match={match}
                  onClick={() => setSelectedMatch(match)}
                />
              ))}
            </CardContent>
          </Card>
        )}

        {/* No matches */}
        {data.matches.length === 0 && !data.immunotherapyEligible && !data.parpInhibitorCandidate && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-sm">
                <Target className="h-4 w-4 text-indigo-600" />
                Targeted Therapy Matches
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground gap-2">
                <AlertCircle className="h-8 w-8 opacity-30" />
                <p className="text-sm font-medium">No actionable variants found</p>
                <p className="text-xs text-center max-w-sm leading-relaxed">
                  Targeted therapies are matched against high-impact variants in cancer-driver
                  genes like BRCA1/2, EGFR, KRAS, and BRAF. None of your variants matched —
                  which is the expected result for most germline DNA files from 23andMe or
                  AncestryDNA.
                </p>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </>
  );
}
