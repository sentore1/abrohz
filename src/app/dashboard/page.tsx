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
      <div className="flex flex-col gap-6">


              {/* DNA Status Alert */}
              <div className="w-full">
                {!hasDnaResults ? (
                  <Alert className="border-primary/20 bg-primary/5">
                    <Dna className="h-4 w-4" />
                    <AlertDescription className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <span>Upload your DNA data to get started with personalized genetic insights</span>
                      <Button size="sm" onClick={() => {
                        const uploadSection = document.getElementById('dna-upload-section');
                        uploadSection?.scrollIntoView({ behavior: 'smooth' });
                      }}>
                        <Upload className="h-3 w-3 mr-1" />
                        Upload Now
                      </Button>
                    </AlertDescription>
                  </Alert>
                ) : (
                  <Alert className="border-green-200 bg-green-50">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <AlertDescription>
                      Your DNA analysis is complete! View your personalized insights and recommendations.
                    </AlertDescription>
                  </Alert>
                )}
              </div>

              {/* Navigation Tabs */}
              <div className="w-full">
                <div className="flex flex-wrap gap-2 mb-6">
                  <ButtonGroup className="flex-wrap">
                    <Button 
                      size="sm" 
                      variant={activeTab === "overview" ? "default" : "outline"}
                      onClick={() => setActiveTab("overview")}
                      className="flex items-center gap-2"
                    >
                      <Dna className="h-4 w-4" />
                      Overview
                    </Button>
                    <Button 
                      size="sm" 
                      variant={activeTab === "results" ? "default" : "outline"}
                      disabled={!hasDnaResults}
                      onClick={() => setActiveTab("results")}
                      className="flex items-center gap-2"
                    >
                      <FileText className="h-4 w-4" />
                      Results
                    </Button>
                    <Button 
                      size="sm" 
                      variant={activeTab === "upload" ? "default" : "outline"}
                      onClick={() => setActiveTab("upload")}
                      className="flex items-center gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      Upload
                    </Button>
                    <Button 
                      size="sm" 
                      variant={activeTab === "insights" ? "default" : "outline"}
                      disabled={!hasDnaResults}
                      onClick={() => setActiveTab("insights")}
                      className="flex items-center gap-2"
                    >
                      <TrendingUp className="h-4 w-4" />
                      Insights
                    </Button>
                  </ButtonGroup>
                </div>
                
                {/* Tab Content */}
                <div className="w-full">
                  {activeTab === "overview" && (
                    <div className="space-y-6">
                      {/* Quick Stats Grid */}
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="cursor-pointer p-3 border rounded-lg bg-white hover:bg-gray-50 transition-colors" onClick={() => router.push("/dashboard/results")}>
                          <div className="flex items-center gap-3">
                            <FileText className="h-4 w-4" />
                            <div className="flex-1">
                              <p className="text-sm font-medium">DNA Results</p>
                              <p className="text-xs text-muted-foreground">{hasDnaResults ? "Ready" : "Pending"}</p>
                            </div>
                            {hasDnaResults && <Badge variant="outline" className="text-xs">Premium</Badge>}
                          </div>
                        </div>
                        
                        <div className="cursor-pointer p-3 border rounded-lg bg-white hover:bg-gray-50 transition-colors" onClick={() => hasDnaResults && router.push("/dashboard/map")}>
                          <div className="flex items-center gap-3">
                            <Map className="h-4 w-4" />
                            <div className="flex-1">
                              <p className="text-sm font-medium">Genetic Map</p>
                              <p className="text-xs text-muted-foreground">{hasDnaResults ? "Explore" : "N/A"}</p>
                            </div>
                            <Progress value={hasDnaResults ? 100 : 0} className="w-16 h-2" />
                          </div>
                        </div>
                        
                        <div className="cursor-pointer p-3 border rounded-lg bg-white hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-3">
                            <Upload className="h-4 w-4" />
                            <div className="flex-1">
                              <p className="text-sm font-medium">Upload Status</p>
                              <p className="text-xs text-muted-foreground">Ready</p>
                            </div>
                            <Badge variant="outline" className="text-xs">Available</Badge>
                          </div>
                        </div>
                        
                        <div className="cursor-pointer p-3 border rounded-lg bg-white hover:bg-gray-50 transition-colors">
                          <div className="flex items-center gap-3">
                            <TrendingUp className="h-4 w-4" />
                            <div className="flex-1">
                              <p className="text-sm font-medium">Insights</p>
                              <p className="text-xs text-muted-foreground">{hasDnaResults ? "Available" : "Pending"}</p>
                            </div>
                            {hasDnaResults ? (
                              <Badge variant="default" className="text-xs">Ready</Badge>
                            ) : (
                              <Badge variant="secondary" className="text-xs">Required</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {/* Chart Section */}
                      <ChartAreaInteractive />
                      
                      {/* Analysis History */}
                      <Card>
                        <CardHeader className="pb-3">
                          <CardTitle className="text-sm flex items-center gap-2">
                            <Dna className="h-3 w-3" />
                            DNA Analysis
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          {hasDnaResults ? (
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <CheckCircle className="h-4 w-4 text-green-600" />
                                <div>
                                  <p className="text-sm font-medium">Analysis Complete</p>
                                  <p className="text-xs text-muted-foreground">All variants processed</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-4 text-right">
                                <div>
                                  <p className="text-lg font-semibold">247</p>
                                  <p className="text-xs text-muted-foreground">Variants</p>
                                </div>
                                <div>
                                  <p className="text-lg font-semibold">15</p>
                                  <p className="text-xs text-muted-foreground">High Impact</p>
                                </div>
                                <Badge variant="outline" className="ml-2">Ready</Badge>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-3">
                              <Clock className="h-4 w-4 text-muted-foreground" />
                              <div>
                                <p className="text-sm font-medium">No analysis yet</p>
                                <p className="text-xs text-muted-foreground">Upload DNA data to begin</p>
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
                    <div className="space-y-6">
                      {hasDnaResults ? (
                        <Card>
                          <CardHeader>
                            <CardTitle className="text-sm">Your DNA Results</CardTitle>
                            <CardDescription>View your complete genetic analysis</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <Button onClick={() => router.push("/dashboard/results")} className="w-full sm:w-auto">
                              View Full Results
                            </Button>
                          </CardContent>
                        </Card>
                      ) : (
                        <Alert>
                          <AlertCircle className="h-4 w-4" />
                          <AlertDescription>
                            Upload your DNA data first to view results.
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>
                  )}
                  
                  {activeTab === "insights" && (
                    <div className="space-y-3">
                      {hasDnaResults ? (
                        <div className="grid gap-3 sm:grid-cols-3">
                          <div className="border rounded p-3">
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-2">
                                <Heart className="h-3 w-3" />
                                <span className="text-sm font-medium">Health</span>
                              </div>
                              <Badge variant="outline">
                                <Star className="mr-1 size-3" />
                                Featured
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">Genetic health factors</p>
                          </div>
                          <div className="border rounded p-3">
                            <div className="flex items-center gap-2 mb-1">
                              <Activity className="h-3 w-3" />
                              <span className="text-sm font-medium">Fitness</span>
                            </div>
                            <p className="text-xs text-muted-foreground">Exercise genetics</p>
                          </div>
                          <div className="border rounded p-3">
                            <div className="flex items-center gap-2 mb-1">
                              <Salad className="h-3 w-3" />
                              <span className="text-sm font-medium">Nutrition</span>
                            </div>
                            <p className="text-xs text-muted-foreground">Dietary recommendations</p>
                          </div>
                        </div>
                      ) : (
                        <div className="text-sm text-muted-foreground flex items-center gap-2">
                          <AlertCircle className="h-4 w-4" />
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
