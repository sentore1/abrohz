"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Progress } from "./ui/progress";
import { Badge } from "./ui/badge";
import { Button } from "./ui/button";
import {
  Dna,
  CheckCircle,
  AlertCircle,
  Clock,
  RefreshCw,
  TrendingUp,
  Activity,
} from "lucide-react";

type AnalysisStatus = {
  status: "pending" | "processing" | "completed" | "error";
  results?: any;
  created_at?: string;
  updated_at?: string;
};

type BatchInfo = {
  total_variants?: number;
  total_batches?: number;
  processed_batches?: number;
  current_batch?: number;
  progress_percentage?: number;
  variants_with_insights?: number;
  failed_batches?: number;
  success_rate?: number;
};

export default function DnaAnalysisMonitor() {
  const [analysisStatus, setAnalysisStatus] = useState<AnalysisStatus | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [batchInfo, setBatchInfo] = useState<BatchInfo | null>(null);

  const fetchAnalysisStatus = async (showRefreshing = false) => {
    if (showRefreshing) setRefreshing(true);

    try {
      const response = await fetch("/api/analyze-dna", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        setAnalysisStatus(data);

        if (data.results?.batch_info) {
          setBatchInfo(data.results.batch_info);
        }
      } else if (response.status === 404) {
        setAnalysisStatus(null);
        setBatchInfo(null);
      }
    } catch (error) {
      console.error("Error fetching analysis status:", error);
    } finally {
      setLoading(false);
      if (showRefreshing) setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAnalysisStatus();

    // Auto-refresh every 10 seconds if processing
    const interval = setInterval(() => {
      if (analysisStatus?.status === "processing") {
        fetchAnalysisStatus();
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [analysisStatus?.status]);

  const getStatusIcon = () => {
    switch (analysisStatus?.status) {
      case "completed":
        return <CheckCircle className="h-6 w-6 text-green-500" />;
      case "processing":
        return <Dna className="h-6 w-6 text-blue-500 animate-pulse" />;
      case "error":
        return <AlertCircle className="h-6 w-6 text-red-500" />;
      default:
        return <Clock className="h-6 w-6 text-gray-400" />;
    }
  };

  const getStatusColor = () => {
    switch (analysisStatus?.status) {
      case "completed":
        return "bg-green-50 border-green-200";
      case "processing":
        return "bg-blue-50 border-blue-200";
      case "error":
        return "bg-red-50 border-red-200";
      default:
        return "bg-gray-50 border-gray-200";
    }
  };

  const getVariantStats = () => {
    if (!analysisStatus?.results) return null;

    const results = analysisStatus.results;
    let totalVariants = 0;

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
      if (results[section] && typeof results[section] === "object") {
        totalVariants += Object.keys(results[section]).length;
      }
    });

    return totalVariants;
  };

  if (loading) {
    return (
      <Card className="w-full">
        <CardContent className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </CardContent>
      </Card>
    );
  }

  if (!analysisStatus) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Dna className="h-5 w-5 text-blue-600" />
            DNA Analysis Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">
              No DNA analysis found. Upload your DNA data to get started.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={`w-full ${getStatusColor()}`}>
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          {getStatusIcon()}
          <CardTitle className="text-lg">
            DNA Analysis{" "}
            {analysisStatus.status === "processing"
              ? "In Progress"
              : analysisStatus.status === "completed"
                ? "Complete"
                : analysisStatus.status === "error"
                  ? "Failed"
                  : "Pending"}
          </CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant={
              analysisStatus.status === "completed"
                ? "default"
                : analysisStatus.status === "processing"
                  ? "secondary"
                  : "destructive"
            }
          >
            {analysisStatus.status.toUpperCase()}
          </Badge>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchAnalysisStatus(true)}
            disabled={refreshing}
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Progress Bar for Processing */}
        {analysisStatus.status === "processing" && batchInfo && (
          <div className="space-y-3">
            <div className="flex justify-between text-sm font-medium">
              <span>Processing Progress</span>
              <span className="text-blue-600">
                {batchInfo.progress_percentage || 0}%
              </span>
            </div>
            <Progress
              value={batchInfo.progress_percentage || 0}
              className="w-full h-3"
            />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
              <div className="bg-blue-50 p-2 rounded text-center">
                <div className="font-semibold text-blue-700">
                  {batchInfo.current_batch || 0}/{batchInfo.total_batches || 0}
                </div>
                <div className="text-blue-600">Current Batch</div>
              </div>
              <div className="bg-green-50 p-2 rounded text-center">
                <div className="font-semibold text-green-700">
                  {batchInfo.processed_batches || 0}
                </div>
                <div className="text-green-600">Completed</div>
              </div>
              <div className="bg-purple-50 p-2 rounded text-center">
                <div className="font-semibold text-purple-700">
                  {batchInfo.variants_with_insights || 0}
                </div>
                <div className="text-purple-600">With Insights</div>
              </div>
              <div className="bg-gray-50 p-2 rounded text-center">
                <div className="font-semibold text-gray-700">
                  {batchInfo.total_variants || 0}
                </div>
                <div className="text-gray-600">Total Variants</div>
              </div>
            </div>
            {(batchInfo.failed_batches ?? 0) > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded p-2">
                <div className="text-xs text-yellow-700">
                  ⚠️ {batchInfo.failed_batches} batch(es) failed - processing
                  continues
                </div>
              </div>
            )}
          </div>
        )}

        {/* Completion Stats */}
        {analysisStatus.status === "completed" && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center p-3 bg-white rounded-lg border">
              <div className="text-2xl font-bold text-blue-600">
                {batchInfo?.total_variants || 0}
              </div>
              <div className="text-xs text-gray-500">Total Variants</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border">
              <div className="text-2xl font-bold text-green-600">
                {getVariantStats() || 0}
              </div>
              <div className="text-xs text-gray-500">With Insights</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border">
              <div className="text-2xl font-bold text-purple-600">
                {batchInfo?.total_batches || 0}
              </div>
              <div className="text-xs text-gray-500">Batches Processed</div>
            </div>
            <div className="text-center p-3 bg-white rounded-lg border">
              <div className="text-2xl font-bold text-orange-600">
                {batchInfo?.success_rate || 100}%
              </div>
              <div className="text-xs text-gray-500">Success Rate</div>
            </div>
          </div>
        )}

        {/* Error Information */}
        {analysisStatus.status === "error" && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center gap-2 text-red-700">
              <AlertCircle className="h-5 w-5" />
              <span className="font-medium">Analysis Failed</span>
            </div>
            <p className="text-sm text-red-600 mt-2">
              There was an error processing your DNA data. Please try uploading
              again or contact support.
            </p>
          </div>
        )}

        {/* Failed Batches Warning */}
        {batchInfo?.failed_batches && batchInfo.failed_batches > 0 && (
          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-center gap-2 text-yellow-700">
              <AlertCircle className="h-4 w-4" />
              <span className="text-sm font-medium">
                {batchInfo.failed_batches} batch
                {batchInfo.failed_batches > 1 ? "es" : ""} failed to process
              </span>
            </div>
            <p className="text-xs text-yellow-600 mt-1">
              Some variants may not have been analyzed due to API limitations.
              Overall success rate: {batchInfo.success_rate}%
            </p>
          </div>
        )}

        {/* Timestamps */}
        <div className="flex justify-between text-xs text-gray-500 pt-2 border-t">
          {analysisStatus.created_at && (
            <span>
              Started: {new Date(analysisStatus.created_at).toLocaleString()}
            </span>
          )}
          {analysisStatus.updated_at && (
            <span>
              Updated: {new Date(analysisStatus.updated_at).toLocaleString()}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
