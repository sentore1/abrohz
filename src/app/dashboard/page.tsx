"use client";

import { useState, useEffect, useCallback } from "react";
import { ChartAreaInteractive } from "@/components/chart-area-interactive"
import { DataTable } from "@/components/data-table"
import { SectionCards } from "@/components/section-cards"
import { OnboardingDialog } from "@/components/onboarding-dialog"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { ButtonGroup } from "@/components/ui/button-group"
import { Dna, FileText, Map, Upload, TrendingUp, CheckCircle, Clock, AlertCircle, Heart, Activity, Salad, BellIcon, Star, FlaskConical } from "lucide-react"
import DnaUpload from "@/components/dna-upload"
import { DashboardSkeleton } from "@/components/dashboard-skeleton"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import data from "./data.json"

interface DnaStats {
  totalVariants: number;
  highImpact:    number;
  totalInsights: number;
  dbCoverage:    number;
}

function countHighImpact(results: any): number {
  if (!results) return 0;
  const keys = ["health_insights","fitness_recommendations","nutrition_advice",
    "drug_response","reproductive_health","exercise_genomics",
    "environmental_sensitivity","longevity_aging","food_sensitivities"];
  let n = 0;
  for (const k of keys) {
    const s = results[k];
    if (s && typeof s === "object")
      for (const v of Object.values(s))
        if ((v as any)?.risk_level === "high") n++;
  }
  return n;
}

function countTotalInsights(results: any): number {
  if (!results) return 0;
  const keys = ["health_insights","fitness_recommendations","nutrition_advice",
    "drug_response","reproductive_health","exercise_genomics",
    "environmental_sensitivity","longevity_aging","food_sensitivities"];
  return keys.reduce((sum, k) => {
    const s = results[k];
    return sum + (s && typeof s === "object" ? Object.keys(s).length : 0);
  }, 0);
}

export default function Page() {
  const router = useRouter();
  const [user, setUser]                   = useState<any>(null);
  const [hasDnaResults, setHasDnaResults] = useState(false);
  const [dnaStats, setDnaStats]           = useState<DnaStats | null>(null);
  const [loading, setLoading]             = useState(true);
  const [activeTab, setActiveTab]         = useState("overview");

  const checkDnaStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/analyze-dna", { method: "GET", credentials: "include" });
      if (!res.ok) return;
      const d = await res.json();
      const complete = d.status === "completed";
      setHasDnaResults(complete);
      if (complete && d.results) {
        const bi = d.results.batch_info || {};
        setDnaStats({
          totalVariants: bi.total_variants  || 0,
          highImpact:    countHighImpact(d.results),
          totalInsights: countTotalInsights(d.results),
          dbCoverage:    bi.db_coverage_pct || 0,
        });
      }
    } catch (e) { console.error("DNA status check:", e); }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const supabase = createClient();
        const { data: u } = await supabase.auth.getUser();
        if (u.user) setUser(u.user);
        await checkDnaStatus();
      } finally { setLoading(false); }
    };
    init();
  }, [checkDnaStatus]);

  // Refresh stats without a full page reload when upload completes
  const handleUploadSuccess = useCallback(async () => {
    await checkDnaStatus();
    setActiveTab("results");
  }, [checkDnaStatus]);

  if (loading) return <DashboardSkeleton />;

  return (
    <>
      <OnboardingDialog />
      <div className="flex flex-col gap-4 sm:gap-6">

        {/* DNA Status Alert */}
        <div className="w-full">
          {!hasDnaResults ? (
            <Alert className="border-primary/20 bg-primary/5">
              <Dna className="h-3 w-3 sm:h-4 sm:w-4" />
              <AlertDescription className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
                <span className="text-xs sm:text-sm">Upload your DNA data to get started with personalized genetic insights</span>
                <Button size="sm" className="text-xs" onClick={() => {
                  setActiveTab("upload");
                  setTimeout(() => document.getElementById("dna-upload-section")?.scrollIntoView({ behavior: "smooth" }), 100);
                }}>
                  <Upload className="h-3 w-3 mr-1" />Upload Now
                </Button>
              </AlertDescription>
            </Alert>
          ) : (
            <Alert className="border-green-500 bg-green-500 py-2 flex items-center">
              <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 text-white shrink-0" />
              <AlertDescription className="flex flex-wrap items-center gap-2 text-xs text-white ml-2">
                Your DNA analysis is complete!
                {dnaStats && (
                  <>
                    <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/30 text-[10px] sm:text-xs">
                      {dnaStats.totalInsights} insights found
                    </Badge>
                    {dnaStats.dbCoverage > 0 && (
                      <Badge className="bg-white/20 text-white border-white/30 hover:bg-white/30 text-[10px] sm:text-xs">
                        {dnaStats.dbCoverage}% verified from local DB
                      </Badge>
                    )}
                  </>
                )}
              </AlertDescription>
            </Alert>
          )}
        </div>

        {/* Navigation Tabs */}
        <div className="w-full">
          <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-4 sm:mb-6">
            <ButtonGroup className="flex-wrap gap-1.5 sm:gap-2">
              {[
                { id: "overview", icon: <Dna className="h-3 w-3 sm:h-4 sm:w-4" />, label: "Overview", disabled: false },
                { id: "results",  icon: <FileText className="h-3 w-3 sm:h-4 sm:w-4" />, label: "Results",  disabled: !hasDnaResults },
                { id: "upload",   icon: <Upload className="h-3 w-3 sm:h-4 sm:w-4" />,   label: "Upload",   disabled: false },
                { id: "insights", icon: <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4" />, label: "Insights", disabled: !hasDnaResults },
                { id: "rna",      icon: <FlaskConical className="h-3 w-3 sm:h-4 sm:w-4" />, label: "RNA", disabled: false },
              ].map(tab => (
                <Button key={tab.id} size="sm" variant={activeTab === tab.id ? "default" : "outline"}
                  disabled={tab.disabled} onClick={() => setActiveTab(tab.id)}
                  className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3"
                  style={activeTab === tab.id ? { backgroundColor: '#0085FF', borderColor: '#0085FF', color: 'white' } : {}}>
                  {tab.icon}<span className="hidden xs:inline">{tab.label}</span>
                </Button>
              ))}
            </ButtonGroup>
          </div>

          {/* Tab Content */}
          <div className="w-full">
            {activeTab === "overview" && (
              <div className="space-y-4 sm:space-y-6">
                <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="cursor-pointer p-2.5 sm:p-3 rounded-lg bg-white shadow-md hover:bg-gray-50 transition-colors" onClick={() => router.push("/dashboard/results")}>
                    <div className="flex items-center gap-2 sm:gap-3">
                      <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium truncate">DNA Results</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">{hasDnaResults ? "Ready" : "Pending"}</p>
                      </div>
                      {hasDnaResults && <Badge variant="outline" className="text-[10px] sm:text-xs">Premium</Badge>}
                    </div>
                  </div>
                  <div className="cursor-pointer p-2.5 sm:p-3 rounded-lg bg-white shadow-md hover:bg-gray-50 transition-colors" onClick={() => hasDnaResults && router.push("/dashboard/map")}>
                    <div className="flex items-center gap-2 sm:gap-3">
                      <Map className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium truncate">Genetic Map</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">{hasDnaResults ? "Explore" : "N/A"}</p>
                      </div>
                      <Progress value={hasDnaResults ? 100 : 0} className="w-12 sm:w-16 h-1.5 sm:h-2" />
                    </div>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-lg bg-white shadow-md">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <Upload className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium truncate">Upload Status</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">Ready</p>
                      </div>
                      <Badge variant="outline" className="text-[10px] sm:text-xs">Available</Badge>
                    </div>
                  </div>
                  <div className="p-2.5 sm:p-3 rounded-lg bg-white shadow-md">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <TrendingUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium truncate">Insights</p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">{hasDnaResults ? "Available" : "Pending"}</p>
                      </div>
                      {hasDnaResults
                        ? <Badge variant="default" className="text-[10px] sm:text-xs">Ready</Badge>
                        : <Badge variant="secondary" className="text-[10px] sm:text-xs">Required</Badge>}
                    </div>
                  </div>
                  {/* RNA Analysis card */}
                  <div className="cursor-pointer p-2.5 sm:p-3 rounded-lg shadow-md transition-colors" style={{ backgroundColor: '#0083FF' }} onClick={() => setActiveTab("rna")}>
                    <div className="flex items-center gap-2 sm:gap-3">
                      <FlaskConical className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-white" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs sm:text-sm font-medium truncate text-white">RNA Analysis</p>
                        <p className="text-[10px] sm:text-xs text-white/80">Gene expression</p>
                      </div>
                      <Badge className="text-[10px] sm:text-xs bg-white text-[#0083FF] hover:bg-white/90">New</Badge>
                    </div>
                  </div>
                </div>

                <ChartAreaInteractive />

                {/* Real stats card */}
                <Card>
                  <CardHeader className="pb-2 sm:pb-3">
                    <CardTitle className="text-xs sm:text-sm flex items-center gap-2"><Dna className="h-3 w-3" />DNA Analysis</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {hasDnaResults && dnaStats ? (
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-2 sm:gap-3">
                          <CheckCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-green-600" />
                          <div>
                            <p className="text-xs sm:text-sm font-medium">Analysis Complete</p>
                            <p className="text-[10px] sm:text-xs text-muted-foreground">
                              {dnaStats.dbCoverage > 0 ? `${dnaStats.dbCoverage}% verified from local DB` : "AI analysis complete"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 sm:gap-4 text-right">
                          <div><p className="text-base sm:text-lg font-semibold">{dnaStats.totalVariants.toLocaleString()}</p><p className="text-[10px] sm:text-xs text-muted-foreground">Variants</p></div>
                          <div><p className="text-base sm:text-lg font-semibold">{dnaStats.highImpact}</p><p className="text-[10px] sm:text-xs text-muted-foreground">High Impact</p></div>
                          <div><p className="text-base sm:text-lg font-semibold">{dnaStats.totalInsights}</p><p className="text-[10px] sm:text-xs text-muted-foreground">Insights</p></div>
                          <Badge variant="outline" className="ml-2 text-[10px] sm:text-xs">Ready</Badge>
                        </div>
                      </div>
                    ) : hasDnaResults ? (
                      <div className="flex items-center gap-2"><CheckCircle className="h-3.5 w-3.5 text-green-600" /><p className="text-xs sm:text-sm font-medium">Analysis Complete</p></div>
                    ) : (
                      <div className="flex items-center gap-2 sm:gap-3">
                        <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                        <div><p className="text-xs sm:text-sm font-medium">No analysis yet</p><p className="text-[10px] sm:text-xs text-muted-foreground">Upload DNA data to begin</p></div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <SectionCards />
              </div>
            )}

            {activeTab === "upload" && (
              <div className="space-y-6" id="dna-upload-section">
                <DnaUpload onUploadSuccess={handleUploadSuccess} />
              </div>
            )}

            {activeTab === "results" && (
              <div className="space-y-4 sm:space-y-6">
                {hasDnaResults ? (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-xs sm:text-sm">Your DNA Results</CardTitle>
                      <CardDescription className="text-xs">View your complete genetic analysis</CardDescription>
                    </CardHeader>
                    <CardContent className="flex gap-3 flex-wrap">
                      <Button onClick={() => router.push("/dashboard/results")} className="text-xs sm:text-sm">View Full Results</Button>
                      <a href="/api/export-csv" download className="inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm border rounded-md hover:bg-gray-50 transition-colors">Export CSV</a>
                    </CardContent>
                  </Card>
                ) : (
                  <Alert>
                    <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4" />
                    <AlertDescription className="text-xs sm:text-sm">Upload your DNA data first to view results.</AlertDescription>
                  </Alert>
                )}
              </div>
            )}

            {activeTab === "insights" && (
              <div className="space-y-3">
                {hasDnaResults ? (
                  <div className="grid gap-2 sm:gap-3 grid-cols-1 sm:grid-cols-3">
                    <div className="border rounded p-2.5 sm:p-3">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5 sm:gap-2"><Heart className="h-3 w-3" /><span className="text-xs sm:text-sm font-medium">Health</span></div>
                        <Badge variant="outline" className="text-[10px] sm:text-xs"><Star className="mr-0.5 sm:mr-1 size-2 sm:size-3" />Featured</Badge>
                      </div>
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Genetic health factors</p>
                    </div>
                    <div className="border rounded p-2.5 sm:p-3">
                      <div className="flex items-center gap-1.5 sm:gap-2 mb-1"><Activity className="h-3 w-3" /><span className="text-xs sm:text-sm font-medium">Fitness</span></div>
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Exercise genetics</p>
                    </div>
                    <div className="border rounded p-2.5 sm:p-3">
                      <div className="flex items-center gap-1.5 sm:gap-2 mb-1"><Salad className="h-3 w-3" /><span className="text-xs sm:text-sm font-medium">Nutrition</span></div>
                      <p className="text-[10px] sm:text-xs text-muted-foreground">Dietary recommendations</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs sm:text-sm text-muted-foreground flex items-center gap-2">
                    <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4" />Complete DNA analysis to access insights
                  </div>
                )}
              </div>
            )}

            {activeTab === "rna" && (
              <div className="space-y-4 sm:space-y-6">
                {/* RNA intro banner */}
                <Alert className="border-[#0085FF] bg-[#0085FF]">
                  <FlaskConical className="h-6 w-6 sm:h-8 sm:w-8 !text-white !left-2" />
                  <AlertDescription className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
                    <div>
                      <span className="text-xs sm:text-sm font-medium text-white">RNA Analysis — Gene Expression Profiling</span>
                      <p className="text-[10px] sm:text-xs text-white/80 mt-0.5">
                        Upload an RNA-Seq count matrix to see which genes are active in your body right now.
                        {hasDnaResults && " Combined with your DNA data, this enables personalized medicine insights."}
                      </p>
                    </div>
                    <Button size="sm" className="text-xs shrink-0 bg-white hover:bg-white/90" style={{ color: '#0085FF' }} onClick={() => router.push("/dashboard/rna")}>
                      <Upload className="h-3 w-3 mr-1" />Upload RNA Data
                    </Button>
                  </AlertDescription>
                </Alert>

                {/* What you get grid */}
                <div className="grid gap-2 sm:gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="p-3 border border-transparent rounded-lg bg-white">
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className="h-6 w-6 rounded-full flex items-center justify-center" style={{ backgroundColor: '#0085FF' }}>
                        <Activity className="h-3 w-3 text-white" />
                      </div>
                      <p className="text-xs sm:text-sm font-medium">Gene Expression Profile</p>
                    </div>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">See which genes are over or underexpressed in your sample across ~20,000 genes.</p>
                  </div>
                  <div className="p-3 border border-transparent rounded-lg bg-white">
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className="h-6 w-6 rounded-full flex items-center justify-center" style={{ backgroundColor: '#0085FF' }}>
                        <Dna className="h-3 w-3 text-white" />
                      </div>
                      <p className="text-xs sm:text-sm font-medium">DNA + RNA Correlation</p>
                    </div>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">
                      {hasDnaResults
                        ? "Cross-reference your DNA variants with live expression data for deeper insights."
                        : "Upload DNA data first to unlock DNA + RNA correlation analysis."}
                    </p>
                  </div>
                  <div className="p-3 border border-transparent rounded-lg bg-white">
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className="h-6 w-6 rounded-full flex items-center justify-center" style={{ backgroundColor: '#0085FF' }}>
                        <TrendingUp className="h-3 w-3 text-white" />
                      </div>
                      <p className="text-xs sm:text-sm font-medium">Expression Timeline</p>
                    </div>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">Track changes in gene expression over time by uploading multiple RNA snapshots.</p>
                  </div>
                  <div className="p-3 border border-transparent rounded-lg bg-white">
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className="h-6 w-6 rounded-full flex items-center justify-center" style={{ backgroundColor: '#0085FF' }}>
                        <Heart className="h-3 w-3 text-white" />
                      </div>
                      <p className="text-xs sm:text-sm font-medium">Transcriptomic Health Signals</p>
                    </div>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">Detect inflammatory, immune, and stress response gene expression patterns.</p>
                  </div>
                  <div className="p-3 border border-transparent rounded-lg bg-white">
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className="h-6 w-6 rounded-full flex items-center justify-center" style={{ backgroundColor: '#0085FF' }}>
                        <FlaskConical className="h-3 w-3 text-white" />
                      </div>
                      <p className="text-xs sm:text-sm font-medium">Pathway Enrichment</p>
                    </div>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">Identify which biological pathways — metabolism, immunity, repair — are most active.</p>
                  </div>
                  <div className="p-3 border border-transparent rounded-lg bg-white">
                    <div className="flex items-center gap-2 mb-1.5">
                      <div className="h-6 w-6 rounded-full flex items-center justify-center" style={{ backgroundColor: '#0085FF' }}>
                        <Salad className="h-3 w-3 text-white" />
                      </div>
                      <p className="text-xs sm:text-sm font-medium">Personalized Medicine</p>
                    </div>
                    <p className="text-[10px] sm:text-xs text-muted-foreground">Drug response and treatment recommendations grounded in your actual gene activity.</p>
                  </div>
                </div>

                {/* Accepted file formats */}
                <Card>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                      <FileText className="h-3 w-3" style={{ color: '#0085FF' }} />Accepted RNA File Formats
                    </CardTitle>
                    <CardDescription className="text-xs">Upload any of the following from your RNA-Seq pipeline</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-2 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                      {[
                        { fmt: "Count Matrix (.tsv / .csv)", src: "DESeq2, edgeR, HTSeq" },
                        { fmt: "TPM / FPKM Table (.tsv)", src: "Salmon, Kallisto, STAR" },
                        { fmt: "Transcript-level (.sf)", src: "Salmon quant files" },
                        { fmt: "featureCounts output", src: "Subread featureCounts" },
                        { fmt: "RSEM results (.genes.results)", src: "RSEM pipeline" },
                        { fmt: "GEO Series Matrix (.txt)", src: "NCBI GEO datasets" },
                      ].map(({ fmt, src }) => (
                        <div key={fmt} className="flex items-start gap-2 p-2 border rounded bg-gray-50">
                          <CheckCircle className="h-3 w-3 text-green-500 mt-0.5 shrink-0" />
                          <div>
                            <p className="font-medium text-[11px]">{fmt}</p>
                            <p className="text-muted-foreground text-[10px]">{src}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" className="text-xs shrink-0 bg-purple-600 hover:bg-purple-700 text-white" onClick={() => router.push("/dashboard/rna")}>
                        <Upload className="h-3 w-3 mr-1" />Go to RNA Upload
                      </Button>
                      <Button size="sm" variant="outline" className="text-xs" onClick={() => router.push("/dashboard/rna-results")}>
                        View RNA Results
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
