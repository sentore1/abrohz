import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Dna, AlertCircle, CheckCircle, Clock } from "lucide-react";

type DnaStatusProps = {
  hasUploadedDna?: boolean;
  status?: "pending" | "processing" | "completed" | "error";
  lastUpdated?: string;
  batchInfo?: {
    total_batches?: number;
    processed_batches?: number;
    current_batch?: number;
    progress_percentage?: number;
    total_variants?: number;
    variants_with_insights?: number;
  };
};

export default function DnaStatus({
  hasUploadedDna = false,
  status = "pending",
  lastUpdated,
  batchInfo,
}: DnaStatusProps) {
  const getStatusIcon = () => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-16 h-16 text-green-500" />;
      case "processing":
        return <Dna className="w-16 h-16 text-blue-500 animate-pulse" />;
      case "error":
        return <AlertCircle className="w-16 h-16 text-red-500" />;
      default:
        return <AlertCircle className="w-16 h-16 text-amber-500" />;
    }
  };

  const getStatusMessage = () => {
    switch (status) {
      case "completed":
        const completedMsg =
          "Your DNA analysis is complete! View your results below.";
        if (batchInfo?.variants_with_insights && batchInfo?.total_variants) {
          return `${completedMsg} Processed ${batchInfo.variants_with_insights} variants with insights from ${batchInfo.total_variants} total variants.`;
        }
        return completedMsg;
      case "processing":
        if (batchInfo?.current_batch && batchInfo?.total_batches) {
          return `Processing batch ${batchInfo.current_batch} of ${batchInfo.total_batches}. This may take several minutes for large datasets.`;
        }
        return "We're analyzing your DNA data in batches. This typically takes a few minutes.";
      case "error":
        return "There was an error processing your DNA data. Please try uploading again.";
      default:
        return "Upload your DNA data to get started. Our system can process 100-200+ variants in batches.";
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-xl font-semibold">
          DNA Analysis Status
        </CardTitle>
        <CardDescription>
          {hasUploadedDna
            ? `Last updated: ${lastUpdated || "Just now"}`
            : "Upload your DNA data to get started"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-center py-8">
          <div className="text-center">
            <div className="relative mx-auto w-16 h-16 mb-4">
              {getStatusIcon()}
            </div>
            <h3 className="text-lg font-medium mb-2">
              {status === "completed"
                ? "Analysis Complete"
                : status === "processing"
                  ? "Analysis in Progress"
                  : status === "error"
                    ? "Error Processing DNA"
                    : "No DNA Data Found"}
            </h3>
            <p className="text-sm text-gray-500 max-w-md mb-4">
              {getStatusMessage()}
            </p>
            {status === "processing" && batchInfo && (
              <div className="w-full max-w-md mx-auto">
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Progress</span>
                  <span>{batchInfo.progress_percentage || 0}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                    style={{ width: `${batchInfo.progress_percentage || 0}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-xs text-gray-400 mt-2">
                  <span>
                    Batch {batchInfo.processed_batches || 0}/
                    {batchInfo.total_batches || 0}
                  </span>
                  <span>{batchInfo.total_variants || 0} variants</span>
                </div>
              </div>
            )}
            {status === "completed" && batchInfo && (
              <div className="grid grid-cols-2 gap-4 text-xs text-gray-500 bg-green-50 rounded-lg p-3 max-w-md mx-auto">
                <div className="text-center">
                  <div className="font-semibold text-green-700">
                    {batchInfo.total_variants || 0}
                  </div>
                  <div>Total Variants</div>
                </div>
                <div className="text-center">
                  <div className="font-semibold text-green-700">
                    {batchInfo.variants_with_insights || 0}
                  </div>
                  <div>With Insights</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
