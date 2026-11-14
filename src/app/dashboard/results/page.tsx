"use client";

import { useState, useEffect } from "react";

import { createClient } from "@/lib/supabase/client";
import { FeatureGate } from "@/components/feature-gate";
import { useRouter } from "next/navigation";
import { ResultsSkeleton } from "@/components/results-skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Activity,
  Salad,
  Heart,
  Brain,
  Shield,
  Dna,
  Download,
  CopyIcon,
  Upload,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import CdssAlerts from "@/components/cdss-alerts";
import TherapyMatches from "@/components/therapy-matches";
import MedicationDdiPanel from "@/components/medication-ddi-panel";
import AncestryContext from "@/components/ancestry-context";
import AnimatedSpinner from "@/components/animated-spinner";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Kbd } from "@/components/ui/kbd";
import jsPDF from "jspdf";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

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

export default function DnaResults() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [hasDnaResults, setHasDnaResults] = useState(false);
  const [dnaData, setDnaData] = useState<any>(null);
  const [processedResults, setProcessedResults] =
    useState<ProcessedResults | null>(null);
  const [activeTab, setActiveTab] = useState("health");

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
      Object.keys(rawResults.fitness_recommendations || {}).length +
      Object.keys(rawResults.nutrition_advice || {}).length +
      Object.keys(rawResults.drug_response || {}).length +
      Object.keys(rawResults.reproductive_health || {}).length +
      Object.keys(rawResults.exercise_genomics || {}).length +
      Object.keys(rawResults.environmental_sensitivity || {}).length +
      Object.keys(rawResults.longevity_aging || {}).length +
      Object.keys(rawResults.food_sensitivities || {}).length;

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

  const downloadPDF = async () => {
    if (!dnaData?.results) {
      alert("No DNA analysis results available to download");
      return;
    }

    setLoading(true);
    try {
      console.log("Starting PDF generation with data:", dnaData);

      // Create PDF using jsPDF
      const pdf = new jsPDF();
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();

      // Add logo/header section
      pdf.setFillColor(255, 255, 255); // White background
      pdf.rect(0, 0, pageWidth, 40, "F");

      // Add company logo
      try {
        const logoImg = new Image();
        logoImg.src = '/logo.png';
        await new Promise((resolve, reject) => {
          logoImg.onload = resolve;
          logoImg.onerror = reject;
        });
        // Add smaller logo to PDF with proper aspect ratio
        pdf.addImage(logoImg, 'PNG', 20, 12, 20, 12);
      } catch (error) {
        console.error('Error loading logo:', error);
      }

      // Add company title (aligned with logo) - darker color
      pdf.setTextColor(30, 30, 30); // Dark gray/black text
      pdf.setFontSize(16);
      pdf.setFont("helvetica", "bold");
      pdf.text("4-dna.com - DNA Insights", 50, 18);

      // Add subtitle
      pdf.setFontSize(10);
      pdf.setFont("helvetica", "normal");
      pdf.setTextColor(120, 120, 120); // Gray text
      pdf.text("Personalized Genetic Analysis Report", 50, 26);

      // Reset text color
      pdf.setTextColor(0, 0, 0);

      // Add user info section on the RIGHT side
      pdf.setFontSize(10);
      pdf.setFont("helvetica", "bold");
      pdf.text("Report Information", pageWidth - 80, 18);

      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
      pdf.text(`User: ${user?.email || "User"}`, pageWidth - 80, 25);
      pdf.text(`Report Generated: ${new Date().toLocaleDateString()}`, pageWidth - 80, 31);
      pdf.text(
        `Analysis Completed: ${dnaData?.created_at ? new Date(dnaData.created_at).toLocaleDateString() : "N/A"}`,
        pageWidth - 80,
        37,
      );

      // Add variant count below the header
      const rawResults = dnaData?.results;
      const totalVariants = rawResults
        ? Object.keys(rawResults.health_insights || {}).length +
          Object.keys(rawResults.fitness_recommendations || {}).length +
          Object.keys(rawResults.nutrition_advice || {}).length +
          Object.keys(rawResults.drug_response || {}).length +
          Object.keys(rawResults.reproductive_health || {}).length +
          Object.keys(rawResults.exercise_genomics || {}).length +
          Object.keys(rawResults.environmental_sensitivity || {}).length +
          Object.keys(rawResults.longevity_aging || {}).length +
          Object.keys(rawResults.food_sensitivities || {}).length
        : 0;

      pdf.setFontSize(9);
      pdf.setFont("helvetica", "normal");
      pdf.text(`Total Variants Analyzed: ${totalVariants}`, pageWidth - 80, 43);

      let yPosition = 55;

      // Use processed results if available, otherwise fall back to original format
      const dataToUse = processedResults || dnaData.results;
      console.log("Processing results for PDF:", dataToUse);

      // Helper function to create section data from raw genetic results
      const createGeneticSectionData = (
        sectionData: any,
        sectionName: string,
      ) => {
        if (!sectionData || typeof sectionData !== "object") {
          return `No ${sectionName.toLowerCase()} analysis available yet.`;
        }

        const variants = Object.entries(sectionData)
          .map(([rsId, variant]: [string, any]) => {
            if (variant && typeof variant === "object") {
              const insight =
                variant.insight ||
                variant.advice ||
                variant.recommendation ||
                variant.response ||
                variant.effect ||
                variant.performance ||
                variant.sensitivity ||
                variant.aging_factor ||
                "";
              const genotype = variant.genotype || "Unknown";
              if (insight) {
                return `${rsId} (${genotype}): ${insight}`;
              }
            }
            return null;
          })
          .filter(Boolean);

        if (variants.length === 0) {
          return `No ${sectionName.toLowerCase()} variants found in your genetic profile.`;
        }

        return `Found ${variants.length} genetic variants related to ${sectionName.toLowerCase()}:\n\n${variants.join("\n\n")}`;
      };

      // Add results sections with real data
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
        {
          title: "Drug Response (Pharmacogenomics)",
          data: createGeneticSectionData(
            rawResults?.drug_response,
            "Drug Response",
          ),
        },
        {
          title: "Reproductive Health",
          data: createGeneticSectionData(
            rawResults?.reproductive_health,
            "Reproductive Health",
          ),
        },
        {
          title: "Exercise Genomics",
          data: createGeneticSectionData(
            rawResults?.exercise_genomics,
            "Exercise Genomics",
          ),
        },
        {
          title: "Environmental Sensitivity",
          data: createGeneticSectionData(
            rawResults?.environmental_sensitivity,
            "Environmental Sensitivity",
          ),
        },
        {
          title: "Longevity & Aging Profile",
          data: createGeneticSectionData(
            rawResults?.longevity_aging,
            "Longevity & Aging",
          ),
        },
        {
          title: "Food Sensitivities & Intolerances",
          data: createGeneticSectionData(
            rawResults?.food_sensitivities,
            "Food Sensitivities",
          ),
        },
      ];

      // Add genetic variants section
      if (rawResults) {
        const allVariants: Array<{
          rsId: string;
          genotype: string;
          insight: string;
          category: string;
        }> = [];

        // Helper function to process genetic sections
        const processGeneticSection = (
          sectionName: string,
          sectionData: any,
          categoryName: string,
        ) => {
          if (sectionData && typeof sectionData === "object") {
            Object.entries(sectionData).forEach(
              ([rsId, variant]: [string, any]) => {
                if (variant && typeof variant === "object") {
                  const insight =
                    variant.insight ||
                    variant.advice ||
                    variant.recommendation ||
                    variant.response ||
                    variant.effect ||
                    variant.performance ||
                    variant.sensitivity ||
                    variant.aging_factor ||
                    "";
                  if (insight) {
                    allVariants.push({
                      rsId,
                      genotype: variant.genotype || "Unknown",
                      insight,
                      category: categoryName,
                    });
                  }
                }
              },
            );
          }
        };

        // Process all genetic analysis sections
        processGeneticSection(
          "health_insights",
          rawResults.health_insights,
          "Health",
        );
        processGeneticSection(
          "fitness_recommendations",
          rawResults.fitness_recommendations,
          "Fitness",
        );
        processGeneticSection(
          "nutrition_advice",
          rawResults.nutrition_advice,
          "Nutrition",
        );
        processGeneticSection(
          "drug_response",
          rawResults.drug_response,
          "Drug Response",
        );
        processGeneticSection(
          "reproductive_health",
          rawResults.reproductive_health,
          "Reproductive Health",
        );
        processGeneticSection(
          "exercise_genomics",
          rawResults.exercise_genomics,
          "Exercise Genomics",
        );
        processGeneticSection(
          "environmental_sensitivity",
          rawResults.environmental_sensitivity,
          "Environmental",
        );
        processGeneticSection(
          "longevity_aging",
          rawResults.longevity_aging,
          "Longevity & Aging",
        );
        processGeneticSection(
          "food_sensitivities",
          rawResults.food_sensitivities,
          "Food Sensitivities",
        );

        if (allVariants.length > 0) {
          sections.push({
            title: "Genetic Variants Analysis",
            data:
              `Found ${allVariants.length} genetic variants with actionable insights:\n\n` +
              allVariants
                .map(
                  (variant) =>
                    `${variant.rsId} (${variant.genotype}) - ${variant.category}: ${variant.insight}`,
                )
                .join("\n\n"),
          });
        }
      }

      // Add trait analysis section
      const traitInsights: Array<{
        trait: string;
        description: string;
        source: string;
      }> = [];

      if (dataToUse?.health_insights?.protective_factors) {
        dataToUse.health_insights.protective_factors.forEach(
          (factor: string) => {
            if (
              factor.toLowerCase().includes("metabolism") ||
              factor.toLowerCase().includes("response") ||
              factor.toLowerCase().includes("sensitivity")
            ) {
              traitInsights.push({
                trait: "Metabolic Response",
                description: factor,
                source: "Health Analysis",
              });
            }
          },
        );
      }

      if (dataToUse?.fitness_recommendations?.exercise_types) {
        dataToUse.fitness_recommendations.exercise_types.forEach(
          (exercise: string) => {
            if (
              exercise.toLowerCase().includes("endurance") ||
              exercise.toLowerCase().includes("strength") ||
              exercise.toLowerCase().includes("recovery")
            ) {
              traitInsights.push({
                trait: "Athletic Performance",
                description: exercise,
                source: "Fitness Analysis",
              });
            }
          },
        );
      }

      if (dataToUse?.nutrition_advice?.recommended_foods) {
        dataToUse.nutrition_advice.recommended_foods.forEach((food: string) => {
          if (
            food.toLowerCase().includes("caffeine") ||
            food.toLowerCase().includes("alcohol") ||
            food.toLowerCase().includes("lactose")
          ) {
            traitInsights.push({
              trait: "Dietary Sensitivity",
              description: food,
              source: "Nutrition Analysis",
            });
          }
        });
      }

      if (traitInsights.length > 0) {
        sections.push({
          title: "Personal Traits & Characteristics",
          data:
            `Based on your genetic analysis, we've identified ${traitInsights.length} trait-related insights:\n\n` +
            traitInsights
              .map(
                (trait) =>
                  `${trait.trait} (${trait.source}): ${trait.description}`,
              )
              .join("\n\n"),
        });
      }

      sections.forEach((section) => {
        console.log(`Adding section: ${section.title}`);

        // Check if we need a new page
        if (yPosition > 220) {
          pdf.addPage();
          yPosition = 20;
        }

        // Section title with background
        pdf.setFillColor(243, 244, 246); // Light gray background
        pdf.rect(15, yPosition - 5, pageWidth - 30, 15, "F");

        pdf.setFontSize(14);
        pdf.setFont("helvetica", "bold");
        pdf.text(section.title, 20, yPosition + 5);
        yPosition += 20;

        pdf.setFontSize(9);
        pdf.setFont("helvetica", "normal");
        const lines = pdf.splitTextToSize(section.data, 170);

        // Add lines with page break handling
        lines.forEach((line: string, index: number) => {
          if (yPosition > 270) {
            pdf.addPage();
            yPosition = 20;
          }
          pdf.text(line, 20, yPosition);
          yPosition += 4;
        });

        yPosition += 15; // Add spacing after section
      });

      // Check if we need space for signature section
      if (yPosition > pageHeight - 60) {
        pdf.addPage();
        yPosition = 20;
      }

      // Add signature section at the bottom of the current page
      yPosition = Math.max(yPosition, pageHeight - 50);

      pdf.setDrawColor(200, 200, 200);
      pdf.line(20, yPosition, pageWidth - 20, yPosition);

      yPosition += 10;
      pdf.setFontSize(10);
      pdf.setFont("helvetica", "italic");
      pdf.text(
        "This report was generated by DNA Insights™ - Advanced Genetic Analysis Platform",
        20,
        yPosition,
      );

      yPosition += 8;
      pdf.setFontSize(8);
      pdf.text(
        "Report ID: " + Math.random().toString(36).substr(2, 9).toUpperCase(),
        20,
        yPosition,
      );
      pdf.text(
        "Generated on: " + new Date().toLocaleString(),
        pageWidth - 80,
        yPosition,
      );

      yPosition += 8;
      pdf.setFont("helvetica", "bold");
      pdf.text("4-dna.com", 20, yPosition);
      pdf.setFont("helvetica", "normal");
      pdf.text("Certified Genetic Analysis Laboratory", 80, yPosition);

      // Download the PDF
      const fileName = `dna-analysis-results-${new Date().toISOString().split("T")[0]}.pdf`;
      console.log(`Saving PDF as: ${fileName}`);
      pdf.save(fileName);

      // Show success message
      alert("PDF with variants and traits downloaded successfully!");
    } catch (error) {
      console.error("Error generating PDF:", error);
      const errorMessage =
        error instanceof Error ? error.message : "An unexpected error occurred";
      alert(`Failed to generate PDF: ${errorMessage}. Please try again later.`);
    } finally {
      setLoading(false);
    }
  };

  // Check if user is logged in and fetch DNA results
  useEffect(() => {
    const checkUserAndFetchResults = async () => {
      try {
        // Use the API endpoint for consistency
        const response = await fetch("/api/analyze-dna", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        if (response.status === 401) {
          console.error("Authentication required");
          router.push("/sign-in");
          return;
        }

        if (response.status === 404) {
          console.log("No DNA analysis results found");
          setHasDnaResults(false);
          return;
        }

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          console.error("Error fetching DNA results:", errorData);
          setHasDnaResults(false);
          return;
        }

        const data = await response.json();
        console.log("Fetched DNA results via API:", data);

        // Get user info separately for display purposes
        const supabase = createClient();
        const { data: userData } = await supabase.auth.getUser();
        if (userData.user) {
          setUser(userData.user);
        }

        // Check if we have valid results
        if (data.results && data.status === "completed") {
          setDnaData({
            results: data.results,
            status: data.status,
            created_at: data.created_at,
            updated_at: data.updated_at,
          });

          // Check if this is the new nested format with sections
          if (
            data.results.health_insights ||
            data.results.nutrition_advice ||
            data.results.fitness_recommendations
          ) {
            // New nested format - process the genetic results
            const processed = processNestedGeneticResults(data.results);
            setProcessedResults(processed);
          }

          setHasDnaResults(true);
        } else {
          console.log("DNA analysis not completed yet, status:", data.status);
          setHasDnaResults(false);
        }
      } catch (err) {
        console.error("Unexpected error fetching DNA results:", err);
        setHasDnaResults(false);
      } finally {
        setInitialLoading(false);
      }
    };

    checkUserAndFetchResults();
  }, [router]);

  if (initialLoading) {
    return <ResultsSkeleton />
  }

  if (!hasDnaResults) {
    return (
      <div>
        <div className="space-y-1 mb-8">
          <h2 className="text-sm font-semibold tracking-tight flex items-center gap-3">
            <Dna className="h-6 w-6 text-primary" />
            DNA Results
          </h2>
          <p className="text-sm text-muted-foreground">
            Upload your DNA data to get started with personalized insights
          </p>
        </div>

        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Dna />
            </EmptyMedia>
            <EmptyTitle>No DNA Analysis Yet</EmptyTitle>
            <EmptyDescription>
              Upload your raw DNA file to unlock personalized genetic insights and detailed health recommendations.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button onClick={() => router.push("/dashboard")}>
              Upload DNA Data
            </Button>
          </EmptyContent>
        </Empty>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 md:space-y-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
            <div className="space-y-1">
              <h2 className="text-xs sm:text-sm font-medium">Your DNA Results</h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Explore your personalized genetic insights and recommendations
              </p>
            </div>
            {loading ? (
              <AnimatedSpinner 
                placeholder="Generating PDF..."
                message="Creating report..."
              />
            ) : (
              <FeatureGate feature="pdf_download">
                <Button
                  onClick={downloadPDF}
                  className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm w-full sm:w-auto"
                  size="sm"
                >
                  <Download className="h-3 w-3 sm:h-4 sm:w-4" />
                  Download PDF
                </Button>
              </FeatureGate>
            )}
          </div>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 sm:gap-4">
            <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Analysis Complete</span>
              </div>
              <div className="flex items-center gap-2">
                <Dna className="h-4 w-4" />
                <span>
                  {(() => {
                    const rawResults = dnaData?.results;
                    if (!rawResults) return "0 variants analyzed";

                    // Use batch_info for total (actual count from file)
                    const totalFromFile = rawResults.batch_info?.total_variants || 0;
                    
                    // Count significant variants kept after filtering
                    const totalVariants =
                      Object.keys(rawResults.health_insights || {}).length +
                      Object.keys(rawResults.fitness_recommendations || {})
                        .length +
                      Object.keys(rawResults.nutrition_advice || {}).length +
                      Object.keys(rawResults.drug_response || {}).length +
                      Object.keys(rawResults.reproductive_health || {}).length +
                      Object.keys(rawResults.exercise_genomics || {}).length +
                      Object.keys(rawResults.environmental_sensitivity || {})
                        .length +
                      Object.keys(rawResults.longevity_aging || {}).length +
                      Object.keys(rawResults.food_sensitivities || {}).length;

                    if (totalFromFile > 0) {
                      return `${totalFromFile.toLocaleString()} variants analyzed (${totalVariants.toLocaleString()} significant)`;
                    }
                    
                    return `${totalVariants} variants analyzed`;
                  })()}
                </span>
              </div>
              {dnaData?.created_at && (
                <span>
                  Analyzed on{" "}
                  {new Date(dnaData.created_at).toLocaleDateString()}
                </span>
              )}
            </div>
          </div>

          <Tabs value={activeTab} className="w-full">
            <div className="flex flex-col sm:flex-row flex-wrap gap-2 sm:gap-4">
              <ButtonGroup className="flex-wrap gap-1.5 sm:gap-2">
                <Button onMouseEnter={() => setActiveTab("health")} size="sm" variant={activeTab === "health" ? "default" : "outline"} className="text-[10px] sm:text-xs px-2 sm:px-3">Health</Button>
                <Button onMouseEnter={() => setActiveTab("fitness")} size="sm" variant={activeTab === "fitness" ? "default" : "outline"} className="text-[10px] sm:text-xs px-2 sm:px-3">Fitness</Button>
                <Button onMouseEnter={() => setActiveTab("nutrition")} size="sm" variant={activeTab === "nutrition" ? "default" : "outline"} className="text-[10px] sm:text-xs px-2 sm:px-3">Nutrition</Button>
                <Button onMouseEnter={() => setActiveTab("drug-response")} size="sm" variant={activeTab === "drug-response" ? "default" : "outline"} className="text-[10px] sm:text-xs px-2 sm:px-3">Drug</Button>
              </ButtonGroup>
              <ButtonGroup className="flex-wrap gap-1.5 sm:gap-2">
                <Button onMouseEnter={() => setActiveTab("reproductive")} size="sm" variant={activeTab === "reproductive" ? "default" : "outline"} className="text-[10px] sm:text-xs px-2 sm:px-3">Repro</Button>
                <Button onMouseEnter={() => setActiveTab("exercise")} size="sm" variant={activeTab === "exercise" ? "default" : "outline"} className="text-[10px] sm:text-xs px-2 sm:px-3">Exercise</Button>
                <Button onMouseEnter={() => setActiveTab("environmental")} size="sm" variant={activeTab === "environmental" ? "default" : "outline"} className="text-[10px] sm:text-xs px-2 sm:px-3">Env</Button>
                <Button onMouseEnter={() => setActiveTab("longevity")} size="sm" variant={activeTab === "longevity" ? "default" : "outline"} className="text-[10px] sm:text-xs px-2 sm:px-3">Longevity</Button>
                <Button onMouseEnter={() => setActiveTab("food-sensitivities")} size="sm" variant={activeTab === "food-sensitivities" ? "default" : "outline"} className="text-[10px] sm:text-xs px-2 sm:px-3">Food</Button>
              </ButtonGroup>
              <ButtonGroup className="flex-wrap gap-1.5 sm:gap-2">
                <Button onMouseEnter={() => setActiveTab("pgx")} size="sm" variant={activeTab === "pgx" ? "default" : "outline"} className="text-[10px] sm:text-xs px-2 sm:px-3 bg-purple-50 hover:bg-purple-100 border-purple-200 text-purple-800">💊 PGx</Button>
                <Button onMouseEnter={() => setActiveTab("therapy")} size="sm" variant={activeTab === "therapy" ? "default" : "outline"} className="text-[10px] sm:text-xs px-2 sm:px-3 bg-indigo-50 hover:bg-indigo-100 border-indigo-200 text-indigo-800">🎯 Therapy</Button>
                <Button onMouseEnter={() => setActiveTab("medications")} size="sm" variant={activeTab === "medications" ? "default" : "outline"} className="text-[10px] sm:text-xs px-2 sm:px-3">💊 My Meds</Button>
              </ButtonGroup>
            </div>

            <TabsContent value="health" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Health Insights</CardTitle>
                  <CardDescription>
                    Genetic factors that may influence your health
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const displayResults = processedResults || dnaData?.results;
                    return displayResults?.health_insights ? (
                      <div className="space-y-6">
                        <div className="rounded-lg border bg-gray-50 p-4">
                          <h3 className="font-semibold leading-none tracking-tight mb-2">Health Summary</h3>
                          <p className="text-sm text-muted-foreground">
                            {displayResults.health_insights.summary}
                          </p>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <Collapsible className="w-full rounded-lg border bg-card text-card-foreground shadow-sm">
                            <CollapsibleTrigger className="flex w-full items-center gap-3 p-4">
                              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-100">
                                <Shield className="h-4 w-4 text-blue-600" />
                              </div>
                              <div className="flex-1 text-left">
                                <h4 className="font-medium">Risk Factors</h4>
                                <p className="text-muted-foreground text-sm">Click to expand details</p>
                              </div>
                            </CollapsibleTrigger>
                            <CollapsibleContent className="border-t px-4 py-3 text-muted-foreground text-sm">
                              {displayResults.health_insights.risk_factors
                                ?.length > 0 ? (
                                <ul className="list-disc list-inside space-y-2">
                                  {displayResults.health_insights.risk_factors.map(
                                    (factor: string, index: number) => (
                                      <li key={index} className="leading-relaxed">
                                        {factor}
                                      </li>
                                    ),
                                  )}
                                </ul>
                              ) : (
                                <p>No risk factors identified.</p>
                              )}
                            </CollapsibleContent>
                          </Collapsible>

                          <div className="border rounded-lg p-3 bg-gray-50">
                            <h3 className="font-medium mb-2 flex items-center gap-2">
                              <Shield className="h-4 w-4" />
                              Protective Factors
                            </h3>
                            {displayResults.health_insights.protective_factors
                              ?.length > 0 ? (
                              <ul className="list-disc list-inside space-y-2">
                                {displayResults.health_insights.protective_factors.map(
                                  (factor: string, index: number) => (
                                    <li
                                      key={index}
                                      className="text-sm text-gray-700 leading-relaxed"
                                    >
                                      {factor}
                                    </li>
                                  ),
                                )}
                              </ul>
                            ) : (
                              <p className="text-sm text-gray-500">
                                No protective factors identified.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <p className="text-muted-foreground">
                          No health insights available yet.
                        </p>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="fitness" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Fitness Recommendations</CardTitle>
                  <CardDescription>
                    How your genes influence your athletic performance
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const displayResults = processedResults || dnaData?.results;
                    return displayResults?.fitness_recommendations ? (
                      <div className="space-y-6">
                        <div className="rounded-lg border bg-gray-50 p-4">
                          <h3 className="font-semibold leading-none tracking-tight mb-2">Fitness Summary</h3>
                          <p className="text-sm text-muted-foreground">
                            {displayResults.fitness_recommendations.summary}
                          </p>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="border rounded-lg p-3 bg-gray-50">
                            <h3 className="font-medium mb-2 flex items-center gap-2">
                              <Activity className="h-4 w-4" />
                              Fitness Insights
                            </h3>
                            {displayResults.fitness_recommendations
                              .exercise_types?.length > 0 ? (
                              <ul className="list-disc list-inside space-y-2">
                                {displayResults.fitness_recommendations.exercise_types.map(
                                  (exercise: string, index: number) => (
                                    <li
                                      key={index}
                                      className="text-sm text-gray-700 leading-relaxed"
                                    >
                                      {exercise}
                                    </li>
                                  ),
                                )}
                              </ul>
                            ) : (
                              <p className="text-sm text-gray-500">
                                No fitness insights available.
                              </p>
                            )}
                          </div>

                          <div className="border rounded-lg p-3 bg-gray-50">
                            <h3 className="font-medium mb-2 flex items-center gap-2">
                              <Brain className="h-4 w-4" />
                              Recovery Profile
                            </h3>
                            <p className="text-sm text-gray-700">
                              {displayResults.fitness_recommendations
                                .recovery ||
                                "No recovery information available."}
                            </p>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <p className="text-gray-500">
                          No fitness recommendations available yet.
                        </p>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="nutrition" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Nutrition Advice</CardTitle>
                  <CardDescription>
                    How your body processes different nutrients
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const displayResults = processedResults || dnaData?.results;
                    return displayResults?.nutrition_advice ? (
                      <div className="space-y-6">
                        <div className="rounded-lg border bg-gray-50 p-4">
                          <h3 className="font-semibold leading-none tracking-tight mb-2">
                            Nutrition Summary
                          </h3>
                          <p className="text-sm text-muted-foreground">
                            {displayResults.nutrition_advice.summary}
                          </p>
                        </div>

                        <div className="grid md:grid-cols-2 gap-4">
                          <div className="border rounded-lg p-3 bg-gray-50">
                            <h3 className="font-medium mb-2 flex items-center gap-2">
                              <Salad className="h-4 w-4" />
                              Nutritional Insights
                            </h3>
                            {displayResults.nutrition_advice.recommended_foods
                              ?.length > 0 ? (
                              <ul className="list-disc list-inside space-y-2">
                                {displayResults.nutrition_advice.recommended_foods.map(
                                  (food: string, index: number) => (
                                    <li
                                      key={index}
                                      className="text-sm text-gray-700 leading-relaxed"
                                    >
                                      {food}
                                    </li>
                                  ),
                                )}
                              </ul>
                            ) : (
                              <p className="text-sm text-gray-500">
                                No nutritional insights available.
                              </p>
                            )}
                          </div>

                          <div className="border rounded-lg p-3 bg-gray-50">
                            <h3 className="font-medium mb-2 flex items-center gap-2">
                              <Salad className="h-4 w-4" />
                              Foods to Limit
                            </h3>
                            {displayResults.nutrition_advice.foods_to_limit
                              ?.length > 0 ? (
                              <ul className="list-disc list-inside space-y-2">
                                {displayResults.nutrition_advice.foods_to_limit.map(
                                  (food: string, index: number) => (
                                    <li
                                      key={index}
                                      className="text-sm text-gray-700 leading-relaxed"
                                    >
                                      {food}
                                    </li>
                                  ),
                                )}
                              </ul>
                            ) : (
                              <p className="text-sm text-gray-500">
                                No foods to limit identified.
                              </p>
                            )}
                          </div>

                          <div className="border rounded-lg p-3 md:col-span-2 bg-gray-50">
                            <h3 className="font-medium mb-2 flex items-center gap-2">
                              <Shield className="h-4 w-4" />
                              Recommended Supplements
                            </h3>
                            {displayResults.nutrition_advice.supplements
                              ?.length > 0 ? (
                              <ul className="list-disc list-inside space-y-2">
                                {displayResults.nutrition_advice.supplements.map(
                                  (supplement: string, index: number) => (
                                    <li
                                      key={index}
                                      className="text-sm text-gray-700 leading-relaxed"
                                    >
                                      {supplement}
                                    </li>
                                  ),
                                )}
                              </ul>
                            ) : (
                              <p className="text-sm text-gray-500">
                                No supplements recommended.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <p className="text-gray-500">
                          No nutrition advice available yet.
                        </p>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="variants" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Genetic Variants</CardTitle>
                  <CardDescription>
                    Detailed breakdown of your analyzed genetic markers
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const rawResults = dnaData?.results;
                    if (!rawResults) {
                      return (
                        <div className="text-center py-8">
                          <p className="text-gray-500">
                            No genetic variant data available yet.
                          </p>
                        </div>
                      );
                    }

                    const allVariants: Array<{
                      rsId: string;
                      genotype: string;
                      insight: string;
                      category: string;
                    }> = [];

                    // Collect all variants from different categories
                    if (
                      rawResults.health_insights &&
                      typeof rawResults.health_insights === "object"
                    ) {
                      Object.entries(rawResults.health_insights).forEach(
                        ([rsId, variant]: [string, any]) => {
                          if (
                            variant &&
                            typeof variant === "object" &&
                            variant.insight
                          ) {
                            allVariants.push({
                              rsId,
                              genotype: variant.genotype || "Unknown",
                              insight: variant.insight,
                              category: "Health",
                            });
                          }
                        },
                      );
                    }

                    if (
                      rawResults.fitness_recommendations &&
                      typeof rawResults.fitness_recommendations === "object"
                    ) {
                      Object.entries(
                        rawResults.fitness_recommendations,
                      ).forEach(([rsId, variant]: [string, any]) => {
                        if (
                          variant &&
                          typeof variant === "object" &&
                          (variant.recommendation || variant.insight)
                        ) {
                          allVariants.push({
                            rsId,
                            genotype: variant.genotype || "Unknown",
                            insight: variant.recommendation || variant.insight,
                            category: "Fitness",
                          });
                        }
                      });
                    }

                    if (
                      rawResults.nutrition_advice &&
                      typeof rawResults.nutrition_advice === "object"
                    ) {
                      Object.entries(rawResults.nutrition_advice).forEach(
                        ([rsId, variant]: [string, any]) => {
                          if (
                            variant &&
                            typeof variant === "object" &&
                            (variant.advice || variant.insight)
                          ) {
                            allVariants.push({
                              rsId,
                              genotype: variant.genotype || "Unknown",
                              insight: variant.advice || variant.insight,
                              category: "Nutrition",
                            });
                          }
                        },
                      );
                    }

                    if (allVariants.length === 0) {
                      return (
                        <div className="text-center py-8">
                          <p className="text-gray-500">
                            No detailed variant information available.
                          </p>
                        </div>
                      );
                    }

                    const getCategoryColor = (category: string) => {
                      switch (category) {
                        case "Health":
                          return "bg-red-100 text-red-800";
                        case "Fitness":
                          return "bg-green-100 text-green-800";
                        case "Nutrition":
                          return "bg-amber-100 text-amber-800";
                        default:
                          return "bg-gray-100 text-gray-800";
                      }
                    };

                    return (
                      <div className="space-y-4">
                        <div className="p-4 bg-blue-50 rounded-lg">
                          <h3 className="font-medium mb-2">
                            Variants Overview
                          </h3>
                          <p className="text-sm text-gray-700">
                            Found {allVariants.length} genetic variants with
                            actionable insights across health, fitness, and
                            nutrition categories.
                          </p>
                        </div>

                        <div className="grid gap-4">
                          {allVariants.map(
                            (
                              variant: {
                                rsId: string;
                                genotype: string;
                                insight: string;
                                category: string;
                              },
                              index: number,
                            ) => (
                              <div
                                key={index}
                                className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono text-sm font-medium text-blue-600">
                                      {variant.rsId}
                                    </span>
                                    <span
                                      className={`px-2 py-1 rounded-full text-xs font-medium ${getCategoryColor(variant.category)}`}
                                    >
                                      {variant.category}
                                    </span>
                                  </div>
                                  <span className="bg-gray-100 px-2 py-1 rounded text-xs font-mono">
                                    {variant.genotype}
                                  </span>
                                </div>
                                <p className="text-sm text-gray-700 leading-relaxed">
                                  {variant.insight}
                                </p>
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="drug-response" className="space-y-6">
              <FeatureGate feature="drug_response">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Drug Response (Pharmacogenomics)</CardTitle>
                  <CardDescription>
                    How your genetics influence medication effectiveness and
                    safety
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const rawResults = dnaData?.results;
                    if (!rawResults?.drug_response) {
                      return (
                        <div className="text-center py-8">
                          <Shield className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-500">
                            Drug response analysis coming soon.
                          </p>
                        </div>
                      );
                    }

                    const drugVariants = Object.entries(
                      rawResults.drug_response,
                    ).map(([rsId, variant]: [string, any]) => ({
                      rsId,
                      genotype: variant.genotype || "Unknown",
                      insight: variant.insight || variant.response || "",
                    }));

                    return (
                      <div className="space-y-4">
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <h3 className="font-medium mb-2">
                            Pharmacogenomics Overview
                          </h3>
                          <p className="text-sm text-gray-700">
                            Found {drugVariants.length} genetic variants that
                            may influence your response to medications.
                          </p>
                        </div>
                        <div className="grid gap-4">
                          {drugVariants.map(
                            (
                              variant: {
                                rsId: string;
                                genotype: string;
                                insight: string;
                              },
                              index: number,
                            ) => (
                              <div
                                key={index}
                                className="border rounded-lg p-4"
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
                            ),
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
              </FeatureGate>
            </TabsContent>

            <TabsContent value="reproductive" className="space-y-6">
              <FeatureGate feature="reproductive_health">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Reproductive Health</CardTitle>
                  <CardDescription>
                    Genetic factors affecting fertility and reproductive
                    wellness
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const rawResults = dnaData?.results;
                    if (!rawResults?.reproductive_health) {
                      return (
                        <div className="text-center py-8">
                          <Heart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-500">
                            Reproductive health analysis coming soon.
                          </p>
                        </div>
                      );
                    }

                    const reproductiveVariants = Object.entries(
                      rawResults.reproductive_health,
                    ).map(([rsId, variant]: [string, any]) => ({
                      rsId,
                      genotype: variant.genotype || "Unknown",
                      insight: variant.insight || variant.effect || "",
                    }));

                    return (
                      <div className="space-y-4">
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <h3 className="font-medium mb-2">
                            Reproductive Health Overview
                          </h3>
                          <p className="text-sm text-gray-700">
                            Found {reproductiveVariants.length} genetic variants
                            related to reproductive health.
                          </p>
                        </div>
                        <div className="grid gap-4">
                          {reproductiveVariants.map(
                            (
                              variant: {
                                rsId: string;
                                genotype: string;
                                insight: string;
                              },
                              index: number,
                            ) => (
                              <div
                                key={index}
                                className="border rounded-lg p-4"
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <span className="font-mono text-sm font-medium text-pink-600">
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
                            ),
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
              </FeatureGate>
            </TabsContent>

            <TabsContent value="exercise" className="space-y-6">
              <FeatureGate feature="exercise_genomics">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Exercise Genomics</CardTitle>
                  <CardDescription>
                    Advanced genetic insights for athletic performance
                    optimization
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const rawResults = dnaData?.results;
                    if (!rawResults?.exercise_genomics) {
                      return (
                        <div className="text-center py-8">
                          <Activity className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-500">
                            Exercise genomics analysis coming soon.
                          </p>
                        </div>
                      );
                    }

                    const exerciseVariants = Object.entries(
                      rawResults.exercise_genomics,
                    ).map(([rsId, variant]: [string, any]) => ({
                      rsId,
                      genotype: variant.genotype || "Unknown",
                      insight: variant.insight || variant.performance || "",
                    }));

                    return (
                      <div className="space-y-4">
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <h3 className="font-medium mb-2">
                            Exercise Genomics Overview
                          </h3>
                          <p className="text-sm text-gray-700">
                            Found {exerciseVariants.length} genetic variants
                            affecting athletic performance.
                          </p>
                        </div>
                        <div className="grid gap-4">
                          {exerciseVariants.map(
                            (
                              variant: {
                                rsId: string;
                                genotype: string;
                                insight: string;
                              },
                              index: number,
                            ) => (
                              <div
                                key={index}
                                className="border rounded-lg p-4"
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <span className="font-mono text-sm font-medium text-green-600">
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
                            ),
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
              </FeatureGate>
            </TabsContent>

            <TabsContent value="environmental" className="space-y-6">
              <FeatureGate feature="environmental_sensitivity">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Environmental Sensitivity</CardTitle>
                  <CardDescription>
                    How your genetics influence response to environmental
                    factors
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const rawResults = dnaData?.results;
                    if (!rawResults?.environmental_sensitivity) {
                      return (
                        <div className="text-center py-8">
                          <Brain className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-500">
                            Environmental sensitivity analysis coming soon.
                          </p>
                        </div>
                      );
                    }

                    const envVariants = Object.entries(
                      rawResults.environmental_sensitivity,
                    ).map(([rsId, variant]: [string, any]) => ({
                      rsId,
                      genotype: variant.genotype || "Unknown",
                      insight: variant.insight || variant.sensitivity || "",
                    }));

                    return (
                      <div className="space-y-4">
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <h3 className="font-medium mb-2">
                            Environmental Sensitivity Overview
                          </h3>
                          <p className="text-sm text-gray-700">
                            Found {envVariants.length} genetic variants
                            affecting environmental sensitivity.
                          </p>
                        </div>
                        <div className="grid gap-4">
                          {envVariants.map(
                            (
                              variant: {
                                rsId: string;
                                genotype: string;
                                insight: string;
                              },
                              index: number,
                            ) => (
                              <div
                                key={index}
                                className="border rounded-lg p-4"
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <span className="font-mono text-sm font-medium text-purple-600">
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
                            ),
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
              </FeatureGate>
            </TabsContent>

            <TabsContent value="longevity" className="space-y-6">
              <FeatureGate feature="longevity_aging">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Longevity & Aging Profile</CardTitle>
                  <CardDescription>
                    Genetic factors influencing aging and longevity
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const rawResults = dnaData?.results;
                    if (!rawResults?.longevity_aging) {
                      return (
                        <div className="text-center py-8">
                          <Dna className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-500">
                            Longevity analysis coming soon.
                          </p>
                        </div>
                      );
                    }

                    const longevityVariants = Object.entries(
                      rawResults.longevity_aging,
                    ).map(([rsId, variant]: [string, any]) => ({
                      rsId,
                      genotype: variant.genotype || "Unknown",
                      insight: variant.insight || variant.aging_factor || "",
                    }));

                    return (
                      <div className="space-y-4">
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <h3 className="font-medium mb-2">
                            Longevity Profile Overview
                          </h3>
                          <p className="text-sm text-gray-700">
                            Found {longevityVariants.length} genetic variants
                            related to aging and longevity.
                          </p>
                        </div>
                        <div className="grid gap-4">
                          {longevityVariants.map(
                            (
                              variant: {
                                rsId: string;
                                genotype: string;
                                insight: string;
                              },
                              index: number,
                            ) => (
                              <div
                                key={index}
                                className="border rounded-lg p-4"
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <span className="font-mono text-sm font-medium text-indigo-600">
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
                            ),
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
              </FeatureGate>
            </TabsContent>

            <TabsContent value="food-sensitivities" className="space-y-6">
              <FeatureGate feature="food_sensitivities">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Food Sensitivities & Intolerances</CardTitle>
                  <CardDescription>
                    Genetic predispositions to food sensitivities and
                    intolerances
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {(() => {
                    const rawResults = dnaData?.results;
                    if (!rawResults?.food_sensitivities) {
                      return (
                        <div className="text-center py-8">
                          <Salad className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                          <p className="text-gray-500">
                            Food sensitivities analysis coming soon.
                          </p>
                        </div>
                      );
                    }

                    const foodVariants = Object.entries(
                      rawResults.food_sensitivities,
                    ).map(([rsId, variant]: [string, any]) => ({
                      rsId,
                      genotype: variant.genotype || "Unknown",
                      insight: variant.insight || variant.sensitivity || "",
                    }));

                    return (
                      <div className="space-y-4">
                        <div className="p-4 bg-gray-50 rounded-lg">
                          <h3 className="font-medium mb-2">
                            Food Sensitivities Overview
                          </h3>
                          <p className="text-sm text-gray-700">
                            Found {foodVariants.length} genetic variants related
                            to food sensitivities.
                          </p>
                        </div>
                        <div className="grid gap-4">
                          {foodVariants.map(
                            (
                              variant: {
                                rsId: string;
                                genotype: string;
                                insight: string;
                              },
                              index: number,
                            ) => (
                              <div
                                key={index}
                                className="border rounded-lg p-4"
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <span className="font-mono text-sm font-medium text-orange-600">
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
                            ),
                          )}
                        </div>
                      </div>
                    );
                  })()}
                </CardContent>
              </Card>
              </FeatureGate>
            </TabsContent>

            <TabsContent value="ancestry" className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Ancestry Composition</CardTitle>
                  <CardDescription>
                    Your genetic heritage from around the world
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-center py-8">
                    <Shield className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">
                      Ancestry analysis coming soon.
                    </p>
                    <p className="text-sm text-gray-400 mt-2">
                      This feature will be available in future updates.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* ── NEW: PGx Drug Safety Alerts ─────────────────── */}
            <TabsContent value="pgx" className="space-y-4">
              <FeatureGate feature="cdss_basic">
                <AncestryContext />
                <CdssAlerts />
              </FeatureGate>
            </TabsContent>

            {/* ── NEW: Targeted Therapy Matches ───────────────── */}
            <TabsContent value="therapy" className="space-y-4">
              <FeatureGate feature="therapy_matching">
                <TherapyMatches />
              </FeatureGate>
            </TabsContent>

            {/* ── NEW: My Medications DDI Panel ───────────────── */}
            <TabsContent value="medications" className="space-y-4">
              <MedicationDdiPanel />
            </TabsContent>

          </Tabs>
    </div>
  );
}
