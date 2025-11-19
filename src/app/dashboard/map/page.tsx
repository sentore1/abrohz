"use client";

import { useState, useEffect, useRef } from "react";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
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
  MapPin,
  Globe,
  Zap,
  TrendingUp,
  BarChart3,
  Search,
  Filter,
  Play,
  Pause,
  RotateCcw,
} from "lucide-react";
import { Spinner } from "@/components/kibo-ui/spinner";
import { MapSkeleton } from "@/components/map-skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ButtonGroup } from "@/components/ui/button-group";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

// Add custom CSS for DNA helix animation
const helixAnimationStyles = `
  @keyframes dnaHelix {
    0% { transform: rotateY(0deg) rotateX(0deg); }
    25% { transform: rotateY(90deg) rotateX(15deg); }
    50% { transform: rotateY(180deg) rotateX(0deg); }
    75% { transform: rotateY(270deg) rotateX(-15deg); }
    100% { transform: rotateY(360deg) rotateX(0deg); }
  }
  
  @keyframes variantFloat {
    0%, 100% { transform: translate(-50%, -50%) scale(1); }
    50% { transform: translate(-50%, -50%) scale(1.1); }
  }
`;

// Inject styles
if (typeof document !== "undefined") {
  const styleSheet = document.createElement("style");
  styleSheet.textContent = helixAnimationStyles;
  document.head.appendChild(styleSheet);
}

type ChromosomeData = {
  chromosome: string;
  variants: Array<{
    rsId: string;
    position: number;
    genotype: string;
    category: string;
    insight: string;
    impact: "high" | "medium" | "low";
  }>;
};

type VariantData = {
  rsId: string;
  chromosome: string;
  position: number;
  genotype: string;
  category: string;
  insight: string;
  impact: "high" | "medium" | "low";
};

export default function DnaMap() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [hasDnaResults, setHasDnaResults] = useState(false);
  const [dnaData, setDnaData] = useState<any>(null);
  const [chromosomeData, setChromosomeData] = useState<ChromosomeData[]>([]);
  const [selectedChromosome, setSelectedChromosome] = useState<string>("1");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedVariant, setSelectedVariant] = useState<VariantData | null>(
    null,
  );
  const [isAnimating, setIsAnimating] = useState(false);
  const [animationSpeed, setAnimationSpeed] = useState(1);
  const [showAnimatedView, setShowAnimatedView] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [selectedTab, setSelectedTab] = useState("chromosome-view");
  const animationRef = useRef<number>();

  // Process DNA results into chromosome data using real genetic coordinates
  const processChromosomeData = (rawResults: any): ChromosomeData[] => {
    const chromosomes: { [key: string]: ChromosomeData } = {};

    // Initialize chromosomes 1-22, X, Y
    for (let i = 1; i <= 22; i++) {
      chromosomes[i.toString()] = {
        chromosome: i.toString(),
        variants: [],
      };
    }
    chromosomes["X"] = { chromosome: "X", variants: [] };
    chromosomes["Y"] = { chromosome: "Y", variants: [] };

    // Get original genetic data if available
    const originalGeneticData = rawResults?.original_genetic_data || {};

    const processSection = (sectionData: any, category: string) => {
      if (!sectionData || typeof sectionData !== "object") return;

      Object.entries(sectionData).forEach(([rsId, variant]: [string, any]) => {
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
            // Use real genetic coordinates from original data
            const geneticInfo = originalGeneticData[rsId];
            let chromosome = "1"; // Default fallback
            let position = 1; // Default fallback
            let genotype = variant.genotype || "Unknown";

            if (geneticInfo) {
              chromosome = geneticInfo.chromosome.toString();
              position = geneticInfo.position;
              genotype = geneticInfo.genotype;
            } else {
              // If no original data, try to extract from variant or use a deterministic approach
              // Use a hash-based approach for consistent chromosome assignment
              const hash = rsId.split("").reduce((a, b) => {
                a = (a << 5) - a + b.charCodeAt(0);
                return a & a;
              }, 0);
              chromosome = ((Math.abs(hash) % 22) + 1).toString();
              position = (Math.abs(hash) % 250000000) + 1;
            }

            // Determine impact based on insight content
            const impact =
              insight.toLowerCase().includes("high") ||
              insight.toLowerCase().includes("risk") ||
              insight.toLowerCase().includes("increased") ||
              insight.toLowerCase().includes("elevated")
                ? "high"
                : insight.toLowerCase().includes("moderate") ||
                    insight.toLowerCase().includes("medium") ||
                    insight.toLowerCase().includes("slightly")
                  ? "medium"
                  : "low";

            // Ensure chromosome exists in our structure
            if (!chromosomes[chromosome]) {
              chromosomes[chromosome] = {
                chromosome: chromosome,
                variants: [],
              };
            }

            chromosomes[chromosome].variants.push({
              rsId,
              position,
              genotype,
              category,
              insight,
              impact,
            });
          }
        }
      });
    };

    // Process all genetic analysis sections
    if (rawResults) {
      processSection(rawResults.health_insights, "Health");
      processSection(rawResults.fitness_recommendations, "Fitness");
      processSection(rawResults.nutrition_advice, "Nutrition");
      processSection(rawResults.drug_response, "Drug Response");
      processSection(rawResults.reproductive_health, "Reproductive Health");
      processSection(rawResults.exercise_genomics, "Exercise Genomics");
      processSection(rawResults.environmental_sensitivity, "Environmental");
      processSection(rawResults.longevity_aging, "Longevity");
      processSection(rawResults.food_sensitivities, "Food Sensitivities");
    }

    // Sort variants by position within each chromosome
    Object.values(chromosomes).forEach((chr) => {
      chr.variants.sort((a, b) => a.position - b.position);
    });

    return Object.values(chromosomes).filter((chr) => chr.variants.length > 0);
  };

  // Animation effect for DNA helix rotation
  useEffect(() => {
    if (!isAnimating) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      return;
    }

    const animate = () => {
      setRotation((prev) => prev + animationSpeed);
      animationRef.current = requestAnimationFrame(animate);
    };
    animationRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isAnimating, animationSpeed]);

  // Check if user is logged in and fetch DNA results
  useEffect(() => {
    const checkUserAndFetchResults = async () => {
      try {
        const response = await fetch("/api/analyze-dna", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        if (response.status === 401) {
          router.push("/sign-in");
          return;
        }

        if (response.status === 404) {
          setHasDnaResults(false);
          setLoading(false);
          return;
        }

        if (!response.ok) {
          setHasDnaResults(false);
          setLoading(false);
          return;
        }

        const data = await response.json();
        const supabase = createClient();
        const { data: userData } = await supabase.auth.getUser();
        if (userData.user) {
          setUser(userData.user);
        }

        if (data.results && data.status === "completed") {
          setDnaData(data);
          const processedData = processChromosomeData(data.results);
          setChromosomeData(processedData);
          setHasDnaResults(true);
        } else {
          setHasDnaResults(false);
        }
      } catch (err) {
        console.error("Error fetching DNA results:", err);
        setHasDnaResults(false);
      } finally {
        setLoading(false);
      }
    };

    checkUserAndFetchResults();
  }, [router]);

  const getImpactColor = (impact: string) => {
    switch (impact) {
      case "high":
        return "bg-red-500";
      case "medium":
        return "bg-yellow-500";
      case "low":
        return "bg-green-500";
      default:
        return "bg-gray-500";
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "Health":
        return "bg-red-100 text-red-800";
      case "Fitness":
        return "bg-green-100 text-green-800";
      case "Nutrition":
        return "bg-amber-100 text-amber-800";
      case "Drug Response":
        return "bg-purple-100 text-purple-800";
      case "Reproductive Health":
        return "bg-pink-100 text-pink-800";
      case "Exercise Genomics":
        return "bg-blue-100 text-blue-800";
      case "Environmental":
        return "bg-teal-100 text-teal-800";
      case "Longevity":
        return "bg-indigo-100 text-indigo-800";
      case "Food Sensitivities":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const filteredVariants =
    chromosomeData
      .find((chr) => chr.chromosome === selectedChromosome)
      ?.variants.filter((variant) => {
        const matchesSearch =
          variant.rsId.toLowerCase().includes(searchTerm.toLowerCase()) ||
          variant.insight.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory =
          selectedCategory === "all" || variant.category === selectedCategory;
        return matchesSearch && matchesCategory;
      }) || [];

  const categories = [
    "all",
    ...Array.from(new Set(
      chromosomeData.flatMap((chr) => chr.variants.map((v) => v.category)),
    )),
  ];

  // DNA Helix Generation Function
  const generateDNAHelix = () => {
    const helixHeight = 400;
    const centerX = 200;
    const radius = 60;
    const turns = 3;
    const totalPoints = 120;

    const strand1Points = [];
    const strand2Points = [];

    for (let i = 0; i <= totalPoints; i++) {
      const progress = i / totalPoints;
      const angle1 = (progress * turns * 360 + rotation) * (Math.PI / 180);
      const angle2 =
        (progress * turns * 360 + rotation + 180) * (Math.PI / 180);

      const y = progress * helixHeight;

      strand1Points.push({
        x: centerX + Math.cos(angle1) * radius,
        y: y,
        z: Math.sin(angle1) * radius,
      });

      strand2Points.push({
        x: centerX + Math.cos(angle2) * radius,
        y: y,
        z: Math.sin(angle2) * radius,
      });
    }

    return { strand1Points, strand2Points, helixHeight };
  };

  // Get variant position along the helix
  const getVariantHelixPosition = (
    variantIndex: number,
    totalVariants: number,
  ) => {
    if (totalVariants <= 1) return { x: 200, y: 200, z: 0 };

    const progress = variantIndex / (totalVariants - 1);
    const angle = (progress * 3 * 360 + rotation) * (Math.PI / 180);
    const y = progress * 400;

    return {
      x: 200 + Math.cos(angle) * 70,
      y: y,
      z: Math.sin(angle) * 70,
    };
  };

  // Get variant color based on impact and category
  const getVariantHelixColor = (variant: VariantData | {rsId: string; position: number; genotype: string; category: string; insight: string; impact: "high" | "medium" | "low"}) => {
    switch (variant.impact) {
      case "high":
        return "#DC2626"; // Red
      case "medium":
        return "#D97706"; // Orange
      case "low":
        return "#059669"; // Green
      default:
        return "#3B82F6"; // Blue
    }
  };

  if (loading) {
    return <MapSkeleton />
  }

  if (!hasDnaResults) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <MapPin className="h-16 w-16 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">
            No DNA Map Available
          </h3>
          <p className="text-center text-muted-foreground max-w-md mb-4">
            Upload your DNA data to explore your genetic map and discover
            insights about your variants.
          </p>
          <Button onClick={() => router.push("/dashboard")}>
            Go to Dashboard
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6 md:space-y-8">
            <div className="border rounded-lg p-3 sm:p-4 mb-4 sm:mb-6">
              <div className="flex items-center gap-2 mb-2 sm:mb-3">
                <h2 className="text-base sm:text-lg font-medium">DNA Genetic Map</h2>
              </div>
              <div className="flex flex-wrap gap-2 sm:gap-3">
                <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 sm:p-2 border rounded">
                  <BarChart3 className="h-3 w-3 text-green-500" />
                  <span className="text-[10px] sm:text-xs text-muted-foreground">Variants:</span>
                  <span className="text-xs sm:text-sm font-medium">{chromosomeData.reduce((sum, chr) => sum + chr.variants.length, 0)}</span>
                </div>
                <div className="flex items-center gap-2 p-2 border rounded">
                  <MapPin className="h-3 w-3 text-purple-500" />
                  <span className="text-xs text-muted-foreground">Chromosomes:</span>
                  <span className="text-sm font-medium">{chromosomeData.length}</span>
                </div>
                <div className="flex items-center gap-2 p-2 border rounded">
                  <TrendingUp className="h-3 w-3 text-red-500" />
                  <span className="text-xs text-muted-foreground">High Impact:</span>
                  <span className="text-sm font-medium">{chromosomeData.reduce((sum, chr) => sum + chr.variants.filter((v) => v.impact === "high").length, 0)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-3 sm:mb-4">
              <Button size="sm" variant={selectedTab === "chromosome-view" ? "default" : "outline"} onClick={() => setSelectedTab("chromosome-view")} onMouseEnter={() => setSelectedTab("chromosome-view")} className="text-xs sm:text-sm px-2 sm:px-3">
                <Dna className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                <span className="hidden xs:inline">Chromosome</span>
              </Button>
              <Button size="sm" variant={selectedTab === "animated-view" ? "default" : "outline"} onClick={() => setSelectedTab("animated-view")} onMouseEnter={() => setSelectedTab("animated-view")}>
                <Play className="h-4 w-4 mr-2" />
                Animated
              </Button>
              <Button size="sm" variant={selectedTab === "category-view" ? "default" : "outline"} onClick={() => setSelectedTab("category-view")} onMouseEnter={() => setSelectedTab("category-view")}>
                <BarChart3 className="h-4 w-4 mr-2" />
                Categories
              </Button>
              <Button size="sm" variant={selectedTab === "impact-view" ? "default" : "outline"} onClick={() => setSelectedTab("impact-view")} onMouseEnter={() => setSelectedTab("impact-view")}>
                <Zap className="h-4 w-4 mr-2" />
                Impact
              </Button>
            </div>
            <Tabs value={selectedTab} className="w-full">

              <TabsContent value="chromosome-view" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Chromosome Selection</CardTitle>
                    <CardDescription>
                      Select a chromosome to explore its variants
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5 sm:gap-2 mb-4 sm:mb-6">
                      {chromosomeData.map((chr) => (
                        <Button
                          key={chr.chromosome}
                          variant={selectedChromosome === chr.chromosome ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedChromosome(chr.chromosome)}
                          className="relative"
                        >
                          {chr.chromosome}
                          <Badge
                            variant="secondary"
                            className="absolute -top-2 -right-2 text-xs px-1 py-0 min-w-[1.25rem] h-5"
                          >
                            {chr.variants.length}
                          </Badge>
                        </Button>
                      ))}
                    </div>

                    <div className="space-y-3 sm:space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-base sm:text-lg font-semibold">Chromosome {selectedChromosome}</h3>
                        <p className="text-xs sm:text-sm text-muted-foreground">{filteredVariants.length} variants</p>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
                        <div className="relative flex-1">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            placeholder="Search variants..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-10"
                          />
                        </div>
                        <select
                          value={selectedCategory}
                          onChange={(e) => setSelectedCategory(e.target.value)}
                          className="px-3 py-2 border border-input rounded-md bg-background"
                        >
                          {categories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat === "all" ? "All Categories" : cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="bg-muted rounded-lg p-4 min-h-[200px]">
                        <div className="w-full h-8 bg-muted-foreground/20 rounded-full relative overflow-hidden">
                          <div className="absolute inset-0 bg-gradient-to-r from-primary/20 via-primary/30 to-primary/20"></div>
                          {filteredVariants.map((variant, index) => {
                            const maxPosition = Math.max(...filteredVariants.map((v) => v.position), 250000000);
                            const position = (variant.position / maxPosition) * 100;
                            return (
                              <div
                                key={variant.rsId}
                                className={`absolute top-0 w-2 h-8 ${getImpactColor(variant.impact)} cursor-pointer hover:scale-110 transition-transform`}
                                style={{ left: `${Math.min(position, 98)}%` }}
                                onClick={() => setSelectedVariant({...variant, chromosome: selectedChromosome})}
                                title={`${variant.rsId} - ${variant.category}`}
                              />
                            );
                          })}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-4 text-sm">
                        <Badge variant="destructive" className="gap-1">
                          <Zap className="h-3 w-3" />
                          High Impact
                        </Badge>
                        <Badge variant="default" className="gap-1">
                          <TrendingUp className="h-3 w-3" />
                          Medium Impact
                        </Badge>
                        <Badge variant="secondary" className="gap-1">
                          <Shield className="h-3 w-3" />
                          Low Impact
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Variant Details */}
                {selectedVariant && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Variant Details: {selectedVariant.rsId}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2">
                        <div className="space-y-3">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Chromosome:</span>
                            <Badge variant="outline">{selectedVariant.chromosome}</Badge>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Position:</span>
                            <span className="font-mono">{selectedVariant.position.toLocaleString()} bp</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Genotype:</span>
                            <Badge>{selectedVariant.genotype}</Badge>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">Impact:</span>
                            <Badge variant={selectedVariant.impact === "high" ? "destructive" : selectedVariant.impact === "medium" ? "default" : "secondary"}>
                              {selectedVariant.impact.toUpperCase()}
                            </Badge>
                          </div>
                        </div>
                        <div>
                          <h4 className="font-semibold mb-2">Genetic Insight</h4>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {selectedVariant.insight}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Variants List */}
                <Card>
                  <CardHeader>
                    <CardTitle>
                      Variants on Chromosome {selectedChromosome}
                    </CardTitle>
                    <CardDescription>
                      {filteredVariants.length} variants found
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3 max-h-96 overflow-y-auto">
                      {filteredVariants.map((variant) => (
                        <Collapsible key={variant.rsId} className="w-full rounded-lg border bg-card text-card-foreground shadow-sm hover:shadow-md transition-shadow">
                          <CollapsibleTrigger className="flex w-full items-center gap-3 p-3">
                            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-blue-100">
                              <MapPin className="h-4 w-4 text-blue-600" />
                            </div>
                            <div className="flex-1 text-left">
                              <h4 className="font-medium font-mono">{variant.rsId}</h4>
                              <p className="text-muted-foreground text-sm">{variant.category} • {variant.impact} impact</p>
                            </div>
                          </CollapsibleTrigger>
                          <CollapsibleContent className="border-t px-3 py-3 text-muted-foreground text-sm">
                            {variant.insight}
                          </CollapsibleContent>
                        </Collapsible>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="animated-view" className="space-y-6">
                <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-4">
                  {/* Animation Controls */}
                  <Card className="lg:col-span-1">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-sm">
                        Animation Controls
                      </CardTitle>
                      <CardDescription>
                        Control the DNA helix animation
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <ButtonGroup orientation="vertical">
                        <Button
                          variant={isAnimating ? "default" : "outline"}
                          size="sm"
                          onClick={() => setIsAnimating(!isAnimating)}
                        >
                          {isAnimating ? (
                            <>
                              <Pause className="h-4 w-4 mr-2" />
                              Pause
                            </>
                          ) : (
                            <>
                              <Play className="h-4 w-4 mr-2" />
                              Play
                            </>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setIsAnimating(false);
                            setAnimationSpeed(1);
                          }}
                        >
                          <RotateCcw className="h-4 w-4 mr-2" />
                          Reset
                        </Button>
                      </ButtonGroup>

                      <div>
                        <label className="text-sm font-medium mb-2 block">
                          Speed: {animationSpeed}x
                        </label>
                        <input
                          type="range"
                          min="0.5"
                          max="3"
                          step="0.5"
                          value={animationSpeed}
                          onChange={(e) =>
                            setAnimationSpeed(parseFloat(e.target.value))
                          }
                          className="w-full"
                        />
                      </div>

                      <div>
                        <label className="text-sm font-medium mb-2 block">
                          Chromosome: {selectedChromosome}
                        </label>
                        <select
                          value={selectedChromosome}
                          onChange={(e) =>
                            setSelectedChromosome(e.target.value)
                          }
                          className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white text-sm"
                        >
                          {chromosomeData.map((chr) => (
                            <option key={chr.chromosome} value={chr.chromosome}>
                              Chromosome {chr.chromosome} ({chr.variants.length}{" "}
                              variants)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="text-xs text-muted-foreground space-y-1">
                        <div className="flex items-center gap-1">
                          <Dna className="h-3 w-3" />
                          Variants appear as colored markers
                        </div>
                        <div className="flex items-center gap-1">
                          <Zap className="h-3 w-3 text-destructive" />
                          Red = High impact
                        </div>
                        <div className="flex items-center gap-1">
                          <TrendingUp className="h-3 w-3 text-yellow-500" />
                          Yellow = Medium impact
                        </div>
                        <div className="flex items-center gap-1">
                          <Shield className="h-3 w-3 text-green-500" />
                          Green = Low impact
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Animated DNA Helix */}
                  <Card className="lg:col-span-3">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        Animated DNA Helix - Chromosome {selectedChromosome}
                      </CardTitle>
                      <CardDescription>
                        Interactive 3D DNA visualization with your genetic
                        variants
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="bg-white rounded-lg p-8 min-h-[500px] relative overflow-hidden border border-gray-200">
                        {/* DNA Helixx Container */}
                        <div className="relative w-full h-full flex items-center justify-center">
                          {/* SVG DNA Helix */}
                          <svg
                            width="400"
                            height="450"
                            viewBox="0 0 400 450"
                            className="border border-gray-100 rounded-lg bg-white"
                          >
                            <defs>
                              <linearGradient
                                id="strand1"
                                x1="0%"
                                y1="0%"
                                x2="100%"
                                y2="0%"
                              >
                                <stop offset="0%" stopColor="#1E40AF" />
                                <stop offset="50%" stopColor="#3B82F6" />
                                <stop offset="100%" stopColor="#60A5FA" />
                              </linearGradient>
                              <linearGradient
                                id="strand2"
                                x1="0%"
                                y1="0%"
                                x2="100%"
                                y2="0%"
                              >
                                <stop offset="0%" stopColor="#1E3A8A" />
                                <stop offset="50%" stopColor="#2563EB" />
                                <stop offset="100%" stopColor="#3B82F6" />
                              </linearGradient>
                            </defs>

                            {(() => {
                              const { strand1Points, strand2Points } =
                                generateDNAHelix();

                              return (
                                <g>
                                  {/* Strand 1 */}
                                  <path
                                    d={`M ${strand1Points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y + 25}`).join(" ")}`}
                                    fill="none"
                                    stroke="url(#strand1)"
                                    strokeWidth="4"
                                    opacity="0.8"
                                  />

                                  {/* Strand 2 */}
                                  <path
                                    d={`M ${strand2Points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y + 25}`).join(" ")}`}
                                    fill="none"
                                    stroke="url(#strand2)"
                                    strokeWidth="4"
                                    opacity="0.8"
                                  />

                                  {/* Base pairs */}
                                  {strand1Points.map((p1, i) => {
                                    if (i % 8 !== 0) return null;
                                    const p2 = strand2Points[i];
                                    if (!p2) return null;

                                    return (
                                      <line
                                        key={`base-${i}`}
                                        x1={p1.x}
                                        y1={p1.y + 25}
                                        x2={p2.x}
                                        y2={p2.y + 25}
                                        stroke="#60A5FA"
                                        strokeWidth="2"
                                        opacity="0.6"
                                      />
                                    );
                                  })}

                                  {/* Nucleotides */}
                                  {strand1Points.map((point, i) => {
                                    if (i % 4 !== 0) return null;
                                    const opacity = (point.z + 60) / 120;
                                    return (
                                      <circle
                                        key={`nucleotide1-${i}`}
                                        cx={point.x}
                                        cy={point.y + 25}
                                        r="3"
                                        fill="#1E40AF"
                                        opacity={opacity}
                                      />
                                    );
                                  })}

                                  {strand2Points.map((point, i) => {
                                    if (i % 4 !== 0) return null;
                                    const opacity = (point.z + 60) / 120;
                                    return (
                                      <circle
                                        key={`nucleotide2-${i}`}
                                        cx={point.x}
                                        cy={point.y + 25}
                                        r="3"
                                        fill="#1E3A8A"
                                        opacity={opacity}
                                      />
                                    );
                                  })}

                                  {/* Genetic Variants */}
                                  {filteredVariants
                                    .slice(0, 15)
                                    .map((variant, i) => {
                                      const pos = getVariantHelixPosition(
                                        i,
                                        filteredVariants.length,
                                      );
                                      const color =
                                        getVariantHelixColor(variant);
                                      const opacity = (pos.z + 70) / 140;

                                      return (
                                        <g key={variant.rsId}>
                                          <circle
                                            cx={pos.x}
                                            cy={pos.y + 25}
                                            r="6"
                                            fill={color}
                                            stroke="white"
                                            strokeWidth="2"
                                            opacity={opacity}
                                            className="cursor-pointer hover:r-8 transition-all"
                                            onClick={() =>
                                              setSelectedVariant({...variant, chromosome: selectedChromosome})
                                            }
                                            style={{
                                              filter: `drop-shadow(0 0 6px ${color})`,
                                            }}
                                          />
                                          <text
                                            x={pos.x}
                                            y={pos.y + 30}
                                            textAnchor="middle"
                                            fill={color}
                                            fontSize="8"
                                            fontWeight="bold"
                                            opacity={opacity * 0.8}
                                            className="pointer-events-none"
                                          >
                                            {variant.genotype}
                                          </text>
                                        </g>
                                      );
                                    })}

                                  {/* Title */}
                                  <text
                                    x="200"
                                    y="20"
                                    textAnchor="middle"
                                    fill="#1E40AF"
                                    fontSize="16"
                                    fontWeight="bold"
                                  >
                                    Chromosome {selectedChromosome}
                                  </text>
                                </g>
                              );
                            })()}
                          </svg>
                        </div>

                        {/* Info Overlay */}
                        <div className="absolute top-4 left-4 text-gray-800 text-sm space-y-1">
                          <div className="bg-white/90 backdrop-blur-sm rounded px-3 py-1 border border-gray-200 shadow-sm">
                            Chromosome {selectedChromosome}
                          </div>
                          <div className="bg-white/90 backdrop-blur-sm rounded px-3 py-1 border border-gray-200 shadow-sm">
                            {filteredVariants.length} variants
                          </div>
                          <div className="bg-white/90 backdrop-blur-sm rounded px-3 py-1 border border-gray-200 shadow-sm">
                            {isAnimating
                              ? `${animationSpeed}x speed`
                              : "Paused"}
                          </div>
                        </div>

                        {/* Legend */}
                        <div className="absolute bottom-4 right-4 text-gray-800 text-xs space-y-1">
                          <div className="bg-white/90 backdrop-blur-sm rounded px-2 py-1 flex items-center gap-2 border border-gray-200 shadow-sm">
                            <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                            <span>DNA Strand A</span>
                          </div>
                          <div className="bg-white/90 backdrop-blur-sm rounded px-2 py-1 flex items-center gap-2 border border-gray-200 shadow-sm">
                            <div className="w-3 h-3 bg-blue-600 rounded-full"></div>
                            <span>DNA Strand B</span>
                          </div>
                          <div className="bg-white/90 backdrop-blur-sm rounded px-2 py-1 flex items-center gap-2 border border-gray-200 shadow-sm">
                            <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                            <span>High Impact Variant</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Variant Details for Animated View */}
                {selectedVariant && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Zap className="h-5 w-5" />
                        Selected Variant: {selectedVariant.rsId}
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid gap-4 md:grid-cols-3">
                        <div className="space-y-3">
                          <h4 className="font-semibold text-sm text-muted-foreground">LOCATION</h4>
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <span>Chromosome:</span>
                              <Badge variant="outline">{selectedVariant.chromosome}</Badge>
                            </div>
                            <div className="flex justify-between">
                              <span>Position:</span>
                              <span className="font-mono text-sm">{selectedVariant.position.toLocaleString()}</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Genotype:</span>
                              <Badge>{selectedVariant.genotype}</Badge>
                            </div>
                          </div>
                        </div>
                        <div className="space-y-3">
                          <h4 className="font-semibold text-sm text-muted-foreground">CLASSIFICATION</h4>
                          <div className="space-y-2">
                            <Badge variant="outline">{selectedVariant.category}</Badge>
                            <Badge variant={selectedVariant.impact === "high" ? "destructive" : selectedVariant.impact === "medium" ? "default" : "secondary"}>
                              {selectedVariant.impact.toUpperCase()} IMPACT
                            </Badge>
                          </div>
                        </div>
                        <div className="space-y-3">
                          <h4 className="font-semibold text-sm text-muted-foreground">GENETIC INSIGHT</h4>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {selectedVariant.insight}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Variants Grid for Animated View */}
                <Card>
                  <CardHeader>
                    <CardTitle>
                      Variants on Chromosome {selectedChromosome}
                    </CardTitle>
                    <CardDescription>
                      Click on any variant in the animation above or select from
                      the list below
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3 max-h-96 overflow-y-auto">
                      {filteredVariants.map((variant, index) => (
                        <Card
                          key={variant.rsId}
                          className={`cursor-pointer transition-all duration-200 hover:shadow-md ${
                            selectedVariant?.rsId === variant.rsId
                              ? "ring-2 ring-primary"
                              : ""
                          }`}
                          onClick={() => setSelectedVariant({...variant, chromosome: selectedChromosome})}
                        >
                          <CardContent className="p-3">
                            <div className="flex items-center justify-between mb-2">
                              <span className="font-mono text-sm font-medium">
                                {variant.rsId}
                              </span>
                              <Badge variant={variant.impact === "high" ? "destructive" : variant.impact === "medium" ? "default" : "secondary"}>
                                {variant.impact}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2 mb-1">
                              <Badge variant="outline" className="text-xs">
                                {variant.category}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground line-clamp-2">
                              {variant.insight}
                            </p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="category-view" className="space-y-6">
                <div className="grid gap-3 sm:gap-4 md:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                  {categories
                    .filter((cat) => cat !== "all")
                    .map((category) => {
                      const categoryVariants = chromosomeData.flatMap((chr) =>
                        chr.variants.filter((v) => v.category === category),
                      );

                      return (
                        <Card key={category}>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-lg">
                              {category === "Health" && (
                                <Heart className="h-5 w-5" />
                              )}
                              {category === "Fitness" && (
                                <Activity className="h-5 w-5" />
                              )}
                              {category === "Nutrition" && (
                                <Salad className="h-5 w-5" />
                              )}
                              {category === "Drug Response" && (
                                <Shield className="h-5 w-5" />
                              )}
                              {category === "Environmental" && (
                                <Brain className="h-5 w-5" />
                              )}
                              {![
                                "Health",
                                "Fitness",
                                "Nutrition",
                                "Drug Response",
                                "Environmental",
                              ].includes(category) && (
                                <Dna className="h-5 w-5" />
                              )}
                              {category}
                            </CardTitle>
                            <CardDescription>
                              {categoryVariants.length} variants found
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-3">
                              <div className="flex justify-between text-sm">
                                <div className="flex items-center gap-1">
                                  <Zap className="h-3 w-3 text-destructive" />
                                  <span>High Impact:</span>
                                </div>
                                <Badge variant="destructive" className="text-xs">
                                  {
                                    categoryVariants.filter(
                                      (v) => v.impact === "high",
                                    ).length
                                  }
                                </Badge>
                              </div>
                              <div className="flex justify-between text-sm">
                                <div className="flex items-center gap-1">
                                  <TrendingUp className="h-3 w-3 text-yellow-500" />
                                  <span>Medium Impact:</span>
                                </div>
                                <Badge variant="default" className="text-xs">
                                  {
                                    categoryVariants.filter(
                                      (v) => v.impact === "medium",
                                    ).length
                                  }
                                </Badge>
                              </div>
                              <div className="flex justify-between text-sm">
                                <div className="flex items-center gap-1">
                                  <Shield className="h-3 w-3 text-green-500" />
                                  <span>Low Impact:</span>
                                </div>
                                <Badge variant="secondary" className="text-xs">
                                  {
                                    categoryVariants.filter(
                                      (v) => v.impact === "low",
                                    ).length
                                  }
                                </Badge>
                              </div>

                              {/* Top variants preview */}
                              <div className="mt-4">
                                <div className="flex items-center gap-1 mb-2">
                                  <Dna className="h-3 w-3" />
                                  <h5 className="text-sm font-semibold">
                                    Top Variants:
                                  </h5>
                                </div>
                                <div className="space-y-1">
                                  {categoryVariants
                                    .slice(0, 3)
                                    .map((variant) => (
                                      <div
                                        key={variant.rsId}
                                        className="text-xs text-gray-600"
                                      >
                                        <Badge variant="outline" className="font-mono text-xs">
                                          {variant.rsId}
                                        </Badge>
                                        <Badge variant="secondary" className="text-xs">
                                          Chr {chromosomeData.find(chr => chr.variants.some(v => v.rsId === variant.rsId))?.chromosome || 'Unknown'}
                                        </Badge>
                                      </div>
                                    ))}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                </div>
              </TabsContent>

              <TabsContent value="impact-view" className="space-y-6">
                <div className="grid gap-3 sm:gap-4 md:gap-6 grid-cols-1 md:grid-cols-3">
                  {["high", "medium", "low"].map((impact) => {
                    const impactVariants = chromosomeData.flatMap((chr) =>
                      chr.variants.filter((v) => v.impact === impact),
                    );

                    return (
                      <Card key={impact}>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2 text-base">
                            <div
                              className={`w-4 h-4 rounded-full ${getImpactColor(impact)}`}
                            ></div>
                            {impact.charAt(0).toUpperCase() + impact.slice(1)}{" "}
                            Impact
                          </CardTitle>
                          <CardDescription>
                            {impactVariants.length} variants
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {/* Category breakdown */}
                            <div>
                              <div className="flex items-center gap-1 mb-2">
                                <BarChart3 className="h-3 w-3" />
                                <h5 className="text-sm font-semibold">
                                  By Category:
                                </h5>
                              </div>
                              <div className="space-y-1">
                                {categories
                                  .filter((cat) => cat !== "all")
                                  .map((category) => {
                                    const count = impactVariants.filter(
                                      (v) => v.category === category,
                                    ).length;
                                    if (count === 0) return null;
                                    return (
                                      <div
                                        key={category}
                                        className="flex justify-between text-xs"
                                      >
                                        <span>{category}:</span>
                                        <span className="font-medium">
                                          {count}
                                        </span>
                                      </div>
                                    );
                                  })}
                              </div>
                            </div>

                            {/* Sample variants */}
                            <div>
                              <div className="flex items-center gap-1 mb-2">
                                <Dna className="h-3 w-3" />
                                <h5 className="text-sm font-semibold">
                                  Sample Variants:
                                </h5>
                              </div>
                              <div className="space-y-1">
                                {impactVariants.slice(0, 5).map((variant) => (
                                  <div key={variant.rsId} className="text-xs">
                                    <Badge variant="outline" className="font-mono text-xs">
                                      {variant.rsId}
                                    </Badge>
                                    <Badge variant="secondary" className="ml-2 text-xs">
                                      {variant.category}
                                    </Badge>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </TabsContent>
            </Tabs>
    </div>
  );
}
