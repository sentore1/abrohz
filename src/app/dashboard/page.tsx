"use client";

import { useState, useEffect } from "react";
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
import { Dna, FileText, Map, Upload, TrendingUp, CheckCircle, Clock, AlertCircle, Heart, Activity, Salad, BellIcon, Star } from "lucide-react"
import DnaUpload from "@/components/dna-upload"
import { DashboardSkeleton } from "@/components/dashboard-skeleton"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"

import data from "./data.json"

export default function Page() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [hasDnaResults, setHasDnaResults] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    const checkUserAndDnaStatus = async () => {
      try {
        const supabase = createClient();
        const { data: userData } = await supabase.auth.getUser();
        
        if (userData.user) {
          setUser(userData.user);
          
          // Check DNA analysis status
          const response = await fetch("/api/analyze-dna", {
            method: "GET",
            credentials: "include",
          });
          
          if (response.ok) {
            const dnaData = await response.json();
            setHasDnaResults(dnaData.status === "completed");
          }
        }
      } catch (error) {
        console.error("Error checking user status:", error);
      } finally {
        setLoading(false);
      }
    };

    checkUserAndDnaStatus();
  }, []);

  if (loading) {
    return <DashboardSkeleton />
  }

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
                        setTimeout(() => {
                          const uploadSection = document.getElementById('dna-upload-section');
                          uploadSection?.scrollIntoView({ behavior: 'smooth' });
                        }, 100);
                      }}>
                        <Upload className="h-3 w-3 mr-1" />
                        Upload Now
                      </Button>
                    </AlertDescription>
                  </Alert>
                ) : (
                  <Alert className="border-white-200 bg-white">
                    <CheckCircle className="h-3 w-3 sm:h-4 sm:w-4 text-green-600" />
                    <AlertDescription className="text-xs sm:text-sm">
                      Your DNA analysis is complete! View your personalized insights and recommendations.
                    </AlertDescription>
                  </Alert>
                )}
              </div>

              {/* Navigation Tabs */}
              <div className="w-full">
                <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-4 sm:mb-6">
                  <ButtonGroup className="flex-wrap gap-1.5 sm:gap-2">
                    <Button 
                      size="sm" 
                      variant={activeTab === "overview" ? "default" : "outline"}
                      onClick={() => setActiveTab("overview")}
                      className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3"
                    >
                      <Dna className="h-3 w-3 sm:h-4 sm:w-4" />
                      <span className="hidden xs:inline">Overview</span>
                    </Button>
                    <Button 
                      size="sm" 
                      variant={activeTab === "results" ? "default" : "outline"}
                      disabled={!hasDnaResults}
                      onClick={() => setActiveTab("results")}
                      className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3"
                    >
                      <FileText className="h-3 w-3 sm:h-4 sm:w-4" />
                      <span className="hidden xs:inline">Results</span>
                    </Button>
                    <Button 
                      size="sm" 
                      variant={activeTab === "upload" ? "default" : "outline"}
                      onClick={() => setActiveTab("upload")}
                      className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3"
                    >
                      <Upload className="h-3 w-3 sm:h-4 sm:w-4" />
                      <span className="hidden xs:inline">Upload</span>
                    </Button>
                    <Button 
                      size="sm" 
                      variant={activeTab === "insights" ? "default" : "outline"}
                      disabled={!hasDnaResults}
                      onClick={() => setActiveTab("insights")}
                      className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm px-2 sm:px-3"
                    >
                      <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4" />
                      <span className="hidden xs:inline">Insights</span>
                    </Button>
                  </ButtonGroup>
                </div>
                
                {/* Tab Content */}
                <div className="w-full">
                  {activeTab === "overview" && (
                    <div className="space-y-4 sm:space-y-6">
                      {/* Quick Stats Grid */}
                      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="cursor-pointer p-2.5 sm:p-3 border rounded-lg bg-white hover:bg-gray-50 transition-colors" onClick={() => router.push("/dashboard/results")}>
                          <div className="flex items-center gap-2 sm:gap-3">
                            <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs sm:text-sm font-medium truncate">DNA Results</p>
                              <p className="text-[10px] sm:text-xs text-muted-foreground">{hasDnaResults ? "Ready" : "Pending"}</p>
                            </div>
                            {hasDnaResults && <Badge variant="outline" className="text-[10px] sm:text-xs">Premium</Badge>}
                          </div>
                        </div>
                        
                        <div className="cursor-pointer p-2.5 sm:p-3 border rounded-lg bg-white hover:bg-gray-50 transition-colors" onClick={() => hasDnaResults && router.push("/dashboard/map")}>
                          <div className="flex items-center gap-2 sm:gap-3">
                            <Map className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs sm:text-sm font-medium truncate">Genetic Map</p>
                              <p className="text-[10px] sm:text-xs text-muted-foreground">{hasDnaResults ? "Explore" : "N/A"}</p>
                            </div>
                            <Progress value={hasDnaResults ? 100 : 0} className="w-12 sm:w-16 h-1.5 sm:h-2" />
                          </div>
                        </div>
                        
                        <div className="cursor-pointer p-2.5 sm:p-3 border rounded-lg bg-white hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-2 sm:gap-3">
                            <Upload className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs sm:text-sm font-medium truncate">Upload Status</p>
                              <p className="text-[10px] sm:text-xs text-muted-foreground">Ready</p>
                            </div>
                            <Badge variant="outline" className="text-[10px] sm:text-xs">Available</Badge>
                          </div>
                        </div>
                        
                        <div className="cursor-pointer p-2.5 sm:p-3 border rounded-lg bg-white hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-2 sm:gap-3">
                            <TrendingUp className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs sm:text-sm font-medium truncate">Insights</p>
                              <p className="text-[10px] sm:text-xs text-muted-foreground">{hasDnaResults ? "Available" : "Pending"}</p>
                            </div>
                            {hasDnaResults ? (
                              <Badge variant="default" className="text-[10px] sm:text-xs">Ready</Badge>
                            ) : (
                              <Badge variant="secondary" className="text-[10px] sm:text-xs">Required</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {/* Chart Section */}
                      <ChartAreaInteractive />
                      
                      {/* Analysis History */}
                      <Card>
                        <CardHeader className="pb-2 sm:pb-3">
                          <CardTitle className="text-xs sm:text-sm flex items-center gap-2">
                            <Dna className="h-3 w-3" />
                            DNA Analysis
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {hasDnaResults ? (
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                              <div className="flex items-center gap-2 sm:gap-3">
                                <CheckCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-green-600" />
                                <div>
                                  <p className="text-xs sm:text-sm font-medium">Analysis Complete</p>
                                  <p className="text-[10px] sm:text-xs text-muted-foreground">All variants processed</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3 sm:gap-4 text-right">
                                <div>
                                  <p className="text-base sm:text-lg font-semibold">247</p>
                                  <p className="text-[10px] sm:text-xs text-muted-foreground">Variants</p>
                                </div>
                                <div>
                                  <p className="text-base sm:text-lg font-semibold">15</p>
                                  <p className="text-[10px] sm:text-xs text-muted-foreground">High Impact</p>
                                </div>
                                <Badge variant="outline" className="ml-2 text-[10px] sm:text-xs">Ready</Badge>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 sm:gap-3">
                              <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-muted-foreground" />
                              <div>
                                <p className="text-xs sm:text-sm font-medium">No analysis yet</p>
                                <p className="text-[10px] sm:text-xs text-muted-foreground">Upload DNA data to begin</p>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                      
                      {/* Statistics Cards */}
                      <SectionCards />
                    </div>
                  )}
                  
                  {activeTab === "upload" && (
                    <div className="space-y-6" id="dna-upload-section">
                      <DnaUpload />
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
                          <CardContent>
                            <Button onClick={() => router.push("/dashboard/results")} className="w-full sm:w-auto text-xs sm:text-sm">
                              View Full Results
                            </Button>
                          </CardContent>
                        </Card>
                      ) : (
                        <Alert>
                          <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4" />
                          <AlertDescription className="text-xs sm:text-sm">
                            Upload your DNA data first to view results.
                          </AlertDescription>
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
                              <div className="flex items-center gap-1.5 sm:gap-2">
                                <Heart className="h-3 w-3" />
                                <span className="text-xs sm:text-sm font-medium">Health</span>
                              </div>
                              <Badge variant="outline" className="text-[10px] sm:text-xs">
                                <Star className="mr-0.5 sm:mr-1 size-2 sm:size-3" />
                                Featured
                              </Badge>
                            </div>
                            <p className="text-[10px] sm:text-xs text-muted-foreground">Genetic health factors</p>
                          </div>
                          <div className="border rounded p-2.5 sm:p-3">
                            <div className="flex items-center gap-1.5 sm:gap-2 mb-1">
                              <Activity className="h-3 w-3" />
                              <span className="text-xs sm:text-sm font-medium">Fitness</span>
                            </div>
                            <p className="text-[10px] sm:text-xs text-muted-foreground">Exercise genetics</p>
                          </div>
                          <div className="border rounded p-2.5 sm:p-3">
                            <div className="flex items-center gap-1.5 sm:gap-2 mb-1">
                              <Salad className="h-3 w-3" />
                              <span className="text-xs sm:text-sm font-medium">Nutrition</span>
                            </div>
                            <p className="text-[10px] sm:text-xs text-muted-foreground">Dietary recommendations</p>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs sm:text-sm text-muted-foreground flex items-center gap-2">
                          <AlertCircle className="h-3 w-3 sm:h-4 sm:w-4" />
                          Complete DNA analysis to access insights
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
      </div>
    </>
  )
}
