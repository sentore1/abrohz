"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "./ui/card";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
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
} from "lucide-react";
import AnimatedSpinner from "./animated-spinner";

// ─────────────────────────────────────────────────────────────
// Types (match therapy-matcher output)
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

// ─────────────────────────────────────────────────────────────
// Therapy match card
// ─────────────────────────────────────────────────────────────

function TherapyCard({ match }: { match: TherapyMatch }) {
  return (
    <div className="border rounded-lg p-4 bg-white hover:shadow-sm transition-shadow">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-indigo-500 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-gray-900">{match.therapy}</p>
            <p className="text-xs text-muted-foreground">{match.therapyClass}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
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

      <p className="text-xs text-gray-700 leading-relaxed mb-2">{match.evidence}</p>

      {match.indication && (
        <div className="flex items-start gap-1.5 p-2 rounded bg-indigo-50 border border-indigo-100 mb-2">
          <FlaskConical className="h-3 w-3 text-indigo-500 mt-0.5 shrink-0" />
          <p className="text-xs text-indigo-900"><span className="font-medium">Indication:</span> {match.indication}</p>
        </div>
      )}

      {match.notes && (
        <p className="text-[10px] text-muted-foreground italic">{match.notes}</p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────

export default function TherapyMatches() {
  const [data, setData] = useState<TherapyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [trialsMap, setTrialsMap] = useState<Record<string, any[]>>({});
  const [loadingTrials, setLoadingTrials] = useState(false);

  useEffect(() => {
    async function fetchTherapy() {
      try {
        const res = await fetch("/api/analyze-dna", { credentials: "include" });
        if (!res.ok) { setError("No analysis found"); return; }
        const d = await res.json();
        if (d.status === "completed" && d.results?.therapy) {
          setData(d.results.therapy);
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

  // Load clinical trials for FDA-approved matches
  const loadTrials = async (matches: TherapyMatch[]) => {
    setLoadingTrials(true);
    const map: Record<string, any[]> = {};
    const fdaMatches = matches.filter(m => m.fdaApproved).slice(0, 5);
    for (const m of fdaMatches) {
      try {
        const res = await fetch(`/api/clinical-trials?gene=${encodeURIComponent(m.gene)}&drug=${encodeURIComponent(m.therapy)}`);
        if (res.ok) {
          const d = await res.json();
          if (d.trials?.length > 0) map[`${m.gene}:${m.therapy}`] = d.trials;
        }
      } catch { /* non-fatal */ }
    }
    setTrialsMap(map);
    setLoadingTrials(false);
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex justify-center items-center py-16">
          <AnimatedSpinner placeholder="Loading therapy matches..." message="Checking targeted therapy options..." />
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
              Targeted therapy matching requires specific actionable variants (BRCA1/2, EGFR, KRAS, etc.). 
              Your DNA data has been analysed but none of your variants matched the therapy rules database. 
              This is normal for germline/ancestry DNA files — these are typically cancer-specific somatic variants.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const fdaMatches = data.matches.filter(m => m.fdaApproved);
  const otherMatches = data.matches.filter(m => !m.fdaApproved);

  return (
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

      {/* FDA-approved therapy matches */}
      {fdaMatches.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Target className="h-4 w-4 text-green-600" />
              FDA-Approved Targeted Therapies ({fdaMatches.length})
            </CardTitle>
            <CardDescription className="text-xs flex items-center justify-between">
              <span>Variants in your genetic profile match FDA-approved targeted treatments</span>
              <Button size="sm" variant="outline" className="text-[10px] ml-2 shrink-0"
                onClick={() => loadTrials(fdaMatches)} disabled={loadingTrials}>
                {loadingTrials
                  ? <><Loader2 className="h-3 w-3 mr-1 animate-spin" />Loading trials...</>
                  : <><ExternalLink className="h-3 w-3 mr-1" />Find open trials</>}
              </Button>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {fdaMatches.map((match, i) => (
              <div key={i}>
                <TherapyCard match={match} />
                {/* Clinical trials for this match */}
                {trialsMap[`${match.gene}:${match.therapy}`]?.length > 0 && (
                  <div className="mt-2 ml-2 space-y-1.5">
                    <p className="text-[10px] font-medium text-green-700 flex items-center gap-1">
                      <ExternalLink className="h-2.5 w-2.5" />
                      Open clinical trials:
                    </p>
                    {trialsMap[`${match.gene}:${match.therapy}`].map((trial: any, ti: number) => (
                      <a key={ti} href={trial.url} target="_blank" rel="noopener noreferrer"
                        className="flex items-start gap-2 p-2 rounded border border-green-100 bg-green-50 hover:bg-green-100 transition-colors">
                        <ExternalLink className="h-3 w-3 text-green-600 mt-0.5 shrink-0" />
                        <div>
                          <p className="text-[10px] font-medium text-green-800">{trial.nctId} — {trial.phase}</p>
                          <p className="text-[10px] text-green-700 leading-relaxed">{trial.title.substring(0, 100)}{trial.title.length > 100 ? '...' : ''}</p>
                          {trial.locations.length > 0 && (
                            <p className="text-[10px] text-muted-foreground mt-0.5">📍 {trial.locations.slice(0,3).join(', ')}</p>
                          )}
                        </div>
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Other therapy matches */}
      {otherMatches.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-amber-500" />
              Investigational / Clinical Trial Options ({otherMatches.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {otherMatches.map((match, i) => (
              <TherapyCard key={i} match={match} />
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
                Targeted therapies (e.g. PARP inhibitors, checkpoint inhibitors) are matched against specific 
                high-impact variants in cancer-driver genes like BRCA1/2, EGFR, KRAS, and BRAF. 
                None of your variants matched these rules — which is the expected result for most germline DNA files from 23andMe or AncestryDNA.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
