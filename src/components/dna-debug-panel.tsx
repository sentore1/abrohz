"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";
import {
  Bug,
  Database,
  FileText,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
} from "lucide-react";

type DebugInfo = {
  totalVariants: number;
  processedVariants: number;
  failedBatches: number;
  successRate: number;
  sectionBreakdown: Record<string, number>;
  batchDetails: any[];
  rawResults: any;
};

export default function DnaDebugPanel() {
  const [debugInfo, setDebugInfo] = useState<DebugInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [showRawData, setShowRawData] = useState(false);

  const fetchDebugInfo = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/analyze-dna", {
        method: "GET",
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();

        if (data.results) {
          const sectionBreakdown: Record<string, number> = {};
          let totalProcessed = 0;

          const sections = [
            "health_insights",
            "fitness_recommendations",
            "nutrition_advice",
            "drug_response",
            "reproductive_health",
            "exercise_genomics",
            "environmental_sensitivity",
            "longevity_aging",
            "food_sensitivities",
          ];

          sections.forEach((section) => {
            if (
              data.results[section] &&
              typeof data.results[section] === "object"
            ) {
              const count = Object.keys(data.results[section]).length;
              sectionBreakdown[section] = count;
              totalProcessed += count;
            } else {
              sectionBreakdown[section] = 0;
            }
          });

          const batchInfo = data.results.batch_info || {};

          setDebugInfo({
            totalVariants: batchInfo.total_variants || 0,
            processedVariants: totalProcessed,
            failedBatches: batchInfo.failed_batches || 0,
            successRate: batchInfo.success_rate || 0,
            sectionBreakdown,
            batchDetails: [],
            rawResults: data.results,
          });
        }
      }
    } catch (error) {
      console.error("Error fetching debug info:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDebugInfo();
  }, []);

  const getHealthScore = () => {
    if (!debugInfo) return 0;
    const { totalVariants, processedVariants } = debugInfo;
    if (totalVariants === 0) return 0;
    return Math.round((processedVariants / totalVariants) * 100);
  };

  const getHealthScoreColor = (score: number) => {
    if (score >= 80) return "text-green-600";
    if (score >= 50) return "text-yellow-600";
    return "text-red-600";
  };

  const getHealthScoreIcon = (score: number) => {
    if (score >= 80) return <CheckCircle className="h-5 w-5 text-green-600" />;
    if (score >= 50)
      return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
    return <XCircle className="h-5 w-5 text-red-600" />;
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </CardContent>
      </Card>
    );
  }

  if (!debugInfo) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bug className="h-5 w-5" />
            DNA Analysis Debug Panel
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <Info className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">
              No analysis data available for debugging.
            </p>
            <Button onClick={fetchDebugInfo} className="mt-4">
              Refresh Debug Info
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const healthScore = getHealthScore();

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Bug className="h-5 w-5" />
            DNA Analysis Debug Panel
          </CardTitle>
          <div className="flex items-center gap-2">
            {getHealthScoreIcon(healthScore)}
            <span className={`font-bold ${getHealthScoreColor(healthScore)}`}>
              {healthScore}% Processing Success
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Tabs defaultValue="overview" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="sections">Section Breakdown</TabsTrigger>
            <TabsTrigger value="raw">Raw Data</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="text-2xl font-bold text-blue-600">
                  {debugInfo.totalVariants}
                </div>
                <div className="text-sm text-blue-700">Total Variants</div>
              </div>
              <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="text-2xl font-bold text-green-600">
                  {debugInfo.processedVariants}
                </div>
                <div className="text-sm text-green-700">With Insights</div>
              </div>
              <div className="p-4 bg-red-50 rounded-lg border border-red-200">
                <div className="text-2xl font-bold text-red-600">
                  {debugInfo.failedBatches}
                </div>
                <div className="text-sm text-red-700">Failed Batches</div>
              </div>
              <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
                <div className="text-2xl font-bold text-purple-600">
                  {debugInfo.successRate}%
                </div>
                <div className="text-sm text-purple-700">Success Rate</div>
              </div>
            </div>

            {/* Parsing Statistics */}
            {debugInfo.rawResults?.batch_info?.parsing_stats && (
              <div className="mt-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200">
                <h5 className="font-semibold text-yellow-800 mb-3">
                  File Parsing Statistics
                </h5>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <div>
                    <span className="text-gray-600">Valid Variants:</span>
                    <span className="ml-2 font-medium text-green-600">
                      {debugInfo.rawResults.batch_info.parsing_stats
                        .valid_variants || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Invalid Variants:</span>
                    <span className="ml-2 font-medium text-red-600">
                      {debugInfo.rawResults.batch_info.parsing_stats
                        .invalid_variants || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Parsing Success:</span>
                    <span className="ml-2 font-medium text-blue-600">
                      {debugInfo.rawResults.batch_info.parsing_stats
                        .parsing_success_rate || 0}
                      %
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Raw Lines:</span>
                    <span className="ml-2 font-medium">
                      {debugInfo.rawResults.batch_info.total_raw_lines || 0}
                    </span>
                  </div>
                </div>

                {/* Invalid Reasons Breakdown */}
                {debugInfo.rawResults.batch_info.parsing_stats
                  .invalid_reasons && (
                  <div className="mt-3">
                    <h6 className="text-sm font-medium text-yellow-700 mb-2">
                      Invalid Reasons:
                    </h6>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                      {Object.entries(
                        debugInfo.rawResults.batch_info.parsing_stats
                          .invalid_reasons,
                      ).map(([reason, count]) => (
                        <div key={reason} className="flex justify-between">
                          <span className="text-gray-600 capitalize">
                            {reason.replace(/([A-Z])/g, " $1").toLowerCase()}:
                          </span>
                          <span className="font-medium text-red-600">
                            {String(count)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Batch Processing Details */}
            {debugInfo.rawResults?.batch_info && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
                <h5 className="font-semibold text-gray-800 mb-3">
                  Batch Processing Details
                </h5>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                  <div>
                    <span className="text-gray-600">Total Batches:</span>
                    <span className="ml-2 font-medium">
                      {debugInfo.rawResults.batch_info.total_batches || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Processed:</span>
                    <span className="ml-2 font-medium">
                      {debugInfo.rawResults.batch_info.processed_batches || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Successful:</span>
                    <span className="ml-2 font-medium text-green-600">
                      {debugInfo.rawResults.batch_info.successful_batches || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Failed:</span>
                    <span className="ml-2 font-medium text-red-600">
                      {debugInfo.rawResults.batch_info.failed_batches || 0}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Batch Size:</span>
                    <span className="ml-2 font-medium">
                      {debugInfo.rawResults.batch_info.batch_size || 15}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Progress:</span>
                    <span className="ml-2 font-medium">
                      {debugInfo.rawResults.batch_info.progress_percentage || 0}
                      %
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Issues and Recommendations */}
            <div className="space-y-3">
              <h4 className="font-semibold text-gray-800">
                Analysis Issues & Recommendations
              </h4>

              {healthScore < 50 && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2 text-red-700">
                    <XCircle className="h-4 w-4" />
                    <span className="font-medium">
                      Critical: Low Processing Success Rate
                    </span>
                  </div>
                  <p className="text-sm text-red-600 mt-1">
                    Only {healthScore}% of variants were successfully processed.
                    This may indicate API rate limiting or data format issues.
                  </p>
                </div>
              )}

              {debugInfo.failedBatches > 0 && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <div className="flex items-center gap-2 text-yellow-700">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="font-medium">
                      Warning: {debugInfo.failedBatches} Batch(es) Failed
                    </span>
                  </div>
                  <p className="text-sm text-yellow-600 mt-1">
                    Some batches failed to process. Consider reducing batch size
                    or checking API limits.
                  </p>
                </div>
              )}

              {debugInfo.processedVariants === 0 && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                  <div className="flex items-center gap-2 text-red-700">
                    <XCircle className="h-4 w-4" />
                    <span className="font-medium">
                      Critical: No Variants Processed
                    </span>
                  </div>
                  <p className="text-sm text-red-600 mt-1">
                    No genetic variants were successfully analyzed. Check file
                    format and API connectivity.
                  </p>
                </div>
              )}

              {healthScore >= 80 && (
                <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2 text-green-700">
                    <CheckCircle className="h-4 w-4" />
                    <span className="font-medium">
                      Excellent: High Processing Success Rate
                    </span>
                  </div>
                  <p className="text-sm text-green-600 mt-1">
                    {healthScore}% of variants were successfully processed.
                    Analysis is working well!
                  </p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="sections" className="space-y-4">
            <h4 className="font-semibold text-gray-800">
              Variants by Analysis Section
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Object.entries(debugInfo.sectionBreakdown).map(
                ([section, count]) => (
                  <div
                    key={section}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <span className="text-sm font-medium capitalize">
                      {section.replace(/_/g, " ")}
                    </span>
                    <Badge variant={count > 0 ? "default" : "secondary"}>
                      {count} variants
                    </Badge>
                  </div>
                ),
              )}
            </div>
          </TabsContent>

          <TabsContent value="raw" className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-gray-800">Raw Analysis Data</h4>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowRawData(!showRawData)}
              >
                {showRawData ? "Hide" : "Show"} Raw Data
              </Button>
            </div>

            {showRawData && (
              <div className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-auto max-h-96">
                <pre className="text-xs font-mono">
                  {JSON.stringify(debugInfo.rawResults, null, 2)}
                </pre>
              </div>
            )}
          </TabsContent>
        </Tabs>

        <div className="flex justify-end mt-4">
          <Button onClick={fetchDebugInfo} disabled={loading}>
            Refresh Debug Info
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
