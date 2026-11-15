"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Pill,
  FileText,
  Shield,
  AlertTriangle,
  Activity,
  Target,
  Stethoscope,
  Info,
  HeartPulse,
  FlaskConical,
  Dna,
  ChevronLeft,
  ChevronRight,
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
import { FeatureGate } from "@/components/feature-gate";
import CdssAlerts from "@/components/cdss-alerts";
import TherapyMatches from "@/components/therapy-matches";
import MedicationDdiPanel from "@/components/medication-ddi-panel";
import AncestryContext from "@/components/ancestry-context";
import AnimatedSpinner from "@/components/animated-spinner";

interface DrugVariant {
  rsId: string;
  genotype: string;
  insight: string;
}

export default function PharmacogenomicsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [hasResults, setHasResults] = useState(false);
  const [drugVariants, setDrugVariants] = useState<DrugVariant[]>([]);
  const [cyp2d6Reduced, setCyp2d6Reduced] = useState(false);
  const [uncoveredGenes, setUncoveredGenes] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;
  // Fetch DNA results to surface the drug_response variants
  const fetchDrugResponse = useCallback(async () => {
    try {
      const res = await fetch("/api/analyze-dna", {
        credentials: "include",
      });
      if (!res.ok) {
        setLoading(false);
        return;
      }
      const d = await res.json();
      if (d.status === "completed" && d.results?.drug_response) {
        const variants: DrugVariant[] = Object.entries(
          d.results.drug_response,
        ).map(([rsId, variant]: [string, any]) => ({
          rsId,
          genotype: variant.genotype || "Unknown",
          insight: variant.insight || variant.response || "",
        }));
        setDrugVariants(variants);
        setHasResults(variants.length > 0);
      }

      // Read the structured PGx report for QC / no-call surfacing.
      if (d.status === "completed" && d.results?.pgx_report) {
        const r = d.results.pgx_report;
        const cypCard = (r.geneCards || []).find(
          (c: any) => c.gene === "CYP2D6",
        );
        if (
          cypCard?.callConfidence === "reduced" ||
          (cypCard?.qcFlags || []).includes("structural_variants_not_assessed")
        ) {
          setCyp2d6Reduced(true);
        }
        setUncoveredGenes(r.uncoveredGenes || []);
      }
    } catch {
      /* non-fatal — sections still render their own states */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDrugResponse();
  }, [fetchDrugResponse]);

  return (
    <div className="space-y-6">
      {/* ── Page header ─────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-2xl flex items-center justify-center" style={{ backgroundColor: '#9381FF' }}>
            <Pill className="h-4 w-4 text-white" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-semibold">
              Pharmacogenomics
            </h1>
            <p className="text-xs text-muted-foreground">
              How your genetics influence medication response &amp; safety
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            className="text-xs"
            onClick={() => router.push("/dashboard/results")}
          >
            <FileText className="h-3 w-3 mr-1" />
            Full DNA Results
          </Button>
          <Badge className="text-xs cursor-default text-white" style={{ backgroundColor: '#9381FF' }}>
            PGx
          </Badge>
        </div>
      </div>

      {/* ── Summary strip ───────────────────────────────────── */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-2xl flex items-center justify-center shrink-0" style={{ backgroundColor: '#9381FF' }}>
              <Dna className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-xl font-semibold leading-none">
                {loading ? "—" : drugVariants.length}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                Drug-response variants
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-2xl flex items-center justify-center shrink-0" style={{ backgroundColor: '#D97706' }}>
              <AlertTriangle className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-medium leading-none">Safety Alerts</p>
              <p className="text-[11px] text-muted-foreground mt-1.5">
                CPIC-based medication warnings
              </p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="h-9 w-9 rounded-2xl flex items-center justify-center shrink-0" style={{ backgroundColor: '#4338CA' }}>
              <Target className="h-4 w-4 text-white" />
            </div>
            <div>
              <p className="text-sm font-medium leading-none">Therapy Matches</p>
              <p className="text-[11px] text-muted-foreground mt-1.5">
                Genotype-guided options
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* ── Main column (2/3) ──────────────────────────────── */}
        <div className="lg:col-span-2 space-y-6">
          {/* CYP2D6 data-quality caveat — shown when the engine flagged reduced confidence */}
          {cyp2d6Reduced && (
            <Card className="border-amber-200 bg-amber-50/60">
              <CardContent className="pt-4">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-amber-900">
                      CYP2D6: structural variants not assessed
                    </p>
                    <p className="text-[11px] text-amber-800 mt-1 leading-relaxed">
                      This CYP2D6 result is based on SNP data only. Whole-gene
                      deletions (<span className="font-mono">*5</span>) and
                      duplications/CNV were not assessed, so a &quot;Normal
                      Metabolizer&quot; call may be incomplete. Confirm with a
                      validated PGx caller before making dose decisions for
                      CYP2D6-dependent drugs (e.g. codeine, tramadol,
                      antidepressants).
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Uncovered genes — true no-calls */}
          {uncoveredGenes.length > 0 && (
            <Card className="border-blue-100 bg-blue-50/50">
              <CardContent className="pt-4">
                <div className="flex items-start gap-2.5">
                  <Info className="h-4 w-4 text-blue-600 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-blue-900">
                      Genes not assessed (no data): {uncoveredGenes.join(", ")}
                    </p>
                    <p className="text-[11px] text-blue-800 mt-1 leading-relaxed">
                      No defining variant for these PGx genes was present in your
                      upload, so no call was made. This is reported as a no-call
                      rather than assumed &quot;normal&quot;.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Drug Response Variants */}
          <FeatureGate feature="drug_response">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm flex items-center gap-2">
                  <Dna className="h-4 w-4" style={{ color: '#9381FF' }} />
                  Drug Response Variants
                </CardTitle>
                <CardDescription className="text-xs">
                  Genetic variants that may influence how you metabolize and
                  respond to medications
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex flex-col items-center justify-center py-10 gap-3">
                    <AnimatedSpinner />
                    <p className="text-xs text-muted-foreground">
                      Loading drug-response data…
                    </p>
                  </div>
                ) : !hasResults ? (
                  <div className="text-center py-8">
                    <Shield className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">
                      No drug-response analysis available yet.
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Upload your DNA file to unlock pharmacogenomic insights.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-4 text-xs"
                      onClick={() => router.push("/dashboard")}
                    >
                      Upload DNA
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <h3 className="font-medium mb-1 text-sm">
                        Pharmacogenomics Overview
                      </h3>
                      <p className="text-xs text-gray-700">
                        Found {drugVariants.length} genetic variants that may
                        influence your response to medications.
                      </p>
                    </div>
                    <div className="grid gap-3">
                      {drugVariants
                        .slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE)
                        .map((variant, index) => (
                        <div
                          key={index}
                          className="rounded-lg p-4 bg-gray-50 transition-colors"
                        >
                          <div className="flex items-start justify-between mb-2">
                            <span className="font-mono text-sm font-medium text-blue-600">
                              {variant.rsId}
                            </span>
                            <span className="bg-gray-100 px-2 py-1 rounded text-xs font-mono">
                              {variant.genotype}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700">
                            {variant.insight}
                          </p>
                        </div>
                      ))}
                    </div>

                    {/* Pagination */}
                    {drugVariants.length > ITEMS_PER_PAGE && (
                      <div className="flex items-center justify-between pt-2 border-t">
                        <p className="text-xs text-muted-foreground">
                          Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, drugVariants.length)} of {drugVariants.length} variants
                        </p>
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 w-7 p-0"
                            disabled={currentPage === 1}
                            onClick={() => setCurrentPage(p => p - 1)}
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </Button>
                          {Array.from({ length: Math.ceil(drugVariants.length / ITEMS_PER_PAGE) }, (_, i) => i + 1).map(page => (
                            <Button
                              key={page}
                              size="sm"
                              variant={page === currentPage ? "default" : "outline"}
                              className="h-7 w-7 p-0 text-xs"
                              style={page === currentPage ? { backgroundColor: '#0085FF', borderColor: '#0085FF', color: 'white' } : {}}
                              onClick={() => setCurrentPage(page)}
                            >
                              {page}
                            </Button>
                          ))}
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 w-7 p-0"
                            disabled={currentPage === Math.ceil(drugVariants.length / ITEMS_PER_PAGE)}
                            onClick={() => setCurrentPage(p => p + 1)}
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </FeatureGate>

          {/* PGx Drug Safety Alerts + Ancestry Context */}
          <FeatureGate feature="cdss_basic">
            <div className="space-y-4">
              <AncestryContext />
              <CdssAlerts />
            </div>
          </FeatureGate>

          {/* Targeted Therapy Matches */}
          <FeatureGate feature="therapy_matching">
            <TherapyMatches />
          </FeatureGate>

          {/* My Medications — DDI Panel */}
          <MedicationDdiPanel />
        </div>

        {/* ── Info sidebar (1/3) ─────────────────────────────── */}
        <div className="space-y-4">
          {/* What you get */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                <Activity className="h-3.5 w-3.5" style={{ color: '#9381FF' }} />
                What you get
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  icon: <Dna className="h-3.5 w-3.5" style={{ color: '#9381FF' }} />,
                  title: "Variant Profile",
                  desc: "Your drug-metabolism genotypes (CYP2D6, CYP2C19, etc.)",
                },
                {
                  icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />,
                  title: "Safety Alerts",
                  desc: "Medications to avoid or adjust based on your genetics",
                },
                {
                  icon: <Target className="h-3.5 w-3.5 text-indigo-500" />,
                  title: "Therapy Matching",
                  desc: "Genotype-guided treatment options and biomarker scores",
                },
                {
                  icon: <Stethoscope className="h-3.5 w-3.5 text-teal-500" />,
                  title: "DDI Panel",
                  desc: "Check interactions across your current medication list",
                },
              ].map(({ icon, title, desc }) => (
                <div key={title} className="flex gap-2.5">
                  <div className="mt-0.5 shrink-0">{icon}</div>
                  <div>
                    <p className="text-xs font-medium">{title}</p>
                    <p className="text-[10px] text-muted-foreground">{desc}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* How Pharmacogenomics works */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                <FlaskConical className="h-3.5 w-3.5" style={{ color: '#9381FF' }} />
                How Pharmacogenomics works
              </CardTitle>
              <CardDescription className="text-xs">
                From genotype to medication safety
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  step: "1",
                  title: "Your genotype",
                  desc: "Variants in drug-metabolism genes (e.g. CYP family) change how fast you process a drug.",
                },
                {
                  step: "2",
                  title: "Phenotype prediction",
                  desc: "We classify you as poor, intermediate, normal, or rapid metabolizer per gene.",
                },
                {
                  step: "3",
                  title: "Clinical guidance",
                  desc: "CPIC guidelines map each phenotype to dose adjustments or drugs to avoid.",
                },
              ].map(({ step, title, desc }) => (
                <div key={step} className="flex gap-2.5">
                  <div className="h-5 w-5 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0" style={{ backgroundColor: '#9381FF' }}>
                    {step}
                  </div>
                  <div>
                    <p className="text-xs font-medium">{title}</p>
                    <p className="text-[10px] text-muted-foreground">{desc}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Clinical disclaimer */}
          <Card className="border-0" style={{ backgroundColor: '#0083FF' }}>
            <CardContent className="pt-4">
              <div className="flex items-start gap-2.5">
                <HeartPulse className="h-4 w-4 text-white mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs font-medium text-white">
                    Clinical use disclaimer
                  </p>
                  <p className="text-[11px] text-white/80 mt-1 leading-relaxed">
                    Pharmacogenomic insights are decision-support, not a
                    prescription. Always consult your physician or pharmacist
                    before starting, stopping, or adjusting any medication.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* FHIR / clinical report hint */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                <Info className="h-3.5 w-3.5 text-muted-foreground" />
                Clinical export
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Premium and Enterprise plans can export a FHIR/HL7
                pharmacogenomic report (LOINC&nbsp;81234-7) to share with your
                healthcare provider.
              </p>
              <Button
                size="sm"
                variant="outline"
                className="text-xs mt-3 w-full"
                onClick={() => router.push("/pricing")}
              >
                View plans
              </Button>
            </CardContent>
          </Card>

          {/* How these results are generated — honest disclosure */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                <Info className="h-3.5 w-3.5 text-muted-foreground" />
                How these results are generated
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Genotype calls use a SNP-based mapping to CPIC star alleles.
                This does not perform statistical phasing and does not detect
                CYP2D6 structural variants (deletions/duplications). Genes with
                no covered variant are reported as not assessed (no-call)
                rather than assumed normal. For clinical decisions, confirm
                with a validated pharmacogenomic caller.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
