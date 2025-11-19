"use client";

import { useState, useEffect } from "react";

import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { FeatureGate } from "@/components/feature-gate";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { AnalyticsSkeleton } from "@/components/analytics-skeleton";
import {
  BarChart3,
  Check,
  ChevronsUpDown,
  Dna,
  BarChart3Icon,
  LineChartIcon,
  PieChartIcon,
} from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ButtonGroup } from "@/components/ui/button-group";
import { Area, AreaChart, CartesianGrid, XAxis, BarChart, Bar, PieChart, Pie, Cell } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { Kbd } from "@/components/ui/kbd";

function AnalyticsPageContent() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [hasDnaResults, setHasDnaResults] = useState(false);
  const [dnaData, setDnaData] = useState<any>(null);
  const [open, setOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [chartType, setChartType] = useState("bar");
  
  const categories = ["all", "Health", "Fitness", "Nutrition", "Drug Response", "Reproductive Health", "Exercise Genomics", "Environmental", "Longevity", "Food Sensitivities"];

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

  const getFilteredVariants = () => {
    if (!dnaData?.results) return [];
    
    const allVariants: Array<{
      rsId: string;
      genotype: string;
      insight: string;
      category: string;
    }> = [];

    const processSection = (sectionData: any, categoryName: string) => {
      if (sectionData && typeof sectionData === "object") {
        Object.entries(sectionData).forEach(([rsId, variant]: [string, any]) => {
          if (variant && typeof variant === "object") {
            const insight = variant.insight || variant.advice || variant.recommendation || "";
            if (insight) {
              allVariants.push({
                rsId,
                genotype: variant.genotype || "Unknown",
                insight,
                category: categoryName,
              });
            }
          }
        });
      }
    };

    processSection(dnaData.results.health_insights, "Health");
    processSection(dnaData.results.fitness_recommendations, "Fitness");
    processSection(dnaData.results.nutrition_advice, "Nutrition");
    processSection(dnaData.results.drug_response, "Drug Response");
    processSection(dnaData.results.reproductive_health, "Reproductive Health");
    processSection(dnaData.results.exercise_genomics, "Exercise Genomics");
    processSection(dnaData.results.environmental_sensitivity, "Environmental");
    processSection(dnaData.results.longevity_aging, "Longevity");
    processSection(dnaData.results.food_sensitivities, "Food Sensitivities");

    return selectedCategory === "all" 
      ? allVariants 
      : allVariants.filter(variant => variant.category === selectedCategory);
  };

  const filteredVariants = getFilteredVariants();

  if (loading) {
    return <AnalyticsSkeleton />
  }

  if (!hasDnaResults) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <BarChart3 className="h-16 w-16 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">
            No Analytics Available
          </h3>
          <p className="text-center text-muted-foreground max-w-md mb-4">
            Upload your DNA data to access detailed analytics and insights.
          </p>
          <Button onClick={() => router.push("/dashboard")}>
            Go to Dashboard
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 sm:gap-4">
                  <div>
                    <h2 className="text-base sm:text-lg font-medium">DNA Analytics</h2>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      Advanced filtering and analysis of your genetic variants
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 items-start sm:items-center">
                  <ButtonGroup className="gap-1.5">
                    <Button
                      onClick={() => setChartType("bar")}
                      size="sm"
                      variant={chartType === "bar" ? "default" : "outline"}
                      className="px-2 sm:px-3"
                    >
                      <BarChart3Icon className="h-3 w-3" />
                    </Button>
                    <Button
                      onClick={() => setChartType("area")}
                      size="sm"
                      variant={chartType === "area" ? "default" : "outline"}
                      className="px-2 sm:px-3"
                    >
                      <LineChartIcon className="h-3 w-3" />
                    </Button>
                    <Button
                      onClick={() => setChartType("pie")}
                      size="sm"
                      variant={chartType === "pie" ? "default" : "outline"}
                      className="px-2 sm:px-3"
                    >
                      <PieChartIcon className="h-3 w-3" />
                    </Button>
                  </ButtonGroup>
                  
                  <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        className="w-full sm:w-[250px] justify-between text-xs sm:text-sm"
                        size="sm"
                      >
                        {selectedCategory === "all" ? "All Categories" : selectedCategory}
                        <ChevronsUpDown className="ml-2 h-3 w-3 sm:h-4 sm:w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[250px] p-0">
                      <Command>
                        <CommandInput placeholder="Search categories..." />
                        <div className="flex flex-wrap gap-1 border-b p-2">
                          <Badge
                            className="cursor-pointer text-xs"
                            onClick={() => {setSelectedCategory("all"); setOpen(false);}}
                            variant={selectedCategory === "all" ? "default" : "outline"}
                          >
                            All
                          </Badge>
                          <Badge
                            className="cursor-pointer text-xs"
                            onClick={() => {setSelectedCategory("Health"); setOpen(false);}}
                            variant={selectedCategory === "Health" ? "default" : "outline"}
                          >
                            Health
                          </Badge>
                          <Badge
                            className="cursor-pointer text-xs"
                            onClick={() => {setSelectedCategory("Fitness"); setOpen(false);}}
                            variant={selectedCategory === "Fitness" ? "default" : "outline"}
                          >
                            Fitness
                          </Badge>
                          <Badge
                            className="cursor-pointer text-xs"
                            onClick={() => {setSelectedCategory("Nutrition"); setOpen(false);}}
                            variant={selectedCategory === "Nutrition" ? "default" : "outline"}
                          >
                            Nutrition
                          </Badge>
                        </div>
                        <CommandList>
                          <CommandEmpty>No category found.</CommandEmpty>
                          <CommandGroup>
                            {categories.map((category) => (
                              <CommandItem
                                key={category}
                                value={category}
                                onSelect={(currentValue) => {
                                  setSelectedCategory(currentValue);
                                  setOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4",
                                    selectedCategory === category ? "opacity-100" : "opacity-0"
                                  )}
                                />
                                {category === "all" ? "All Categories" : category}
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>
                  
                  <div className="text-xs sm:text-sm text-muted-foreground">
                    {filteredVariants.length} variants
                  </div>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Variant Distribution</CardTitle>
                    <CardDescription>
                      Visual breakdown of genetic variants by category
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer
                      config={{
                        variants: {
                          label: "Variants",
                          color: "hsl(var(--chart-1))",
                        },
                      }}
                      className="h-[300px] w-full"
                    >
                      {(() => {
                        const chartData = categories
                          .filter(cat => cat !== "all")
                          .map(category => ({
                            category,
                            variants: filteredVariants.filter(v => v.category === category).length
                          }))
                          .filter(item => item.variants > 0);

                        if (chartType === "bar") {
                          return (
                            <BarChart data={chartData}>
                              <CartesianGrid vertical={false} />
                              <XAxis dataKey="category" tickLine={false} axisLine={false} />
                              <ChartTooltip content={<ChartTooltipContent />} />
                              <Bar dataKey="variants" fill="var(--color-variants)" />
                            </BarChart>
                          );
                        }
                        
                        if (chartType === "area") {
                          return (
                            <AreaChart data={chartData}>
                              <CartesianGrid vertical={false} />
                              <XAxis dataKey="category" tickLine={false} axisLine={false} />
                              <ChartTooltip content={<ChartTooltipContent />} />
                              <Area dataKey="variants" fill="var(--color-variants)" stroke="var(--color-variants)" />
                            </AreaChart>
                          );
                        }
                        
                        return (
                          <PieChart>
                            <Pie
                              data={chartData}
                              cx="50%"
                              cy="50%"
                              outerRadius={80}
                              dataKey="variants"
                              nameKey="category"
                              label
                            >
                              {chartData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={`hsl(${index * 45}, 70%, 50%)`} />
                              ))}
                            </Pie>
                            <ChartTooltip />
                          </PieChart>
                        );
                      })()}
                    </ChartContainer>
                  </CardContent>
                </Card>

                <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                  {filteredVariants.map((variant, index) => (
                    <Collapsible key={index} className="w-full rounded-lg border bg-card text-card-foreground shadow-sm hover:shadow-md transition-shadow">
                      <CollapsibleTrigger className="flex w-full items-center gap-3 p-4">
                        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10">
                          <Dna className="h-4 w-4 text-primary" />
                        </div>
                        <div className="flex-1 text-left">
                          <h4 className="font-medium font-mono">{variant.rsId}</h4>
                          <p className="text-muted-foreground text-sm">{variant.category} • {variant.genotype}</p>
                        </div>
                      </CollapsibleTrigger>
                      <CollapsibleContent className="border-t px-4 py-3 text-muted-foreground text-sm">
                        {variant.insight}
                      </CollapsibleContent>
                    </Collapsible>
                  ))}
                </div>

                {filteredVariants.length === 0 && (
                  <Card>
                    <CardContent className="flex flex-col items-center justify-center py-12">
                      <BarChart3 className="h-16 w-16 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-semibold mb-2">
                        No Variants Found
                      </h3>
                      <p className="text-center text-muted-foreground">
                        No variants found for the selected category. Try selecting a different filter.
                      </p>
                    </CardContent>
                  </Card>
                )}
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <FeatureGate feature="analytics">
      <AnalyticsPageContent />
    </FeatureGate>
  );
}