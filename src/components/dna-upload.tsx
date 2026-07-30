"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "./ui/button";
import { Upload, FileText, X, Check, Loader2, Dna } from "lucide-react";
import { useToast } from "./ui/use-toast";

const readFileAsText = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload  = () => resolve(reader.result as string);
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsText(file);
  });

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024)     return bytes + " bytes";
  if (bytes < 1048576)  return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / 1048576).toFixed(1) + " MB";
};

type Phase = "idle" | "reading" | "uploading" | "processing" | "done" | "error";

interface ProgressState {
  phase:   string;
  pct:     number;
  message: string;
}

export default function DnaUpload({
  onUploadSuccess,
}: {
  onUploadSuccess?: () => void;
} = {}) {
  const [phase, setPhase]               = useState<Phase>("idle");
  const [fileName, setFileName]         = useState<string | null>(null);
  const [fileSize, setFileSize]         = useState<string | null>(null);
  const [uploadError, setUploadError]   = useState<string | null>(null);
  const [analysisId, setAnalysisId]     = useState<string | null>(null);
  const [progress, setProgress]         = useState<ProgressState>({ phase: "queued", pct: 0, message: "Starting..." });
  const [variantCount, setVariantCount] = useState(0);
  const pollRef                         = useRef<ReturnType<typeof setInterval> | null>(null);
  const { toast } = useToast();

  // ── Polling for progress ─────────────────────────────────
  useEffect(() => {
    if (!analysisId || phase === "done" || phase === "error") return;

    const startPolling = () => {
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = setInterval(async () => {
        // Don't poll while tab is hidden — saves requests
        if (document.hidden) return;
        try {
          const res  = await fetch(`/api/analysis-progress?id=${analysisId}`);
          if (!res.ok) {
            console.warn(`[Progress] Poll failed: ${res.status} ${res.statusText}`);
            return;
          }
          const data = await res.json();

          if (data.progress) setProgress(data.progress);

          if (data.status === "completed") {
            clearInterval(pollRef.current!);
            setPhase("done");
            setProgress({ phase: "done", pct: 100, message: "Analysis complete!" });
            toast({ title: "Analysis complete", description: "Your DNA results are ready." });
            setTimeout(() => {
              onUploadSuccess ? onUploadSuccess() : window.location.reload();
            }, 1500);
          } else if (data.status === "error") {
            clearInterval(pollRef.current!);
            setPhase("error");
            setUploadError(data.progress?.message || "Analysis failed");
          }
        } catch (err: any) {
          console.warn(`[Progress] Poll error:`, err.message);
          // Don't stop polling on transient errors
        }
      }, 2000);
    };

    startPolling();

    // Resume polling immediately when tab becomes visible again
    const onVisibility = () => { if (!document.hidden) startPolling(); };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [analysisId, phase]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    setFileSize(formatFileSize(file.size));
    setUploadError(null);
    setPhase("reading");

    try {
      const fileSizeMB = file.size / (1024 * 1024);
      const USE_STREAMING = fileSizeMB > 15; // Use streaming for files > 15MB (~400K+ variants)

      if (USE_STREAMING) {
        // ── STREAMING MODE: For large files, bypass Next.js and go direct to Contabo ──
        console.log(`[Upload] Using streaming mode for ${fileSizeMB.toFixed(1)} MB file (${file.size.toLocaleString()} bytes)`);
        setProgress({ phase: "uploading", pct: 5, message: "Preparing large file upload..." });
        setPhase("uploading");

        // First, create an analysis record via Next.js
        const initResponse = await fetch("/api/analyze-dna/init", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ file_size: file.size, file_name: file.name }),
        });

        if (!initResponse.ok) {
          throw new Error("Failed to initialize analysis");
        }

        const { analysis_id } = await initResponse.json();
        setAnalysisId(analysis_id);
        
        console.log(`[Upload] Analysis ID: ${analysis_id}`);
        setProgress({ phase: "uploading", pct: 10, message: "Streaming file to server..." });

        // Stream file content line by line to Contabo
        const fileContent = await readFileAsText(file);
        
        // Count variants
        let variantCount = 0;
        for (const line of fileContent.split('\n')) {
          const trimmed = line.trim();
          if (trimmed && !trimmed.startsWith('#') && /^rs\d+/i.test(trimmed)) {
            variantCount++;
          }
        }
        setVariantCount(variantCount);
        
        console.log(`[Upload] Counted ${variantCount.toLocaleString()} variants, sending to Contabo...`);
        setProgress({ phase: "processing", pct: 15, message: `Uploading ${variantCount.toLocaleString()} variants...` });

        // Send directly to Contabo as compact text
        const compactLines: string[] = [];
        const lines = fileContent.split('\n');
        let headerSkipped = false;
        
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || trimmed.startsWith('#')) continue;
          
          // Skip header if present
          if (!headerSkipped) {
            const firstCol = trimmed.split(/[\t,\s]/)[0];
            if (!/^rs\d+$/i.test(firstCol)) {
              headerSkipped = true;
              continue;
            }
            headerSkipped = true;
          }
          
          const parts = trimmed.split(/[\t,\s]+/);
          if (parts.length >= 4) {
            const rsid = parts[0]?.trim();
            const chrom = parts[1]?.trim().replace(/^chr/i, '');
            const pos = parts[2]?.trim();
            const geno = parts[3]?.trim();
            if (rsid && chrom && geno && !['--', '00', 'NN', '..'].includes(geno)) {
              compactLines.push(`${rsid}\t${chrom}\t${pos}\t${geno}`);
            }
          }
        }

        const compactBody = compactLines.join('\n');
        console.log(`[Upload] Sending ${compactLines.length.toLocaleString()} variants (${(compactBody.length / 1024 / 1024).toFixed(1)} MB) to Contabo...`);

        // Update analysis record with variant count before sending to Contabo
        await fetch("/api/analyze-dna/update-progress", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            analysis_id,
            progress: {
              phase: "uploading",
              pct: 20,
              message: `Sending ${compactLines.length.toLocaleString()} variants to analysis server...`,
            },
          }),
        });

        // Now send to Contabo for processing
        const contaboResponse = await fetch("http://127.0.0.1:3002/api/analyze", {
          method: "POST",
          headers: {
            "Content-Type": "text/plain",
            "X-API-Key": "4dna-local-dev-key-2026",
            "X-Client-Id": analysis_id,
          },
          body: compactBody,
        });

        if (!contaboResponse.ok) {
          throw new Error(`Contabo API error: ${contaboResponse.status}`);
        }

        console.log(`[Upload] Contabo accepted request, reading NDJSON stream...`);
        setProgress({ phase: "processing", pct: 25, message: "Processing variants..." });

        // Read NDJSON stream from Contabo
        const reader = contaboResponse.body?.getReader();
        const decoder = new TextDecoder();
        
        if (!reader) {
          throw new Error("No response stream from Contabo");
        }

        let buffer = '';
        let resultsReceived = 0;
        let stats = null;
        
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          
          buffer += decoder.decode(value, { stream: true });
          const jsonLines = buffer.split('\n');
          buffer = jsonLines.pop() || '';
          
          for (const jsonLine of jsonLines) {
            if (!jsonLine.trim()) continue;
            
            try {
              const data = JSON.parse(jsonLine);
              
              if (data._stats) {
                stats = data._stats;
                console.log(`[Upload] Contabo stats:`, stats);
              } else if (data._error) {
                throw new Error(`Contabo error: ${data._error}`);
              } else {
                resultsReceived++;
                
                // Update progress every 50K results
                if (resultsReceived % 50000 === 0) {
                  const pct = Math.min(90, 25 + Math.floor((resultsReceived / compactLines.length) * 65));
                  setProgress({
                    phase: "processing",
                    pct,
                    message: `Processed ${resultsReceived.toLocaleString()} / ${compactLines.length.toLocaleString()} variants...`,
                  });
                  
                  // Update DB
                  fetch("/api/analyze-dna/update-progress", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                      analysis_id,
                      progress: { phase: "processing", pct, message: `Processed ${resultsReceived.toLocaleString()} variants...` },
                    }),
                  }).catch(() => {});
                }
              }
            } catch (e) {
              console.warn('[Upload] Failed to parse NDJSON line:', jsonLine.substring(0, 100));
            }
          }
        }

        if (!stats) {
          throw new Error("No stats received from Contabo");
        }

        console.log(`[Upload] Streaming complete! ${resultsReceived} results, ${stats.coverage_pct}% coverage`);
        setProgress({ phase: "saving", pct: 95, message: "Finalizing analysis..." });

        // Build variants array for categorization
        const variants = compactLines.map(line => {
          const [rsid, chromosome, position, genotype] = line.split('\t');
          return {
            rsid,
            chromosome,
            position: parseInt(position) || 1,
            genotype,
          };
        });

        console.log(`[Upload] Sending ${variants.length.toLocaleString()} variants to /complete for categorization...`);

        // Mark as complete and process variants
        await fetch("/api/analyze-dna/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ 
            analysis_id, 
            stats,
            variants,  // ← NOW INCLUDES VARIANTS!
          }),
        });

        setPhase("done");
        setProgress({ phase: "done", pct: 100, message: "Analysis complete!" });
        toast({ title: "Analysis complete", description: `Analyzed ${stats.total_variants.toLocaleString()} variants.` });
        
        setTimeout(() => {
          onUploadSuccess ? onUploadSuccess() : window.location.reload();
        }, 1500);

      } else {
        // ── LEGACY MODE: For small files (<20MB), load into memory ──
        setProgress({ phase: "reading", pct: 5, message: "Reading file..." });
        const fileContent = await readFileAsText(file);

        // Count variants for display - avoid creating large intermediate arrays
        let lineCount = 0;
        let charPos = 0;
        while (charPos < fileContent.length) {
          const nextNewline = fileContent.indexOf('\n', charPos);
          if (nextNewline === -1) {
            if (charPos < fileContent.length && fileContent.slice(charPos).trim()) lineCount++;
            break;
          }
          const line = fileContent.slice(charPos, nextNewline).trim();
          if (line && !line.startsWith('#')) lineCount++;
          charPos = nextNewline + 1;
        }
        setVariantCount(Math.max(0, lineCount - 1)); // Subtract header line

        setPhase("uploading");
        setProgress({ phase: "uploading", pct: 10, message: "Uploading..." });

        // Send to Next.js API which will handle Contabo communication and DB records
        const response = await fetch("/api/analyze-dna", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ fileContent }),
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Upload failed");
        }

        // Non-blocking: server returned immediately with analysis_id
        setAnalysisId(data.analysis_id);
        setPhase("processing");
        setProgress({ phase: "lookup", pct: 15, message: "Queued for analysis..." });
      }

    } catch (error: any) {
      console.error("Upload error:", error);
      setPhase("error");
      setUploadError(error.message);
      toast({ title: "Upload failed", description: error.message, variant: "destructive" });
    }
  };

  // ── Render ────────────────────────────────────────────────
  const isActive = phase === "reading" || phase === "uploading" || phase === "processing";

  const phaseLabel: Record<string, string> = {
    queued:     "Queued",
    lookup:     "Looking up variants",
    ai_analysis:"AI Analysis",
    saving:     "Saving results",
    done:       "Complete",
    error:      "Error",
  };

  return (
    <div className="border rounded-lg p-4">
      <div className="flex items-center gap-2 mb-3">
        <Dna className="h-4 w-4 text-blue-600" />
        <h3 className="font-medium">Upload DNA Data</h3>
      </div>

      {phase === "done" ? (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-green-700">
            <Check className="h-4 w-4" />
            <span>Analysis Complete</span>
          </div>
          <p className="text-xs text-muted-foreground">
            {variantCount.toLocaleString()} variants analysed
          </p>
        </div>

      ) : isActive ? (
        <div className="space-y-3">
          {/* Progress bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>{phaseLabel[progress.phase] || progress.phase}</span>
              <span>{progress.pct}%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                style={{ width: `${progress.pct}%` }}
              />
            </div>
            <p className="text-xs text-muted-foreground">{progress.message}</p>
          </div>

          {fileName && (
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <FileText className="h-3 w-3" />
              {fileName} ({fileSize}) · {variantCount.toLocaleString()} variants
            </div>
          )}
        </div>

      ) : (
        <div className="space-y-3">
          <div className="text-sm text-muted-foreground">
            Supports: 23andMe, AncestryDNA, MyHeritage (.txt), FTDNA (.csv), Clinical labs (.vcf)
          </div>

          <label
            htmlFor="dna-file"
            className="flex items-center justify-center w-full h-20 border-2 border-dashed rounded cursor-pointer hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4" />
              <span className="text-sm">Click to upload DNA file</span>
            </div>
            <input
              id="dna-file"
              type="file"
              className="hidden"
              accept=".txt,.vcf,.csv,.tsv"
              onChange={handleFileUpload}
            />
          </label>

          {uploadError && (
            <div className="text-xs text-red-600 flex items-center gap-1">
              <X className="h-3 w-3" />
              {uploadError}
              <button
                className="ml-2 underline"
                onClick={() => { setPhase("idle"); setUploadError(null); }}
              >
                Try again
              </button>
            </div>
          )}

          {fileName && phase === "error" && (
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <FileText className="h-3 w-3" />
              {fileName} ({fileSize})
            </div>
          )}
        </div>
      )}
    </div>
  );
}
