"use client";

import { useRouter } from "next/navigation";
import { FlaskConical, Upload, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import RnaAnalysisResults from "@/components/rna-analysis-results";

export default function RnaResultsPage() {
  const router = useRouter();

  return (
    <div className="space-y-5">
      {/* Page header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Button
            size="sm"
            variant="ghost"
            className="text-xs h-7 px-2 -ml-2"
            onClick={() => router.push("/dashboard/rna")}
          >
            <ArrowLeft className="h-3 w-3 mr-1" />
            Back
          </Button>
          <div className="h-8 w-8 rounded-lg bg-purple-100 flex items-center justify-center">
            <FlaskConical className="h-4 w-4 text-purple-600" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-semibold">RNA Results</h1>
            <p className="text-xs text-muted-foreground">
              Gene expression · Pathway enrichment · DNA × RNA correlation
            </p>
          </div>
        </div>
        <div className="flex gap-2 items-center">
          <Button
            size="sm"
            variant="outline"
            className="text-xs"
            onClick={() => router.push("/dashboard/rna")}
          >
            <Upload className="h-3 w-3 mr-1" />
            Upload New
          </Button>
          <Badge className="text-xs bg-purple-600 hover:bg-purple-700 cursor-default">
            RNA
          </Badge>
        </div>
      </div>

      {/* Results viewer */}
      <RnaAnalysisResults />
    </div>
  );
}
