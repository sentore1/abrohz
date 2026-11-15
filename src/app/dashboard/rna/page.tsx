"use client";

import { useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, FileText, ArrowRight, Dna, TrendingUp, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import RnaUpload from "@/components/rna-upload";
import { createClient } from "@/lib/supabase/client";

export default function RnaPage() {
  const router  = useRouter();
  const [uploadDone, setUploadDone] = useState(false);
  const [canUpload, setCanUpload]   = useState(true);

  // Check feature access
  useEffect(() => {
    const checkAccess = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Check subscription plan
        const { data: sub } = await supabase
          .from("subscriptions")
          .select("plan_name")
          .eq("user_id", user.id)
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        // Superadmin gets access always
        if (user.email === "abdousentore@gmail.com") {
          setCanUpload(true);
          return;
        }

        // Premium and Enterprise have rna_upload
        const plan = sub?.plan_name;
        setCanUpload(plan === "Premium" || plan === "Enterprise");
      } catch {
        // Default to true if check fails — let API handle the real gate
        setCanUpload(true);
      }
    };
    checkAccess();
  }, []);

  const handleUploadSuccess = useCallback(() => {
    setUploadDone(true);
  }, []);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: '#9381FF' }}>
            <FlaskConical className="h-4 w-4 text-white" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-semibold">RNA Analysis</h1>
            <p className="text-xs text-muted-foreground">
              Gene expression profiling · Transcriptomics
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            className="text-xs"
            onClick={() => router.push("/dashboard/rna-results")}
          >
            <FileText className="h-3 w-3 mr-1" />
            View Results
          </Button>
          <Badge className="text-xs bg-purple-600 hover:bg-purple-700 cursor-default">
            New Feature
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Upload panel — takes 2/3 width on large screens */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardContent className="pt-6">
              <RnaUpload onUploadSuccess={handleUploadSuccess} canUpload={canUpload} />
            </CardContent>
          </Card>

          {/* Post-upload CTA */}
          {uploadDone && (
            <Card className="border-green-200 bg-green-50">
              <CardContent className="pt-4 pb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-green-800">
                    RNA analysis complete!
                  </p>
                  <p className="text-xs text-green-600">
                    View your gene expression results and pathway insights.
                  </p>
                </div>
                <Button
                  size="sm"
                  className="text-xs bg-green-600 hover:bg-green-700 shrink-0"
                  onClick={() => router.push("/dashboard/rna-results")}
                >
                  View Results
                  <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Info sidebar — 1/3 width */}
        <div className="space-y-4">
          {/* What you get */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                <Dna className="h-3.5 w-3.5 text-purple-600" />
                What you get
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  icon: <TrendingUp className="h-3.5 w-3.5 text-orange-500" />,
                  title: "Expression Profile",
                  desc: "Over- and underexpressed genes across your sample",
                },
                {
                  icon: <Layers className="h-3.5 w-3.5 text-purple-500" />,
                  title: "Pathway Enrichment",
                  desc: "Which biological pathways are most active",
                },
                {
                  icon: <Dna className="h-3.5 w-3.5 text-indigo-500" />,
                  title: "DNA × RNA Correlation",
                  desc: "Variants whose genes are also altered in expression",
                },
                {
                  icon: <FlaskConical className="h-3.5 w-3.5 text-green-500" />,
                  title: "AI Health Insights",
                  desc: "Transcriptomic health signals interpreted by AI",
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

          {/* How to get RNA data */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-xs sm:text-sm">How to get RNA data</CardTitle>
              <CardDescription className="text-xs">
                Options for obtaining your RNA-Seq file
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  step: "1",
                  title: "Clinical lab",
                  desc: "Ask your clinician for an RNA-Seq panel. Many cancer centers offer this.",
                },
                {
                  step: "2",
                  title: "Research lab",
                  desc: "If you're in a research study, request your expression count matrix.",
                },
                {
                  step: "3",
                  title: "Public datasets",
                  desc: "Download a GEO Series Matrix from NCBI GEO for reference comparison.",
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
        </div>
      </div>
    </div>
  );
}
