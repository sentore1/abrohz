"use client";

import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { ButtonGroup } from "./ui/button-group";
import { Kbd } from "./ui/kbd";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import {
  Download,
  Upload,
  Share2,
  Printer,
  FileText,
  Mail,
  Settings,
  RefreshCw,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { toast } from "./ui/use-toast";
import { useRouter } from "next/navigation";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";

export default function QuickActions() {
  const [loading, setLoading] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const handleQuickAction = (e: CustomEvent) => {
      handleAction(e.detail);
    };
    window.addEventListener("quickAction", handleQuickAction as EventListener);
    return () => window.removeEventListener("quickAction", handleQuickAction as EventListener);
  }, []);

  const handleAction = (action: string) => {
    setLoading(action);

    const handleDownload = async () => {
      try {
        // Get the latest DNA analysis
        const { data: analysis, error } = await supabase
          .from("dna_analyses")
          .select("results")
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        if (error || !analysis) {
          throw new Error("No DNA analysis found");
        }

        // Create a downloadable file
        const blob = new Blob([JSON.stringify(analysis.results, null, 2)], {
          type: "application/json",
        });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "dna-analysis-results.json";
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);

        toast({
          title: "Download Complete",
          description: "Your DNA analysis results have been downloaded.",
        });
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "An error occurred",
          variant: "destructive",
        });
      } finally {
        setLoading(null);
      }
    };

    const handleShare = async () => {
      try {
        // Get the latest analysis ID
        const { data: latestAnalysis, error } = await supabase
          .from("dna_analyses")
          .select("id")
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        if (error || !latestAnalysis) {
          throw new Error("No DNA analysis found to share");
        }

        // Create a shareable link
        const shareUrl = `${window.location.origin}/share/${latestAnalysis.id}`;
        await navigator.clipboard.writeText(shareUrl);

        toast({
          title: "Link Copied",
          description: "Shareable link copied to clipboard",
        });
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "An error occurred",
          variant: "destructive",
        });
      } finally {
        setLoading(null);
      }
    };

    const handleExport = async () => {
      try {
        // Get the latest DNA analysis
        const { data: exportData, error } = await supabase
          .from("dna_analyses")
          .select("results")
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        if (error || !exportData) {
          throw new Error("No DNA analysis found to export");
        }

        // Create a CSV export
        const csvContent = convertToCSV(exportData.results);
        const csvBlob = new Blob([csvContent], { type: "text/csv" });
        const csvUrl = window.URL.createObjectURL(csvBlob);
        const csvLink = document.createElement("a");
        csvLink.href = csvUrl;
        csvLink.download = "dna-analysis-results.csv";
        document.body.appendChild(csvLink);
        csvLink.click();
        window.URL.revokeObjectURL(csvUrl);
        document.body.removeChild(csvLink);

        toast({
          title: "Export Complete",
          description: "Your DNA analysis has been exported to CSV.",
        });
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "An error occurred",
          variant: "destructive",
        });
      } finally {
        setLoading(null);
      }
    };

    try {
      switch (action) {
        case "download":
          handleDownload();
          break;

        case "share":
          handleShare();
          break;

        case "print":
          window.print();
          setLoading(null);
          break;

        case "export":
          handleExport();
          break;

        case "email":
          router.push("/dashboard/settings/notifications");
          setLoading(null);
          break;

        case "settings":
          router.push("/dashboard/settings");
          setLoading(null);
          break;

        case "refresh":
          router.refresh();
          setLoading(null);
          break;

        default:
          setLoading(null);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "An error occurred",
        variant: "destructive",
      });
      setLoading(null);
    }
  };

  const convertToCSV = (obj: any) => {
    const rows = [];
    const csvData: Array<{
      Category: string;
      RSId: string;
      Genotype: string;
      Insight: string;
      Type: string;
    }> = [];

    // Process genetic data structure
    const processGeneticSection = (sectionName: string, sectionData: any) => {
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
              const genotype = variant.genotype || "Unknown";

              if (insight) {
                csvData.push({
                  Category: sectionName,
                  RSId: rsId,
                  Genotype: genotype,
                  Insight: insight.replace(/,/g, ";").replace(/\n/g, " "), // Clean up for CSV
                  Type: "Genetic Variant",
                });
              }
            }
          },
        );
      }
    };

    // Process all genetic analysis sections
    if (obj.health_insights) {
      processGeneticSection("Health Insights", obj.health_insights);
    }
    if (obj.fitness_recommendations) {
      processGeneticSection(
        "Fitness Recommendations",
        obj.fitness_recommendations,
      );
    }
    if (obj.nutrition_advice) {
      processGeneticSection("Nutrition Advice", obj.nutrition_advice);
    }
    if (obj.drug_response) {
      processGeneticSection("Drug Response", obj.drug_response);
    }
    if (obj.reproductive_health) {
      processGeneticSection("Reproductive Health", obj.reproductive_health);
    }
    if (obj.exercise_genomics) {
      processGeneticSection("Exercise Genomics", obj.exercise_genomics);
    }
    if (obj.environmental_sensitivity) {
      processGeneticSection(
        "Environmental Sensitivity",
        obj.environmental_sensitivity,
      );
    }
    if (obj.longevity_aging) {
      processGeneticSection("Longevity & Aging", obj.longevity_aging);
    }
    if (obj.food_sensitivities) {
      processGeneticSection("Food Sensitivities", obj.food_sensitivities);
    }

    // If no genetic data found, try legacy format
    if (csvData.length === 0) {
      Object.entries(obj).forEach(([section, data]: [string, any]) => {
        if (Array.isArray(data)) {
          data.forEach((item, index) => {
            csvData.push({
              Category: section,
              RSId: `Item_${index + 1}`,
              Genotype: "N/A",
              Insight:
                typeof item === "string"
                  ? item.replace(/,/g, ";")
                  : JSON.stringify(item).replace(/,/g, ";"),
              Type: "Legacy Data",
            });
          });
        } else if (typeof data === "object" && data !== null) {
          Object.entries(data).forEach(([key, value]) => {
            csvData.push({
              Category: section,
              RSId: key,
              Genotype: "N/A",
              Insight:
                typeof value === "string"
                  ? value.replace(/,/g, ";")
                  : JSON.stringify(value).replace(/,/g, ";"),
              Type: "Legacy Data",
            });
          });
        }
      });
    }

    // Create CSV headers
    const headers = ["Category", "RSId", "Genotype", "Insight", "Type"];
    rows.push(headers.join(","));

    // Add data rows
    csvData.forEach((row) => {
      const csvRow = [
        `"${row.Category}"`,
        `"${row.RSId}"`,
        `"${row.Genotype}"`,
        `"${row.Insight}"`,
        `"${row.Type}"`,
      ];
      rows.push(csvRow.join(","));
    });

    return rows.join("\n");
  };

  const actions = [
    {
      id: "download",
      label: "Download Results",
      icon: <Download className="h-4 w-4" />,
      description: "Download your DNA analysis results",
    },
    {
      id: "share",
      label: "Share Results",
      icon: <Share2 className="h-4 w-4" />,
      description: "Share your DNA analysis with others",
    },
    {
      id: "print",
      label: "Print Report",
      icon: <Printer className="h-4 w-4" />,
      description: "Print your DNA analysis report",
    },
    {
      id: "export",
      label: "Export to CSV",
      icon: <FileText className="h-4 w-4" />,
      description: "Export your DNA analysis to CSV format",
    },
    {
      id: "email",
      label: "Email Settings",
      icon: <Mail className="h-4 w-4" />,
      description: "Configure email notifications",
    },
    {
      id: "settings",
      label: "Settings",
      icon: <Settings className="h-4 w-4" />,
      description: "Access your account settings",
    },
    {
      id: "refresh",
      label: "Refresh Data",
      icon: <RefreshCw className="h-4 w-4" />,
      description: "Refresh your DNA analysis data",
    },
  ];

  // Check if user has DNA results
  const [hasDnaResults, setHasDnaResults] = useState(false);
  
  useEffect(() => {
    const checkDnaResults = async () => {
      try {
        const response = await fetch("/api/analyze-dna", {
          method: "GET",
          credentials: "include",
        });
        
        if (response.ok) {
          const data = await response.json();
          setHasDnaResults(data.status === "completed");
        }
      } catch (error) {
        console.error("Error checking DNA results:", error);
      }
    };
    
    checkDnaResults();
  }, []);

  if (!hasDnaResults) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Actions available after DNA analysis</CardDescription>
        </CardHeader>
        <CardContent>
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Upload />
              </EmptyMedia>
              <EmptyTitle>No Actions Available</EmptyTitle>
              <EmptyDescription>
                Upload your DNA data first to access quick actions like download and sharing.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button onClick={() => router.push("/dashboard")}>
                <Upload className="mr-2 h-4 w-4" />
                Upload DNA Data
              </Button>
            </EmptyContent>
          </Empty>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
        <CardDescription>Common actions for your DNA analysis</CardDescription>
      </CardHeader>
      <CardContent>
        <ButtonGroup orientation="vertical">
          <Button
            className="justify-between"
            size="sm"
            variant="outline"
            onClick={() => handleAction("download")}
            disabled={loading === "download"}
          >
            <div className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Download Results
            </div>
            <Kbd>⌘D</Kbd>
          </Button>
          <Button
            className="justify-between"
            size="sm"
            variant="outline"
            onClick={() => handleAction("share")}
            disabled={loading === "share"}
          >
            <div className="flex items-center gap-2">
              <Share2 className="h-4 w-4" />
              Share Results
            </div>
            <Kbd>⌘S</Kbd>
          </Button>
          <Button
            className="justify-between"
            size="sm"
            variant="outline"
            onClick={() => handleAction("export")}
            disabled={loading === "export"}
          >
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Export CSV
            </div>
            <Kbd>⌘E</Kbd>
          </Button>
        </ButtonGroup>
      </CardContent>
    </Card>
  );
}
