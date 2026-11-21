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
  Dna,
  BarChart2,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "./ui/use-toast";
import { useRouter } from "next/navigation";

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Helpers
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// GTEx tissue options
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export const GTEX_TISSUES = [
  { value: "whole_blood",           label: "Whole Blood" },
  { value: "liver",                 label: "Liver" },
  { value: "brain_cortex",          label: "Brain (Cortex)" },
  { value: "brain_frontal_cortex",  label: "Brain (Frontal Cortex)" },
  { value: "muscle_skeletal",       label: "Skeletal Muscle" },
  { value: "lung",                  label: "Lung" },
  { value: "kidney_cortex",         label: "Kidney (Cortex)" },
  { value: "colon_transverse",      label: "Colon (Transverse)" },
  { value: "breast_mammary_tissue", label: "Breast (Mammary)" },
  { value: "skin_sun_exposed",      label: "Skin (Sun-Exposed)" },
  { value: "adipose_subcutaneous",  label: "Adipose (Subcutaneous)" },
  { value: "heart_left_ventricle",  label: "Heart (Left Ventricle)" },
  { value: "ovary",                 label: "Ovary" },
  { value: "prostate",              label: "Prostate" },
  { value: "thyroid",               label: "Thyroid" },
] as const;

export type GtexTissue = (typeof GTEX_TISSUES)[number]["value"];

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// QC metrics derived client-side from raw file text
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

interface QcMetrics {
  totalGenes:     number;
  expressedGenes: number;   // TPM > 1 or count > 10
  pctExpressed:   number;
  medianTpm:      number | null;
  format:         string;
  hasStatCols:    boolean;  // log2FC / padj detected
  warnings:       string[];
}

function computeQcMetrics(text: string, fileName: string): QcMetrics {
  const lines   = text.split("\n").filter(l => l.trim() && !l.startsWith("#"));
  const warnings: string[] = [];

  if (lines.length < 2) {
    return { totalGenes: 0, expressedGenes: 0, pctExpressed: 0, medianTpm: null, format: "unknown", hasStatCols: false, warnings: ["File appears empty or has no data rows."] };
  }

  const header = lines[0].toLowerCase();
  const delim  = header.includes("\t") ? "\t" : header.includes(",") ? "," : "\t";
  const cols   = header.split(delim);

  // Detect format from header keywords
  let format = "count_matrix";
  if (cols.some(c => c.includes("log2foldchange") || c === "log2fc" || c === "logfc")) format = cols.some(c => c === "fdr" || c.includes("logcpm")) ? "edger" : "deseq2";
  else if (cols.some(c => c === "tpm") && cols.some(c => c === "fpkm") && cols.some(c => c.includes("effective_length"))) format = "rsem";
  else if (cols.some(c => c === "numreads") && cols.some(c => c === "eff_length")) format = "salmon_sf";
  else if (cols.some(c => c.includes("tpm") || c.includes("fpkm") || c.includes("rpkm"))) format = "tpm_table";
  else if (lines.some(l => l.startsWith("!series_matrix_table_begin"))) format = "geo_series_matrix";

  const hasStatCols = cols.some(c => c.includes("log2foldchange") || c === "log2fc" || c === "logfc" || c === "padj" || c === "fdr");

  // Find TPM column index
  const tpmIdx = cols.findIndex(c => c === "tpm" || c.includes("tpm"));
  const cntIdx = cols.findIndex(c => c.includes("count") || c === "numreads" || c.includes("expected"));

  const tpmValues: number[] = [];
  let expressedGenes = 0;
  let totalGenes     = 0;

  for (let i = 1; i < Math.min(lines.length, 50001); i++) {
    const row = lines[i].split(delim);
    if (row.length < 2) continue;
    totalGenes++;

    if (tpmIdx > 0) {
      const v = parseFloat(row[tpmIdx]);
      if (!isNaN(v)) {
        tpmValues.push(v);
        if (v > 1) expressedGenes++;
      }
    } else if (cntIdx > 0) {
      const v = parseFloat(row[cntIdx]);
      if (!isNaN(v) && v > 10) expressedGenes++;
    }
  }

  // Median TPM
  let medianTpm: number | null = null;
  if (tpmValues.length > 0) {
    tpmValues.sort((a, b) => a - b);
    const mid = Math.floor(tpmValues.length / 2);
    medianTpm = tpmValues.length % 2 === 0
      ? (tpmValues[mid - 1] + tpmValues[mid]) / 2
      : tpmValues[mid];
  }

  const pctExpressed = totalGenes > 0 ? Math.round((expressedGenes / totalGenes) * 100) : 0;

  if (totalGenes < 1000) warnings.push(`Only ${totalGenes} genes detected â€” expected â‰¥ 10,000 for a whole-transcriptome file.`);
  if (tpmValues.length > 0 && pctExpressed < 20) warnings.push(`Only ${pctExpressed}% of genes expressed (TPM > 1). Consider checking library quality.`);
  if (medianTpm !== null && medianTpm < 0.1) warnings.push(`Median TPM is ${medianTpm.toFixed(3)} â€” very low. File may be a raw count matrix rather than TPM.`);

  return { totalGenes, expressedGenes, pctExpressed, medianTpm, format, hasStatCols, warnings };
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Accepted formats helper text
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

const FORMATS = [
  { ext: ".tsv / .csv", label: "Count Matrix",      tools: "DESeq2, edgeR, HTSeq" },
  { ext: ".sf",         label: "Quant File",         tools: "Salmon" },
  { ext: ".genes.results", label: "RSEM output",     tools: "RSEM" },
  { ext: ".txt",        label: "GEO Series Matrix",  tools: "NCBI GEO" },
];

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
// Component
// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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
  const [tissue, setTissue]           = useState<GtexTissue>("whole_blood");
  const [qcMetrics, setQcMetrics]     = useState<QcMetrics | null>(null);
  const [progress, setProgress]       = useState<ProgressState>({
    phase: "queued", pct: 0, message: "Starting...",
  });
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { toast } = useToast();

  // â”€â”€ Poll for progress â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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
            toast({ title: "RNA analysis complete", description: "Your gene expression results are ready." });
            setTimeout(() => { onUploadSuccess ? onUploadSuccess() : window.location.reload(); }, 1500);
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
    const onVisibility = () => { if (!document.hidden) startPolling(); };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [analysisId, phase]);

  // â”€â”€ File upload handler â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setFileSize(formatFileSize(file.size));
    setUploadError(null);
    setQcMetrics(null);
    setPhase("reading");
    setProgress({ phase: "reading", pct: 5, message: "Reading file..." });

    try {
      const text = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload  = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsText(file);
      });

      // â”€â”€ QC metrics (client-side, non-blocking) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
      const qc = computeQcMetrics(text, file.name);
      setQcMetrics(qc);
      setGeneCount(qc.totalGenes);

      setPhase("uploading");
      setProgress({ phase: "uploading", pct: 15, message: "Uploading RNA data..." });

      const response = await fetch("/api/rna-analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileContent: text,
          fileName:    file.name,
          fileSize:    file.size,
          tissue,                 // â† tissue passed to API
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Upload failed");

      setAnalysisId(data.analysis_id);
      setPhase("processing");
      setProgress({ phase: "processing", pct: 20, message: "Processing gene expression data..." });

    } catch (error: any) {
      console.error("RNA upload error:", error);
      setPhase("error");
      setUploadError(error.message || "Upload failed. Please try again.");
    }
  };

  // â”€â”€ Drag & drop â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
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
    setQcMetrics(null);
    setProgress({ phase: "queued", pct: 0, message: "Starting..." });
    if (pollRef.current) clearInterval(pollRef.current);
  };

  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
  // Render
  // â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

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
        <Badge className="ml-auto text-[10px] sm:text-xs bg-purple-600 hover:bg-purple-700">New</Badge>
      </div>

      {/* Tissue selector â€” shown before upload */}
      {(phase === "idle" || phase === "reading") && canUpload && (
        <div className="rounded-lg border border-purple-100 bg-purple-50 p-3">
          <label className="text-xs font-medium text-purple-800 block mb-1.5">
            Sample tissue type
            <span className="ml-1 text-purple-500 font-normal">(used for GTEx population baseline)</span>
          </label>
          <select
            value={tissue}
            onChange={e => setTissue(e.target.value as GtexTissue)}
            className="w-full text-xs rounded-md border border-purple-200 bg-white px-2.5 py-1.5 text-gray-700 focus:outline-none focus:ring-1 focus:ring-purple-400"
          >
            {GTEX_TISSUES.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
          <p className="text-[10px] text-purple-500 mt-1">
            Genes will be compared against GTEx median expression for this tissue.
          </p>
        </div>
      )}

      {/* Upload zone â€” locked if user lacks RNA access */}
      {phase === "idle" && !canUpload && (
        <div className="flex flex-col items-center justify-center gap-3 h-36 border-2 border-dashed border-gray-300 rounded-lg bg-gray-50">
          <Lock className="h-7 w-7 text-gray-400" />
          <div className="text-center">
            <p className="text-xs sm:text-sm font-medium text-gray-700">RNA upload requires a Premium plan</p>
            <p className="text-[10px] sm:text-xs text-gray-500 mt-0.5">Upgrade to access gene expression analysis</p>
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
            <p className="text-xs sm:text-sm font-medium text-purple-800">Drop your RNA file here or click to browse</p>
            <p className="text-[10px] sm:text-xs text-purple-500 mt-0.5">.tsv, .csv, .txt, .sf, .results â€” up to 100 MB</p>
          </div>
          <input id="rna-file-input" type="file" accept=".tsv,.csv,.txt,.sf,.results,.gz" className="hidden" onChange={handleFileUpload} />
        </label>
      )}

      {/* QC metrics card â€” shown while uploading / processing */}
      {qcMetrics && phase !== "idle" && phase !== "done" && phase !== "error" && (
        <div className="rounded-lg border border-blue-100 bg-blue-50 p-3 space-y-2">
          <p className="text-[10px] font-semibold text-blue-700 uppercase tracking-wide flex items-center gap-1">
            <BarChart2 className="h-3 w-3" /> File QC Summary
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { label: "Total Genes",   value: qcMetrics.totalGenes.toLocaleString() },
              { label: "Expressed",     value: `${qcMetrics.expressedGenes.toLocaleString()} (${qcMetrics.pctExpressed}%)` },
              { label: "Median TPM",    value: qcMetrics.medianTpm !== null ? qcMetrics.medianTpm.toFixed(2) : "N/A" },
              { label: "Format",        value: qcMetrics.format },
            ].map(({ label, value }) => (
              <div key={label} className="bg-white rounded p-1.5 border border-blue-100">
                <p className="text-[10px] text-blue-500">{label}</p>
                <p className="text-xs font-semibold text-blue-900 truncate">{value}</p>
              </div>
            ))}
          </div>
          {qcMetrics.hasStatCols && (
            <p className="text-[10px] text-green-700 flex items-center gap-1">
              <Dna className="h-3 w-3" /> DE statistics detected (log2FC / padj) â€” Fisher's exact enrichment will be used
            </p>
          )}
          {qcMetrics.warnings.map((w, i) => (
            <p key={i} className="text-[10px] text-amber-700 flex items-start gap-1">
              <AlertTriangle className="h-3 w-3 mt-0.5 shrink-0" /> {w}
            </p>
          ))}
        </div>
      )}

      {/* Progress */}
      {(phase === "reading" || phase === "uploading" || phase === "processing") && (
        <div className="border border-purple-200 rounded-lg p-4 bg-purple-50 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Loader2 className="h-3.5 w-3.5 text-purple-600 animate-spin" />
              <span className="text-xs sm:text-sm font-medium text-purple-900">{fileName}</span>
              {fileSize && <span className="text-[10px] text-purple-500">{fileSize}</span>}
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
              <p className="text-xs sm:text-sm font-medium text-green-800">RNA analysis complete</p>
              {geneCount > 0 && (
                <p className="text-[10px] sm:text-xs text-green-600">{geneCount.toLocaleString()} genes processed</p>
              )}
            </div>
          </div>
          <Button size="sm" variant="outline" className="text-xs" onClick={reset}>Upload Another</Button>
        </div>
      )}

      {/* Error */}
      {phase === "error" && (
        <div className="border border-red-200 rounded-lg p-4 bg-red-50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
            <p className="text-xs sm:text-sm text-red-700">{uploadError}</p>
          </div>
          <Button size="sm" variant="outline" className="text-xs shrink-0" onClick={reset}>Try Again</Button>
        </div>
      )}

      {/* Accepted formats info */}
      <div className="rounded-lg p-3 bg-gray-50">
        <div className="flex items-center gap-1.5 mb-2">
          <Info className="h-3 w-3 text-muted-foreground" />
          <p className="text-[10px] sm:text-xs font-medium text-muted-foreground">Accepted formats</p>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {FORMATS.map(({ ext, label, tools }) => (
            <div key={ext} className="flex items-start gap-1.5">
              <FileText className="h-2.5 w-2.5 text-purple-400 mt-0.5 shrink-0" />
              <div>
                <p className="text-[10px] font-medium">{label}</p>
                <p className="text-[10px] text-muted-foreground">{ext} Â· {tools}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
