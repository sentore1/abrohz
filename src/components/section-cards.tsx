"use client";

import { useState, useEffect } from "react";
import { Dna, Heart, Activity, Salad, Shield, Brain, FlaskConical } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function SectionCards() {
  const [loading, setLoading] = useState(true);
  const [dnaStats, setDnaStats] = useState({
    totalVariants: 0,
    healthInsights: 0,
    fitnessRecommendations: 0,
    nutritionAdvice: 0,
    drugResponse: 0,
    longevity: 0,
    analysisStatus: "pending"
  });
  const [rnaStats, setRnaStats] = useState({
    totalGenes: 0,
    upregulated: 0,
    downregulated: 0,
    analysisStatus: "pending",
  });

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch DNA stats
        const dnaResponse = await fetch("/api/analyze-dna", {
          method: "GET",
          credentials: "include",
        });
        if (dnaResponse.ok) {
          const data = await dnaResponse.json();
          if (data.results && data.status === "completed") {
            const results = data.results;
            setDnaStats({
              totalVariants:
                Object.keys(results.health_insights || {}).length +
                Object.keys(results.fitness_recommendations || {}).length +
                Object.keys(results.nutrition_advice || {}).length +
                Object.keys(results.drug_response || {}).length +
                Object.keys(results.longevity_aging || {}).length,
              healthInsights: Object.keys(results.health_insights || {}).length,
              fitnessRecommendations: Object.keys(results.fitness_recommendations || {}).length,
              nutritionAdvice: Object.keys(results.nutrition_advice || {}).length,
              drugResponse: Object.keys(results.drug_response || {}).length,
              longevity: Object.keys(results.longevity_aging || {}).length,
              analysisStatus: "completed",
            });
          }
        }

        // Fetch RNA stats
        const rnaResponse = await fetch("/api/rna-analysis", {
          method: "GET",
          credentials: "include",
        });
        if (rnaResponse.ok) {
          const rnaData = await rnaResponse.json();
          if (rnaData.status === "completed" && rnaData.summary) {
            setRnaStats({
              totalGenes:   rnaData.summary.total_genes   || 0,
              upregulated:  rnaData.summary.upregulated   || 0,
              downregulated:rnaData.summary.downregulated || 0,
              analysisStatus: "completed",
            });
          }
        }
      } catch (error) {
        console.error("Error fetching stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11 gap-1 w-full">
        {[...Array(11)].map((_, i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11 gap-1 w-full">
      {/* ── DNA stats ── */}
      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Dna className="h-2.5 w-2.5 shrink-0" />
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">Variants</div>
          <div className="text-xs font-semibold">{dnaStats.totalVariants}</div>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Heart className="h-2.5 w-2.5 shrink-0" />
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">Health</div>
          <div className="text-xs font-semibold">{dnaStats.healthInsights}</div>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Activity className="h-2.5 w-2.5 shrink-0" />
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">Fitness</div>
          <div className="text-xs font-semibold">{dnaStats.fitnessRecommendations}</div>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Salad className="h-2.5 w-2.5 shrink-0" />
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">Nutrition</div>
          <div className="text-xs font-semibold">{dnaStats.nutritionAdvice}</div>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Shield className="h-2.5 w-2.5 shrink-0" />
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">Drug Resp.</div>
          <div className="text-xs font-semibold">{dnaStats.drugResponse}</div>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Brain className="h-2.5 w-2.5 shrink-0" />
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">Longevity</div>
          <div className="text-xs font-semibold">{dnaStats.longevity}</div>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Activity className="h-2.5 w-2.5 shrink-0" />
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">Exercise</div>
          <div className="text-xs font-semibold">0</div>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Brain className="h-2.5 w-2.5 shrink-0" />
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground">Environ.</div>
          <div className="text-xs font-semibold">0</div>
        </div>
      </div>

      {/* ── Divider cell ── */}
      <div className="hidden lg:flex items-center justify-center p-1.5">
        <div className="h-full w-px bg-purple-200" />
      </div>

      {/* ── RNA stats ── */}
      <div className="flex items-center gap-1 p-1.5 border border-purple-200 rounded bg-purple-50">
        <FlaskConical className="h-2.5 w-2.5 shrink-0 text-purple-600" />
        <div className="min-w-0">
          <div className="text-xs text-purple-500">RNA Genes</div>
          <div className="text-xs font-semibold text-purple-900">
            {rnaStats.analysisStatus === "completed"
              ? rnaStats.totalGenes.toLocaleString()
              : " "}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1.5 border border-purple-200 rounded bg-purple-50">
        <Activity className="h-2.5 w-2.5 shrink-0 text-purple-600" />
        <div className="min-w-0">
          <div className="text-xs text-purple-500">Up / Down</div>
          <div className="text-xs font-semibold text-purple-900">
            {rnaStats.analysisStatus === "completed"
              ? `${rnaStats.upregulated} / ${rnaStats.downregulated}`
              : " "}
          </div>
        </div>
      </div>
    </div>
  );
}
