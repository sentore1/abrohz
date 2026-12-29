"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Brain,
  ArrowLeft,
  Info,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  BookOpen,
  Activity,
  Dna,
  HeartPulse,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import PsychiatricPgxMatrix, {
  getDrugLight,
  PSYCHIATRIC_DRUG_CLASSES,
} from "@/components/psychiatric-pgx-matrix";
import AnimatedSpinner from "@/components/animated-spinner";
import {
  buildGenotypeCalls,
  buildExtendedGenotypeCalls,
  type GenotypeCall as EngineGenotypeCall,
} from "@/lib/cdss/pgx-genotype-mapper";
import type { ExtendedGenotypeCall } from "@/lib/cdss/cpic-engine";

// Re-export the engine type under the name the page uses
type GenotypeCall = EngineGenotypeCall;

// ─────────────────────────────────────────────────────────────
// Gene coverage pill
// ─────────────────────────────────────────────────────────────

function GenePill({
  gene,
  diplotype,
  phenotype,
}: {
  gene:      string;
  diplotype: string;
  phenotype: string;
}) {
  const isActionable = phenotype === "poor" || phenotype === "ultrarapid";
  return (
    <div
      className={`rounded-lg p-2.5 border flex flex-col gap-0.5 ${
        isActionable
          ? "bg-amber-50 border-amber-200"
          : "bg-gray-50 border-gray-200"
      }`}
    >
      <p className="text-xs font-mono font-semibold text-purple-700">{gene}</p>
      <p className="text-[11px] text-muted-foreground">{diplotype}</p>
      <Badge
        variant="outline"
        className={`text-[10px] mt-0.5 w-fit capitalize ${
          isActionable ? "text-amber-700 border-amber-300" : ""
        }`}
      >
        {phenotype.replace(/_/g, " ")}
      </Badge>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Page
// ─────────────────────────────────────────────────────────────

export default function PsychiatricPgxPage() {
  const router = useRouter();
  const [loading, setLoading]               = useState(true);
  const [genotypeCalls, setGenotypeCalls]   = useState<GenotypeCall[]>([]);
  const [psychiatricCalls, setPsychiatricCalls] = useState<GenotypeCall[]>([]);
  const [extendedCalls, setExtendedCalls]   = useState<ExtendedGenotypeCall[]>([]);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/analyze-dna", { credentials: "include" });
      if (!res.ok) return;
      const d = await res.json();
      if (d.status !== "completed" || !d.results) return;

      // Build GenotypeCall objects from the original genetic data
      // (original_genetic_data is only stored for files ≤10K variants)
      if (d.results.original_genetic_data) {
        const calls = buildGenotypeCalls(d.results.original_genetic_data);
        const extCalls = buildExtendedGenotypeCalls(d.results.original_genetic_data);
        setGenotypeCalls(calls);
        setExtendedCalls(extCalls);
        setPsychiatricCalls(
          calls.filter(c => ["CYP2D6", "CYP2C19", "CYP1A2"].includes(c.gene))
        );
        return;
      }

      // Fallback: use the cpic.genotypeCalls summary already stored
      if (d.results?.cpic?.genotypeCalls) {
        // cpic.genotypeCalls only has {gene, diplotype, phenotype}   convert to
        // minimal GenotypeCall shape so the matrix can render
        const minimal: GenotypeCall[] = d.results.cpic.genotypeCalls.map(
          (c: { gene: string; diplotype: string; phenotype: string }) => ({
            gene:       c.gene,
            allele1:    c.diplotype.split("/")[0] ?? "*1",
            allele2:    c.diplotype.split("/")[1] ?? "*1",
            diplotype:  c.diplotype,
            source:     "analysis",
          })
        );
        setGenotypeCalls(minimal);
        setPsychiatricCalls(
          minimal.filter(c => ["CYP2D6", "CYP2C19", "CYP1A2"].includes(c.gene))
        );
      }
    } catch {
      /* non-fatal */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  // ── Summary counts ─────────────────────────────────────────
  const summary = (() => {
    const c = { green: 0, yellow: 0, red: 0, unknown: 0 };
    for (const cls of PSYCHIATRIC_DRUG_CLASSES) {
      for (const drug of cls.drugs) {
        const { light } = getDrugLight(drug, genotypeCalls, extendedCalls);
        c[light]++;
      }
    }
    return c;
  })();

  const totalDrugs = PSYCHIATRIC_DRUG_CLASSES.reduce(
    (n, cls) => n + cls.drugs.length,
    0
  );

  return (
    <div className="space-y-6">
      {/* ── Header ─────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 mr-1"
            onClick={() => router.push("/dashboard/pharmacogenomics")}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div
            className="h-8 w-8 rounded-2xl flex items-center justify-center shrink-0"
            style={{ backgroundColor: "#7C3AED" }}
          >
            <Brain className="h-4 w-4 text-white" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-semibold">
              Psychiatric PGx
            </h1>
            <p className="text-xs text-muted-foreground">
              Personalised antidepressant &amp; antipsychotic guidance
            </p>
          </div>
        </div>
        <Badge
          className="text-xs cursor-default text-white w-fit"
          style={{ backgroundColor: "#7C3AED" }}
        >
          GeneSight-style
        </Badge>
      </div>

      {loading ? (
        <Card>
          <CardContent className="flex justify-center items-center py-16">
            <AnimatedSpinner
              placeholder="Loading your genotype data…"
              message="Building psychiatric drug matrix…"
            />
          </CardContent>
        </Card>
      ) : (
        <>
          {/* ── Summary strip ──────────────────────────────── */}
          <div className="grid gap-3 sm:grid-cols-4">
            <Card>
              <CardContent className="pt-4 pb-4 flex items-center gap-3">
                <div
                  className="h-9 w-9 rounded-2xl flex items-center justify-center shrink-0"
                  style={{ backgroundColor: "#7C3AED" }}
                >
                  <Dna className="h-4 w-4 text-white" />
                </div>
                <div>
                  <p className="text-xl font-semibold leading-none">{totalDrugs}</p>
                  <p className="text-[11px] text-muted-foreground mt-1">Drugs assessed</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-green-200 bg-green-50">
              <CardContent className="pt-4 pb-4 flex items-center gap-3">
                <CheckCircle2 className="h-7 w-7 text-green-500 shrink-0" />
                <div>
                  <p className="text-xl font-semibold leading-none text-green-800">{summary.green}</p>
                  <p className="text-[11px] text-green-700 mt-1">Use as normal</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-amber-200 bg-amber-50">
              <CardContent className="pt-4 pb-4 flex items-center gap-3">
                <AlertTriangle className="h-7 w-7 text-amber-500 shrink-0" />
                <div>
                  <p className="text-xl font-semibold leading-none text-amber-800">{summary.yellow}</p>
                  <p className="text-[11px] text-amber-700 mt-1">Use with caution</p>
                </div>
              </CardContent>
            </Card>
            <Card className="border-red-200 bg-red-50">
              <CardContent className="pt-4 pb-4 flex items-center gap-3">
                <XCircle className="h-7 w-7 text-red-500 shrink-0" />
                <div>
                  <p className="text-xl font-semibold leading-none text-red-800">{summary.red}</p>
                  <p className="text-[11px] text-red-700 mt-1">Avoid / major adjust</p>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* ── Main matrix ──────────────────────────────── */}
            <div className="lg:col-span-2 space-y-4">
              {/* Gene profile for psychiatric genes */}
              {psychiatricCalls.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <Activity className="h-4 w-4 text-purple-600" />
                      Your Psychiatric PGx Profile
                    </CardTitle>
                    <CardDescription className="text-xs">
                      The three genes driving all colours in the matrix below
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {psychiatricCalls.map((c, i) => (
                        <GenePill
                          key={i}
                          gene={c.gene}
                          diplotype={c.diplotype}
                          phenotype={c.allele1}  // phenotype string stored here from fallback path
                        />
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* The matrix */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <Brain className="h-4 w-4" style={{ color: "#7C3AED" }} />
                    Drug Interaction Matrix
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Click any drug for full CPIC recommendation, dose action, and evidence level
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <PsychiatricPgxMatrix
                    genotypeCalls={genotypeCalls}
                    extendedCalls={extendedCalls}
                  />
                </CardContent>
              </Card>
            </div>

            {/* ── Sidebar ──────────────────────────────────── */}
            <div className="space-y-4">
              {/* How to read */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                    <BookOpen className="h-3.5 w-3.5" style={{ color: "#7C3AED" }} />
                    How to read this matrix
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    {
                      dot: "bg-green-500",
                      label: "Green   Use as normal",
                      desc: "Your genotype does not require a dose adjustment for this drug.",
                    },
                    {
                      dot: "bg-amber-400",
                      label: "Yellow   Use with caution",
                      desc: "Dose reduction, increase, or close monitoring is recommended based on your genotype.",
                    },
                    {
                      dot: "bg-red-500",
                      label: "Red   Avoid / major adjustment",
                      desc: "This drug is contraindicated or requires a major adjustment. Consider an alternative.",
                    },
                    {
                      dot: "bg-gray-300",
                      label: "Grey   No data",
                      desc: "This gene was not covered in your DNA upload   no personalised guidance available.",
                    },
                  ].map(({ dot, label, desc }) => (
                    <div key={label} className="flex gap-2.5">
                      <span className={`mt-1.5 h-2.5 w-2.5 rounded-full shrink-0 ${dot}`} />
                      <div>
                        <p className="text-xs font-medium">{label}</p>
                        <p className="text-[10px] text-muted-foreground leading-relaxed">{desc}</p>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Genes covered */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                    <Dna className="h-3.5 w-3.5" style={{ color: "#7C3AED" }} />
                    Genes in this matrix
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {[
                    {
                      gene: "CYP2D6",
                      desc: "Metabolises ~25% of all psychiatric drugs. Drives colours for TCAs, paroxetine, fluoxetine, risperidone, haloperidol, aripiprazole.",
                      prevalence: "5–10% Europeans are poor metabolisers",
                    },
                    {
                      gene: "CYP2C19",
                      desc: "Key enzyme for citalopram, escitalopram, sertraline, and TCAs. FDA warns against standard dosing in poor metabolisers for citalopram/escitalopram.",
                      prevalence: "15–20% East Asians are poor metabolisers; *17 ultrarapid common in Europeans",
                    },
                    {
                      gene: "CYP1A2",
                      desc: "Clozapine's primary metabolic pathway. Induced by smoking   smokers effectively become ultrarapid CYP1A2 metabolisers.",
                      prevalence: "*1F induced by smoking; impacts ~40% of active smokers on clozapine",
                    },
                  ].map(({ gene, desc, prevalence }) => (
                    <div key={gene} className="space-y-0.5">
                      <p className="text-xs font-mono font-semibold text-purple-700">{gene}</p>
                      <p className="text-[10px] text-gray-700 leading-relaxed">{desc}</p>
                      <p className="text-[10px] text-muted-foreground italic">{prevalence}</p>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {/* Important notes */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                    <Info className="h-3.5 w-3.5 text-muted-foreground" />
                    Important notes
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    <span className="font-medium text-gray-700">Phenoconversion:</span> Paroxetine
                    and fluoxetine are potent CYP2D6 inhibitors. Even if your genotype is
                    &ldquo;normal metaboliser&rdquo;, taking paroxetine converts you to a functional
                    poor metaboliser for other CYP2D6-dependent drugs (e.g. codeine, tramadol,
                    risperidone). Cells marked yellow reflect this.
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    <span className="font-medium text-gray-700">Clozapine and smoking:</span> CYP1A2
                    is strongly induced by smoking. Smokers typically need 1.5× higher clozapine doses
                    than non-smokers. Abrupt smoking cessation on clozapine can cause toxicity.
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    <span className="font-medium text-gray-700">QTc risk:</span> Several drugs in this
                    matrix (citalopram, haloperidol) carry independent QTc prolongation risk. This matrix
                    covers only pharmacogenomic (CYP) effects   QTc risk applies to all patients
                    regardless of genotype.
                  </p>
                </CardContent>
              </Card>

              {/* Disclaimer */}
              <Card className="border-0" style={{ backgroundColor: "#7C3AED" }}>
                <CardContent className="pt-4">
                  <div className="flex items-start gap-2.5">
                    <HeartPulse className="h-4 w-4 text-white mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-medium text-white">Clinical disclaimer</p>
                      <p className="text-[11px] text-white/80 mt-1 leading-relaxed">
                        Never stop or change a psychiatric medication without consulting your
                        prescriber. Psychiatric medications require careful tapering. This tool
                        is decision-support only, not a prescription.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
