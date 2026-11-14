"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";
import { Badge } from "./ui/badge";
import {
  Upload,
  FlaskConical,
  X,
  CheckCircle2,
  Loader2,
  AlertCircle,
  FileText,
  Info,
  Lock,
} from "lucide-react";
import { useToast } from "./ui/use-toast";
import { useRouter } from "next/navigation";

// ─────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return bytes + " bytes";
  if (bytes < 1_048_576) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1_048_576).toFixed(1) + " MB";
};

type Phase = "idle" | "reading" | "uploading" | "processing" | "done" | "error";

interface ProgressState {
  phase: string;
  pct: number;
  message: string;
}

// ─────────────────────────────────────────────────────────────
// Accepted formats helper text
// ─────────────────────────────────────────────────────────────

const FORMATS = [
  { ext: ".tsv / .csv", label: "Count Matrix", tools: "DESeq2, edgeR, HTSeq" },
  { ext: ".sf",         label: "Quant File",   tools: "Salmon" },
  { ext: ".genes.results", label: "RSEM output", tools: "RSEM" },
  { ext: ".txt",        label: "GEO Series Matrix", tools: "NCBI GEO" },
];

// ─────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────

export default function RnaUpload({
  onUploadSuccess,
  canUpload = true,
}: {
  onUploadSuccess?: () => void;
  canUpload?: boolean;
}) {
  const [phase, setPhase]             = useState<Phase>("idle");
  const [fileName, setFileName]       = useState<string | null>(null);
  const [fileSize, setFileSize]       = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [analysisId, setAnalysisId]   = useState<string | null>(null);
  const [geneCount, setGeneCount]     = useState(0);
  const [progress, setProgress]       = useState<ProgressState>({
    phase: "queued",
    pct: 0,
    message: "Starting...",
  });
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { toast } = useToast();

  // ── Poll for progress ────────────────────────────────────
  useEffect(() => {
    if (!analysisId || phase === "done" || phase === "error") return;

    const startPolling = () => {
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = setInterval(async () => {
        if (document.hidden) return;
        try {
          const res = await fetch(`/api/rna-analysis/progress?id=${analysisId}`);
          if (!res.ok) return;
          const data = await res.json();

          if (data.progress) setProgress(data.progress);

          if (data.status === "completed") {
            clearInterval(pollRef.current!);
            setPhase("done");
            setProgress({ phase: "done", pct: 100, message: "RNA analysis complete!" });
            toast({
              title: "RNA analysis complete",
              description: "Your gene expression results are ready.",
            });
            setTimeout(() => {
              onUploadSuccess ? onUploadSuccess() : window.location.reload();
            }, 1500);
          } else if (data.status === "error") {
            clearInterval(pollRef.current!);
            setPhase("error");
            setUploadError(data.progress?.message || "RNA analysis failed");
          }
        } catch (err: any) {
          console.warn("[RNA Progress] Poll error:", err.message);
        }
      }, 2000);
    };

    startPolling();

    const onVisibility = () => {
      if (!document.hidden) startPolling();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [analysisId, phase]);

  // ── File upload handler ──────────────────────────────────
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setFileSize(formatFileSize(file.size));
    setUploadError(null);
    setPhase("reading");
    setProgress({ phase: "reading", pct: 5, message: "Reading file..." });

    try {
      const text = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload  = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsText(file);
      });

      // ── Count data rows (non-comment, non-header) ────────
      const lines = text.split("\n");
      let dataRows = 0;
      let hasHeader = false;
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        // Detect header: first non-comment line that starts with a non-numeric gene id
        if (!hasHeader) {
          hasHeader = true;
          continue; // skip header row
        }
        dataRows++;
      }
      setGeneCount(dataRows);

      setPhase("uploading");
      setProgress({ phase: "uploading", pct: 15, message: "Uploading RNA data..." });

      const response = await fetch("/api/rna-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileContent: text,
          fileName: file.name,
          fileSize: file.size,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Upload failed");
      }

      setAnalysisId(data.analysis_id);
      setPhase("processing");
      setProgress({ phase: "processing", pct: 20, message: "Processing gene expression data..." });

    } catch (error: any) {
      console.error("RNA upload error:", error);
      setPhase("error");
      setUploadError(error.message || "Upload failed. Please try again.");
    }
  };

  // ── Drag & drop ──────────────────────────────────────────
  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    const input = document.getElementById("rna-file-input") as HTMLInputElement;
    if (input) {
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
  };

  const reset = () => {
    setPhase("idle");
    setFileName(null);
    setFileSize(null);
    setUploadError(null);
    setAnalysisId(null);
    setGeneCount(0);
    setProgress({ phase: "queued", pct: 0, message: "Starting..." });
    if (pollRef.current) clearInterval(pollRef.current);
  };

  // ─────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <FlaskConical className="h-4 w-4 sm:h-5 sm:w-5 text-purple-600" />
        <div>
          <h2 className="text-sm sm:text-base font-semibold">Upload RNA-Seq Data</h2>
          <p className="text-[10px] sm:text-xs text-muted-foreground">
            Gene expression count matrix or TPM/FPKM table
          </p>
        </div>
        <Badge className="ml-auto text-[10px] sm:text-xs bg-purple-600 hover:bg-purple-700">
          New
        </Badge>
      </div>

      {/* Upload zone — locked if user lacks RNA access */}
      {phase === "idle" && !canUpload && (
        <div className="flex flex-col items-center justify-center gap-3 h-36 border-2 border-dashed border-gray-300 rounded-lg bg-gray-50">
          <Lock className="h-7 w-7 text-gray-400" />
          <div className="text-center">
            <p className="text-xs sm:text-sm font-medium text-gray-700">
              RNA upload requires a Premium plan
            </p>
            <p className="text-[10px] sm:text-xs text-gray-500 mt-0.5">
              Upgrade to access gene expression analysis
            </p>
          </div>
          <Button size="sm" className="text-xs bg-purple-600 hover:bg-purple-700" onClick={() => window.location.href = "/pricing"}>
            Upgrade Plan
          </Button>
        </div>
      )}

      {/* Upload zone */}
      {phase === "idle" && canUpload && (
        <label
          htmlFor="rna-file-input"
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className="flex flex-col items-center justify-center gap-3 h-36 border-2 border-dashed border-purple-300 rounded-lg bg-purple-50 hover:bg-purple-100 cursor-pointer transition-colors"
        >
          <Upload className="h-7 w-7 text-purple-400" />
          <div className="text-center">
            <p className="text-xs sm:text-sm font-medium text-purple-800">
              Drop your RNA file here or click to browse
            </p>
            <p className="text-[10px] sm:text-xs text-purple-500 mt-0.5">
              .tsv, .csv, .txt, .sf, .results — up to 100 MB
            </p>
          </div>
          <input
            id="rna-file-input"
            type="file"
            accept=".tsv,.csv,.txt,.sf,.results,.gz"
            className="hidden"
            onChange={handleFileUpload}
          />
        </label>
      )}

      {/* Progress */}
      {(phase === "reading" || phase === "uploading" || phase === "processing") && (
        <div className="border border-purple-200 rounded-lg p-4 bg-purple-50 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 text-purple-600 animate-spin" />
              <span className="text-xs sm:text-sm font-medium text-purple-900">
                {fileName}
              </span>
              {fileSize && (
                <span className="text-[10px] text-purple-500">{fileSize}</span>
              )}
            </div>
            {geneCount > 0 && (
              <Badge variant="outline" className="text-[10px] border-purple-300 text-purple-700">
                ~{geneCount.toLocaleString()} genes
              </Badge>
            )}
          </div>
          <Progress value={progress.pct} className="h-2 bg-purple-200 [&>div]:bg-purple-600" />
          <p className="text-[10px] sm:text-xs text-purple-600">{progress.message}</p>
        </div>
      )}

      {/* Done */}
      {phase === "done" && (
        <div className="border border-green-200 rounded-lg p-4 bg-green-50 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <div>
              <p className="text-xs sm:text-sm font-medium text-green-800">
                RNA analysis complete
              </p>
              {geneCount > 0 && (
                <p className="text-[10px] sm:text-xs text-green-600">
                  {geneCount.toLocaleString()} genes processed
                </p>
              )}
            </div>
          </div>
          <Button size="sm" variant="outline" className="text-xs" onClick={reset}>
            Upload Another
          </Button>
        </div>
      )}

      {/* Error */}
      {phase === "error" && (
        <div className="border border-red-200 rounded-lg p-4 bg-red-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
            <p className="text-xs sm:text-sm text-red-700">{uploadError}</p>
          </div>
          <Button size="sm" variant="outline" className="text-xs shrink-0" onClick={reset}>
            Try Again
          </Button>
        </div>
      )}

      {/* Accepted formats info */}
      <div className="border rounded-lg p-3 bg-gray-50">
        <div className="flex items-center gap-1.5 mb-2">
          <Info className="h-3 w-3 text-muted-foreground" />
          <p className="text-[10px] sm:text-xs font-medium text-muted-foreground">
            Accepted formats
          </p>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {FORMATS.map(({ ext, label, tools }) => (
            <div key={ext} className="flex items-start gap-1.5">
              <FileText className="h-2.5 w-2.5 text-purple-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-[10px] font-medium">{label}</p>
                <p className="text-[10px] text-muted-foreground">
                  {ext} · {tools}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
