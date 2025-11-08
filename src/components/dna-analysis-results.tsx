"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import { Button } from "./ui/button";
import {
  Activity,
  Salad,
  Heart,
  Brain,
  Shield,
  Download,
  Loader2,
} from "lucide-react";
import AnimatedSpinner from "./animated-spinner";

type AnalysisResults = {
  health_insights?: {
    summary: string;
    risk_factors: string[];
    protective_factors: string[];
  };
  fitness_recommendations?: {
    summary: string;
    exercise_types: string[];
    recovery: string;
  };
  nutrition_advice?: {
    summary: string;
    recommended_foods: string[];
    foods_to_limit: string[];
    supplements: string[];
  };
  // New format support - rsID based results
  [key: string]: any;
};

type GeneticVariant = {
  insight: string;
  genotype: string;
};

type ProcessedResults = {
  health_insights: {
    summary: string;
    risk_factors: string[];
    protective_factors: string[];
  };
  fitness_recommendations: {
    summary: string;
    exercise_types: string[];
    recovery: string;
  };
  nutrition_advice: {
    summary: string;
    recommended_foods: string[];
    foods_to_limit: string[];
    supplements: string[];
  };
};

export default function DnaAnalysisResults() {
  const [results, setResults] = useState<AnalysisResults | null>(null);
  const [processedResults, setProcessedResults] =
    useState<ProcessedResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  // Function to process the new nested format into structured format
  const processNestedGeneticResults = (rawResults: any): ProcessedResults => {
    const healthInsights: string[] = [];
    const riskFactors: string[] = [];
    const protectiveFactors: string[] = [];
    const fitnessRecommendations: string[] = [];
    const nutritionAdvice: string[] = [];
    const supplements: string[] = [];

    // Process health insights
    if (
      rawResults.health_insights &&
      typeof rawResults.health_insights === "object"
    ) {
      Object.entries(rawResults.health_insights).forEach(
        ([rsId, variant]: [string, any]) => {
          if (variant && typeof variant === "object" && variant.insight) {
            const insight = variant.insight as string;
            const genotype = variant.genotype as string;
            const lowerInsight = insight.toLowerCase();

            if (
              lowerInsight.includes("risk") ||
              lowerInsight.includes("increase") ||
              lowerInsight.includes("susceptible")
            ) {
              riskFactors.push(`${rsId} (${genotype}): ${insight}`);
            } else if (
              lowerInsight.includes("protect") ||
              lowerInsight.includes("decrease") ||
              lowerInsight.includes("lower") ||
              lowerInsight.includes("robust")
            ) {
              protectiveFactors.push(`${rsId} (${genotype}): ${insight}`);
            } else {
              healthInsights.push(`${rsId} (${genotype}): ${insight}`);
            }
          }
        },
      );
    }

    // Process nutrition advice
    if (
      rawResults.nutrition_advice &&
      typeof rawResults.nutrition_advice === "object"
    ) {
      Object.entries(rawResults.nutrition_advice).forEach(
        ([rsId, variant]: [string, any]) => {
          if (variant && typeof variant === "object") {
            const advice = variant.advice || variant.insight || "";
            const genotype = variant.genotype as string;
            if (advice) {
              nutritionAdvice.push(`${rsId} (${genotype}): ${advice}`);
            }
          }
        },
      );
    }

    // Process fitness recommendations
    if (
      rawResults.fitness_recommendations &&
      typeof rawResults.fitness_recommendations === "object"
    ) {
      Object.entries(rawResults.fitness_recommendations).forEach(
        ([rsId, variant]: [string, any]) => {
          if (variant && typeof variant === "object") {
            const recommendation =
              variant.recommendation || variant.insight || "";
            const genotype = variant.genotype as string;
            if (recommendation) {
              fitnessRecommendations.push(
                `${rsId} (${genotype}): ${recommendation}`,
              );
            }
          }
        },
      );
    }

    const totalVariants =
      Object.keys(rawResults.health_insights || {}).length +
      Object.keys(rawResults.nutrition_advice || {}).length +
      Object.keys(rawResults.fitness_recommendations || {}).length;

    return {
      health_insights: {
        summary: `Based on your genetic analysis, we found ${totalVariants} genetic variants with insights. Here are the key findings from your DNA analysis.`,
        risk_factors: riskFactors,
        protective_factors: protectiveFactors.concat(healthInsights),
      },
      fitness_recommendations: {
        summary:
          fitnessRecommendations.length > 0
            ? "Your genetic profile provides insights into your fitness and exercise response."
            : "No specific fitness recommendations found in your genetic profile.",
        exercise_types: fitnessRecommendations,
        recovery:
          "Recovery recommendations will be based on your specific genetic markers.",
      },
      nutrition_advice: {
        summary:
          nutritionAdvice.length > 0
            ? "Your genetic profile provides insights into your nutritional needs and metabolism."
            : "No specific nutritional insights found in your genetic profile.",
        recommended_foods: nutritionAdvice,
        foods_to_limit: [],
        supplements: supplements,
      },
    };
  };

  useEffect(() => {
    async function fetchResults() {
      setLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/analyze-dna", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include", // Include cookies for authentication
        });

        if (!response.ok) {
          if (response.status === 404) {
            setError(
              "No DNA analysis results found. Please upload your DNA data first.",
            );
            return;
          }
          if (response.status === 401) {
            setError("Authentication required. Please sign in again.");
            return;
          }
          const errorData = await response.json().catch(() => ({}));
          throw new Error(
            errorData.error || "Failed to fetch analysis results",
          );
        }

        const data = await response.json();
        console.log("Fetched DNA results:", data);

        if (data.results && typeof data.results === "object") {
          const hasAnyContent = Object.keys(data.results).length > 0;

          if (hasAnyContent) {
            setResults(data.results);

            // Check if this is the new nested format with sections
            if (
              data.results.health_insights ||
              data.results.nutrition_advice ||
              data.results.fitness_recommendations
            ) {
              // New nested format - process the genetic results
              const processed = processNestedGeneticResults(data.results);
              setProcessedResults(processed);
            } else {
              // Check if this is the old rsID-based format
              const firstKey = Object.keys(data.results)[0];
              const firstValue = data.results[firstKey];

              if (
                firstValue &&
                typeof firstValue === "object" &&
                "insight" in firstValue &&
                "genotype" in firstValue
              ) {
                // Old rsID format - use existing processing (keeping for backward compatibility)
                setProcessedResults(null);
              } else {
                // Very old format - use as is
                setProcessedResults(null);
              }
            }
          } else {
            setError(
              "Analysis results are empty. Please try re-uploading your DNA data.",
            );
          }
        } else {
          setError("No analysis results available yet.");
        }
      } catch (error) {
        console.error("Error fetching DNA analysis results:", error);
        setError(
          error instanceof Error
            ? error.message
            : "Failed to load analysis results. Please try again later.",
        );
      } finally {
        setLoading(false);
      }
    }

    fetchResults();
  }, []);

  const downloadPdf = async () => {
    if (!results) {
      alert("No results available to download");
      return;
    }

    setDownloadingPdf(true);

    try {
      // Import jsPDF dynamically to avoid SSR issues
      const jsPDF = (await import("jspdf")).default;
      const pdf = new jsPDF();

      // Add title
      pdf.setFontSize(20);
      pdf.text("DNA Analysis Results", 20, 30);

      // Add generation info
      pdf.setFontSize(12);
      pdf.text(`Generated: ${new Date().toLocaleDateString()}`, 20, 50);
      pdf.text(`Report Type: DNA Analysis Results`, 20, 60);

      let yPosition = 80;

      // Use processed results if available, otherwise fall back to original format
      const dataToUse = processedResults || results;

      // Add results sections
      const sections = [
        {
          title: "Health Insights",
          data: dataToUse.health_insights
            ? [
                `Summary: ${dataToUse.health_insights.summary || "No summary available"}`,
                `Risk Factors: ${dataToUse.health_insights.risk_factors?.join(", ") || "None identified"}`,
                `Protective Factors: ${dataToUse.health_insights.protective_factors?.join(", ") || "None identified"}`,
              ].join("\n\n")
            : "No health insights available",
        },
        {
          title: "Fitness Recommendations",
          data: dataToUse.fitness_recommendations
            ? [
                `Summary: ${dataToUse.fitness_recommendations.summary || "No summary available"}`,
                `Exercise Types: ${dataToUse.fitness_recommendations.exercise_types?.join(", ") || "None specified"}`,
                `Recovery: ${dataToUse.fitness_recommendations.recovery || "No recovery information"}`,
              ].join("\n\n")
            : "No fitness recommendations available",
        },
        {
          title: "Nutrition Advice",
          data: dataToUse.nutrition_advice
            ? [
                `Summary: ${dataToUse.nutrition_advice.summary || "No summary available"}`,
                `Recommended Foods: ${dataToUse.nutrition_advice.recommended_foods?.join(", ") || "None specified"}`,
                `Foods to Limit: ${dataToUse.nutrition_advice.foods_to_limit?.join(", ") || "None specified"}`,
                `Supplements: ${dataToUse.nutrition_advice.supplements?.join(", ") || "None recommended"}`,
              ].join("\n\n")
            : "No nutrition advice available",
        },
      ];

      sections.forEach((section) => {
        // Check if we need a new page
        if (yPosition > 250) {
          pdf.addPage();
          yPosition = 20;
        }

        pdf.setFontSize(14);
        pdf.text(section.title, 20, yPosition);
        yPosition += 10;

        pdf.setFontSize(10);
        const lines = pdf.splitTextToSize(section.data, 170);
        pdf.text(lines, 20, yPosition);
        yPosition += lines.length * 5 + 15;
      });

      // Download the PDF
      pdf.save(
        `dna-analysis-results-${new Date().toISOString().split("T")[0]}.pdf`,
      );
    } catch (error) {
      console.error("Error downloading results:", error);

      // Fallback to JSON download if PDF fails
      try {
        const reportData = {
          generated_at: new Date().toISOString(),
          report_type: "DNA Analysis Results",
          data: results,
        };

        const dataStr = JSON.stringify(reportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(dataBlob);

        const link = document.createElement("a");
        link.href = url;
        link.download = `dna-analysis-results-${new Date().toISOString().split("T")[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);
        alert("PDF generation failed, downloaded as JSON instead.");
      } catch (fallbackError) {
        alert("Failed to download results. Please try again.");
      }
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            DNA Analysis Results
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center items-center py-12">
          <AnimatedSpinner 
            placeholder="Loading DNA results..."
            message="Analyzing genetic data..."
          />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            DNA Analysis Results
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center items-center py-12">
          <div className="text-center">
            <p className="text-red-500 mb-2">{error}</p>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!results) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-blue-600" />
            DNA Analysis Results
          </CardTitle>
        </CardHeader>
        <CardContent className="flex justify-center items-center py-12">
          <div className="text-center">
            <p className="text-gray-500 mb-2">
              No analysis results available yet.
            </p>
            <Button variant="outline" onClick={() => window.location.reload()}>
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Use processed results if available, otherwise fall back to original format
  const displayResults = processedResults || results;

  return (
    <Card className="shadow-lg border-2 border-primary/10">
      <CardHeader className="flex flex-row items-center justify-between bg-gradient-to-r from-blue-50 to-green-50">
        <div>
          <CardTitle className="flex items-center gap-2 text-xl">
            <Activity className="h-6 w-6 text-blue-600" />
            DNA Analysis Results
          </CardTitle>
          <p className="text-sm text-muted-foreground mt-1">
            Personalized insights from your genetic data
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="flex items-center gap-2 bg-white hover:bg-gray-50"
          onClick={downloadPdf}
          disabled={downloadingPdf}
        >
          {downloadingPdf ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Generating...</span>
            </>
          ) : (
            <>
              <Download className="h-4 w-4" />
              <span>Download PDF</span>
            </>
          )}
        </Button>
      </CardHeader>
      <CardContent className="p-6">
        <Tabs defaultValue="health" className="w-full">
          <TabsList className="grid w-full grid-cols-2 lg:grid-cols-6 mb-6 h-auto">
            <TabsTrigger
              value="health"
              className="flex items-center gap-2 text-xs font-medium"
            >
              <Heart className="h-4 w-4" />
              <span>Health</span>
            </TabsTrigger>
            <TabsTrigger
              value="fitness"
              className="flex items-center gap-2 text-xs font-medium"
            >
              <Activity className="h-4 w-4" />
              <span>Fitness</span>
            </TabsTrigger>
            <TabsTrigger
              value="nutrition"
              className="flex items-center gap-2 text-xs font-medium"
            >
              <Salad className="h-4 w-4" />
              <span>Nutrition</span>
            </TabsTrigger>
            <TabsTrigger
              value="drug-response"
              className="flex items-center gap-2 text-xs font-medium"
            >
              <Shield className="h-4 w-4" />
              <span>Drugs</span>
            </TabsTrigger>
            <TabsTrigger
              value="reproductive"
              className="flex items-center gap-2 text-xs font-medium"
            >
              <Heart className="h-4 w-4" />
              <span>Reproductive</span>
            </TabsTrigger>
            <TabsTrigger
              value="longevity"
              className="flex items-center gap-2 text-xs font-medium"
            >
              <Brain className="h-4 w-4" />
              <span>Longevity</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="health" className="space-y-6">
            <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
              <div className="flex items-center gap-2 mb-3">
                <Heart className="h-5 w-5 text-blue-600" />
                <h3 className="font-semibold text-lg text-blue-900">
                  Health Summary
                </h3>
              </div>
              <p className="text-gray-700 leading-relaxed">
                {displayResults.health_insights?.summary ||
                  "No health insights available yet."}
              </p>
            </div>
          </TabsContent>

          <TabsContent value="fitness" className="space-y-6">
            <div className="p-6 bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl border border-green-100">
              <div className="flex items-center gap-2 mb-3">
                <Activity className="h-5 w-5 text-green-600" />
                <h3 className="font-semibold text-lg text-green-900">
                  Fitness Summary
                </h3>
              </div>
              <p className="text-gray-700 leading-relaxed">
                {displayResults.fitness_recommendations?.summary ||
                  "No fitness recommendations available yet."}
              </p>
            </div>
          </TabsContent>

          <TabsContent value="nutrition" className="space-y-6">
            <div className="p-6 bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-100">
              <div className="flex items-center gap-2 mb-3">
                <Salad className="h-5 w-5 text-amber-600" />
                <h3 className="font-semibold text-lg text-amber-900">
                  Nutrition Summary
                </h3>
              </div>
              <p className="text-gray-700 leading-relaxed">
                {displayResults.nutrition_advice?.summary ||
                  "No nutrition advice available yet."}
              </p>
            </div>
          </TabsContent>

          <TabsContent value="drug-response" className="space-y-6">
            <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-100">
              <div className="flex items-center gap-2 mb-3">
                <Shield className="h-5 w-5 text-blue-600" />
                <h3 className="font-semibold text-lg text-blue-900">
                  Drug Response Summary
                </h3>
              </div>
              <p className="text-gray-700 leading-relaxed">
                {results?.drug_response
                  ? "Your genetic profile provides insights into how you may respond to various medications."
                  : "Drug response analysis coming soon."}
              </p>
            </div>
          </TabsContent>

          <TabsContent value="reproductive" className="space-y-6">
            <div className="p-6 bg-gradient-to-r from-pink-50 to-rose-50 rounded-xl border border-pink-100">
              <div className="flex items-center gap-2 mb-3">
                <Heart className="h-5 w-5 text-pink-600" />
                <h3 className="font-semibold text-lg text-pink-900">
                  Reproductive Health Summary
                </h3>
              </div>
              <p className="text-gray-700 leading-relaxed">
                {results?.reproductive_health
                  ? "Your genetic profile provides insights into reproductive health factors."
                  : "Reproductive health analysis coming soon."}
              </p>
            </div>
          </TabsContent>

          <TabsContent value="longevity" className="space-y-6">
            <div className="p-6 bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl border border-purple-100">
              <div className="flex items-center gap-2 mb-3">
                <Brain className="h-5 w-5 text-purple-600" />
                <h3 className="font-semibold text-lg text-purple-900">
                  Longevity & Aging Summary
                </h3>
              </div>
              <p className="text-gray-700 leading-relaxed">
                {results?.longevity_aging
                  ? "Your genetic profile provides insights into aging and longevity factors."
                  : "Longevity analysis coming soon."}
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
