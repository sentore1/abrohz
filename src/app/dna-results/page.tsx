"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { 
  Dna, 
  Heart, 
  Activity, 
  Salad, 
  Shield, 
  Download,
  CheckCircle,
  AlertCircle,
  Info,
  ChevronDown,
  HelpCircle,
  User
} from "lucide-react";

type DnaResults = {
  health_insights?: any;
  fitness_recommendations?: any;
  nutrition_advice?: any;
  drug_response?: any;
  reproductive_health?: any;
  longevity_aging?: any;
};

export default function DnaResultsPage() {
  const [results, setResults] = useState<DnaResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Simulate loading DNA results
    const timer = setTimeout(() => {
      setResults({
        health_insights: { summary: "Your genetic profile shows balanced health indicators." },
        fitness_recommendations: { summary: "You have genetic variants associated with endurance activities." },
        nutrition_advice: { summary: "Your metabolism shows efficient processing of most nutrients." }
      });
      setLoading(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto p-6 space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-48" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-20 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-6">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarFallback><User className="h-6 w-6" /></AvatarFallback>
          </Avatar>
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              <Dna className="h-8 w-8 text-primary" />
              Your DNA Results
            </h1>
            <p className="text-muted-foreground">
              Personalized insights based on your genetic analysis
            </p>
          </div>
        </div>
        <Button className="flex items-center gap-2">
          <Download className="h-4 w-4" />
          Download Report
        </Button>
      </div>

      {/* Status Bar */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <span className="font-medium">Analysis Complete</span>
            </div>
            <Badge variant="secondary">
              <Dna className="h-3 w-3 mr-1" />
              847 variants analyzed
            </Badge>
          </div>
          <Progress value={100} className="h-2" />
          <p className="text-sm text-muted-foreground mt-2">
            Analysis completed on {new Date().toLocaleDateString()}
          </p>
        </CardContent>
      </Card>

      {/* Results Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 lg:grid-cols-6">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="health">
            <Heart className="h-4 w-4 mr-2" />
            Health
          </TabsTrigger>
          <TabsTrigger value="fitness">
            <Activity className="h-4 w-4 mr-2" />
            Fitness
          </TabsTrigger>
          <TabsTrigger value="nutrition">
            <Salad className="h-4 w-4 mr-2" />
            Nutrition
          </TabsTrigger>
          <TabsTrigger value="drugs">
            <Shield className="h-4 w-4 mr-2" />
            Drugs
          </TabsTrigger>
          <TabsTrigger value="traits">Traits</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Health Score</CardTitle>
                <Heart className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">8.2/10</div>
                <p className="text-xs text-muted-foreground">
                  Above average genetic health profile
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Fitness Potential</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">High</div>
                <p className="text-xs text-muted-foreground">
                  Strong endurance and recovery genes
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Nutrition Match</CardTitle>
                <Salad className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">92%</div>
                <p className="text-xs text-muted-foreground">
                  Optimal nutrient processing
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Key Insights</CardTitle>
              <CardDescription>
                Top genetic findings from your analysis
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5" />
                <div>
                  <p className="font-medium">Enhanced Vitamin D Processing</p>
                  <p className="text-sm text-muted-foreground">
                    Your genes show efficient vitamin D metabolism
                  </p>
                </div>
              </div>
              <Separator />
              <div className="flex items-start gap-3">
                <Info className="h-5 w-5 text-blue-500 mt-0.5" />
                <div>
                  <p className="font-medium">Moderate Caffeine Sensitivity</p>
                  <p className="text-sm text-muted-foreground">
                    Consider limiting caffeine intake after 2 PM
                  </p>
                </div>
              </div>
              <Separator />
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-orange-500 mt-0.5" />
                <div>
                  <p className="font-medium">Higher Sodium Sensitivity</p>
                  <p className="text-sm text-muted-foreground">
                    Monitor salt intake for optimal blood pressure
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="health" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-red-500" />
                Health Insights
              </CardTitle>
              <CardDescription>
                Genetic factors that may influence your health
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  {results?.health_insights?.summary || "Your genetic profile shows balanced health indicators with several protective factors."}
                </AlertDescription>
              </Alert>

              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base text-green-600">Protective Factors</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex items-center gap-2">
                      <HoverCard>
                        <HoverCardTrigger>
                          <Badge variant="outline" className="text-green-600 cursor-pointer">
                            APOE e3/e3
                          </Badge>
                        </HoverCardTrigger>
                        <HoverCardContent>
                          <div className="space-y-2">
                            <h4 className="font-semibold">APOE Gene</h4>
                            <p className="text-sm">The e3/e3 variant is associated with normal Alzheimer's disease risk.</p>
                          </div>
                        </HoverCardContent>
                      </HoverCard>
                      <span className="text-sm">Lower Alzheimer's risk</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <HoverCard>
                        <HoverCardTrigger>
                          <Badge variant="outline" className="text-green-600 cursor-pointer">
                            MTHFR C677T
                          </Badge>
                        </HoverCardTrigger>
                        <HoverCardContent>
                          <div className="space-y-2">
                            <h4 className="font-semibold">MTHFR Gene</h4>
                            <p className="text-sm">This variant affects folate metabolism and processing.</p>
                          </div>
                        </HoverCardContent>
                      </HoverCard>
                      <span className="text-sm">Normal folate processing</span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base text-orange-600">Areas to Monitor</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-orange-600">
                        FTO rs9939609
                      </Badge>
                      <span className="text-sm">Weight management focus</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-orange-600">
                        CYP1A2
                      </Badge>
                      <span className="text-sm">Slow caffeine metabolism</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="fitness" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-blue-500" />
                Fitness Recommendations
              </CardTitle>
              <CardDescription>
                How your genes influence your athletic performance
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  {results?.fitness_recommendations?.summary || "You have genetic variants associated with endurance activities and good recovery."}
                </AlertDescription>
              </Alert>

              <Accordion type="single" collapsible className="w-full">
                <AccordionItem value="exercise-types">
                  <AccordionTrigger>
                    <h4 className="font-medium">Recommended Exercise Types</h4>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-3">
                      <div className="flex flex-wrap gap-2">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Badge>Endurance Training</Badge>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Your ACE gene variant supports endurance activities</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                        <Badge>Cycling</Badge>
                        <Badge>Swimming</Badge>
                        <Badge>Running</Badge>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="recovery">
                  <AccordionTrigger>
                    <h4 className="font-medium">Recovery Profile</h4>
                  </AccordionTrigger>
                  <AccordionContent>
                    <p className="text-sm text-muted-foreground">
                      Your genetic profile suggests good recovery capacity. Consider 48-hour rest between intense sessions.
                    </p>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="nutrition" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Salad className="h-5 w-5 text-green-500" />
                Nutrition Advice
              </CardTitle>
              <CardDescription>
                How your body processes different nutrients
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  {results?.nutrition_advice?.summary || "Your metabolism shows efficient processing of most nutrients with some specific considerations."}
                </AlertDescription>
              </Alert>

              <div className="grid gap-4 md:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base text-green-600">Recommended</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="text-sm">• Omega-3 rich fish</div>
                    <div className="text-sm">• Leafy green vegetables</div>
                    <div className="text-sm">• Whole grains</div>
                    <div className="text-sm">• Vitamin D supplements</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="text-base text-orange-600">Limit</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <div className="text-sm">• High sodium foods</div>
                    <div className="text-sm">• Caffeine after 2 PM</div>
                    <div className="text-sm">• Processed sugars</div>
                    <div className="text-sm">• Saturated fats</div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="drugs" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-purple-500" />
                Drug Response
              </CardTitle>
              <CardDescription>
                How your genetics may affect medication response
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Always consult with your healthcare provider before making medication decisions.
                </AlertDescription>
              </Alert>
              
              <div className="mt-6">
                <Collapsible>
                  <CollapsibleTrigger className="flex items-center gap-2 w-full p-4 border rounded-lg hover:bg-muted">
                    <h4 className="font-medium">Drug Response Details</h4>
                    <ChevronDown className="h-4 w-4" />
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-4 space-y-4">
                    <div className="p-4 border rounded-lg">
                      <div className="flex items-center gap-2">
                        <h4 className="font-medium">Warfarin Sensitivity</h4>
                        <Popover>
                          <PopoverTrigger>
                            <HelpCircle className="h-4 w-4 text-muted-foreground" />
                          </PopoverTrigger>
                          <PopoverContent>
                            <p className="text-sm">CYP2C9 and VKORC1 variants affect warfarin metabolism</p>
                          </PopoverContent>
                        </Popover>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        May require lower doses - discuss with your doctor
                      </p>
                    </div>
                    
                    <div className="p-4 border rounded-lg">
                      <h4 className="font-medium">Statin Response</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        Normal response expected to cholesterol medications
                      </p>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="traits" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Personal Traits</CardTitle>
              <CardDescription>
                Genetic insights into your personal characteristics
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium">Sleep Pattern</h4>
                  <p className="text-sm text-muted-foreground">Morning person tendency</p>
                </div>
                
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium">Taste Sensitivity</h4>
                  <p className="text-sm text-muted-foreground">High bitter taste sensitivity</p>
                </div>
                
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium">Alcohol Metabolism</h4>
                  <p className="text-sm text-muted-foreground">Fast metabolizer</p>
                </div>
                
                <div className="p-4 border rounded-lg">
                  <h4 className="font-medium">Lactose Tolerance</h4>
                  <p className="text-sm text-muted-foreground">Lactose tolerant</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}