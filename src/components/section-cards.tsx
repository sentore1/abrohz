"use client";

import { useState, useEffect } from "react";
import { Dna, Heart, Activity, Salad, Shield, Brain } from "lucide-react";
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

  useEffect(() => {
    const fetchDnaStats = async () => {
      try {
        const response = await fetch("/api/analyze-dna", {
          method: "GET",
          credentials: "include",
        });
        
        if (response.ok) {
          const data = await response.json();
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
              analysisStatus: "completed"
            });
          }
        }
      } catch (error) {
        console.error("Error fetching DNA stats:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDnaStats();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-1 w-full">
        {[...Array(8)].map((_, i) => (
          <Skeleton key={i} className="h-16" />
        ))}
      </div>
    )
  }
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-1 w-full">
      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Dna className="h-2.5 w-2.5" />
        <div>
          <div className="text-xs text-muted-foreground">Variants</div>
          <div className="text-xs font-semibold">{dnaStats.totalVariants}</div>
        </div>
      </div>
      
      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Heart className="h-2.5 w-2.5" />
        <div>
          <div className="text-xs text-muted-foreground">Health</div>
          <div className="text-xs font-semibold">{dnaStats.healthInsights}</div>
        </div>
      </div>
      
      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Activity className="h-2.5 w-2.5" />
        <div>
          <div className="text-xs text-muted-foreground">Fitness</div>
          <div className="text-xs font-semibold">{dnaStats.fitnessRecommendations}</div>
        </div>
      </div>
      
      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Salad className="h-2.5 w-2.5" />
        <div>
          <div className="text-xs text-muted-foreground">Nutrition</div>
          <div className="text-xs font-semibold">{dnaStats.nutritionAdvice}</div>
        </div>
      </div>
      
      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Shield className="h-2.5 w-2.5" />
        <div>
          <div className="text-xs text-muted-foreground">Drug Response</div>
          <div className="text-xs font-semibold">{dnaStats.drugResponse}</div>
        </div>
      </div>
      
      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Brain className="h-2.5 w-2.5" />
        <div>
          <div className="text-xs text-muted-foreground">Longevity</div>
          <div className="text-xs font-semibold">{dnaStats.longevity}</div>
        </div>
      </div>
      
      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Activity className="h-2.5 w-2.5" />
        <div>
          <div className="text-xs text-muted-foreground">Exercise</div>
          <div className="text-xs font-semibold">0</div>
        </div>
      </div>
      
      <div className="flex items-center gap-1 p-1.5 border rounded bg-white">
        <Brain className="h-2.5 w-2.5" />
        <div>
          <div className="text-xs text-muted-foreground">Environment</div>
          <div className="text-xs font-semibold">0</div>
        </div>
      </div>
    </div>
  )
}
