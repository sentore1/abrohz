"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Upload, CheckCircle, XCircle, AlertCircle, Loader2 } from "lucide-react";

interface TestResult {
  step: string;
  status: "pending" | "running" | "success" | "error" | "warning";
  message: string;
  details?: any;
  duration?: number;
}

export default function DebugUploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [testing, setTesting] = useState(false);
  const [results, setResults] = useState<TestResult[]>([]);
  const [summary, setSummary] = useState<string>("");

  const addResult = (result: TestResult) => {
    setResults((prev) => [...prev, result]);
  };

  const updateLastResult = (updates: Partial<TestResult>) => {
    setResults((prev) => {
      const updated = [...prev];
      updated[updated.length - 1] = { ...updated[updated.length - 1], ...updates };
      return updated;
    });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setResults([]);
      setSummary("");
    }
  };

  const runFullTest = async () => {
    if (!file) return;

    setTesting(true);
    setResults([]);
    setSummary("");

    const globalStart = Date.now();

    try {
      // ============================================================
      // TEST 1: File Reading
      // ============================================================
      addResult({
        step: "1. File Reading",
        status: "running",
        message: `Reading ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)...`,
      });

      const start1 = Date.now();
      const fileContent = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error("Failed to read file"));
        reader.readAsText(file);
      });
      const duration1 = Date.now() - start1;

      const lines = fileContent.split("\n");
      const dataLines = lines.filter((l) => l.trim() && !l.startsWith("#"));
      const variantCount = Math.max(0, dataLines.length - 1); // subtract header

      updateLastResult({
        status: "success",
        message: `File read successfully in ${(duration1 / 1000).toFixed(2)}s`,
        details: {
          totalLines: lines.length,
          dataLines: dataLines.length,
          estimatedVariants: variantCount,
          fileSize: `${(file.size / 1024 / 1024).toFixed(2)} MB`,
          firstLine: lines[0]?.substring(0, 100),
          sampleDataLine: dataLines[1]?.substring(0, 100),
        },
        duration: duration1,
      });

      // ============================================================
      // TEST 2: File Format Detection
      // ============================================================
      addResult({
        step: "2. Format Detection",
        status: "running",
        message: "Detecting file format...",
      });

      const start2 = Date.now();
      const firstDataLine = dataLines[0] || "";
      const secondDataLine = dataLines[1] || "";

      let format = "unknown";
      let delimiter = "\t";
      let hasHeader = false;

      // Check if VCF
      if (fileContent.includes("##fileformat=VCF")) {
        format = "VCF";
      }
      // Check if first non-comment line starts with rsID (headerless)
      else if (/^rs\d+/i.test(secondDataLine.split(/[\t,\s;]/)[0])) {
        format = "headerless flat file";
        hasHeader = false;
      }
      // Check header for known columns
      else if (/rsid|snp|chromosome|genotype/i.test(firstDataLine)) {
        format = "flat file with header";
        hasHeader = true;
      }

      // Detect delimiter
      if (firstDataLine.includes("\t")) delimiter = "tab";
      else if (firstDataLine.includes(",")) delimiter = "comma";
      else if (firstDataLine.includes(";")) delimiter = "semicolon";
      else delimiter = "space";

      const duration2 = Date.now() - start2;

      updateLastResult({
        status: "success",
        message: `Format detected: ${format}`,
        details: {
          format,
          delimiter,
          hasHeader,
          headerLine: hasHeader ? firstDataLine.substring(0, 150) : "none",
          sampleData: secondDataLine.substring(0, 150),
        },
        duration: duration2,
      });

      // ============================================================
      // TEST 3: Variant Parsing
      // ============================================================
      addResult({
        step: "3. Variant Parsing",
        status: "running",
        message: "Parsing variants...",
      });

      const start3 = Date.now();
      let validCount = 0;
      let invalidCount = 0;
      const sampleVariants: any[] = [];

      const parseDelimiter = delimiter === "comma" ? "," : delimiter === "semicolon" ? ";" : /[\t\s]+/;

      for (let i = hasHeader ? 1 : 0; i < Math.min(dataLines.length, 1000); i++) {
        const line = dataLines[i];
        const cols = line.split(parseDelimiter);

        if (cols.length >= 4) {
          const rsid = cols[0]?.trim();
          const chrom = cols[1]?.trim();
          const genotype = cols[3]?.trim();

          if (rsid && chrom && genotype && !["--", "00", "NN"].includes(genotype)) {
            validCount++;
            if (sampleVariants.length < 5) {
              sampleVariants.push({
                rsid,
                chromosome: chrom,
                genotype,
                position: cols[2]?.trim(),
              });
            }
          } else {
            invalidCount++;
          }
        }
      }

      const duration3 = Date.now() - start3;
      const parseSuccess = validCount > 0;

      updateLastResult({
        status: parseSuccess ? "success" : "error",
        message: parseSuccess
          ? `Parsed ${validCount} valid variants (${invalidCount} skipped)`
          : "No valid variants found in file",
        details: {
          validVariants: validCount,
          invalidVariants: invalidCount,
          successRate: ((validCount / (validCount + invalidCount)) * 100).toFixed(1) + "%",
          sampleVariants,
        },
        duration: duration3,
      });

      if (!parseSuccess) {
        throw new Error("Parsing failed: no valid variants found");
      }

      // ============================================================
      // TEST 4: Contabo API Health Check
      // ============================================================
      addResult({
        step: "4. Contabo API Health",
        status: "running",
        message: "Checking Contabo API connection...",
      });

      const start4 = Date.now();
      try {
        const healthRes = await fetch("http://127.0.0.1:3002/api/health", {
          signal: AbortSignal.timeout(5000),
        });

        const duration4 = Date.now() - start4;

        if (!healthRes.ok) {
          updateLastResult({
            status: "error",
            message: `Contabo API returned ${healthRes.status}`,
            details: {
              status: healthRes.status,
              statusText: healthRes.statusText,
            },
            duration: duration4,
          });
        } else {
          const health = await healthRes.json();
          updateLastResult({
            status: "success",
            message: `Contabo API is running (${health.capacity?.variants_in_db?.toLocaleString() || 0} variants in DB)`,
            details: health,
            duration: duration4,
          });
        }
      } catch (err: any) {
        const duration4 = Date.now() - start4;
        updateLastResult({
          status: "error",
          message: `Contabo API not reachable: ${err.message}`,
          details: {
            error: err.message,
            code: err.code,
            errno: err.errno,
          },
          duration: duration4,
        });
      }

      // ============================================================
      // TEST 5: Upload to Next.js API
      // ============================================================
      addResult({
        step: "5. Upload to Next.js API",
        status: "running",
        message: "Uploading to /api/analyze-dna...",
      });

      const start5 = Date.now();
      try {
        const uploadRes = await fetch("/api/analyze-dna", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileContent }),
          signal: AbortSignal.timeout(30000),
        });

        const duration5 = Date.now() - start5;

        if (!uploadRes.ok) {
          const errorText = await uploadRes.text();
          updateLastResult({
            status: "error",
            message: `Upload failed: ${uploadRes.status}`,
            details: {
              status: uploadRes.status,
              statusText: uploadRes.statusText,
              error: errorText.substring(0, 500),
            },
            duration: duration5,
          });
        } else {
          const uploadData = await uploadRes.json();
          updateLastResult({
            status: "success",
            message: `Upload successful - Analysis ID: ${uploadData.analysis_id}`,
            details: uploadData,
            duration: duration5,
          });

          // ============================================================
          // TEST 6: Poll for Analysis Progress
          // ============================================================
          addResult({
            step: "6. Analysis Progress",
            status: "running",
            message: "Waiting for analysis to complete...",
          });

          const start6 = Date.now();
          const analysisId = uploadData.analysis_id;
          let pollCount = 0;
          const maxPolls = 180; // 6 minutes max (enough for 1M variants)

          const pollInterval = setInterval(async () => {
            pollCount++;

            try {
              const controller = new AbortController();
              const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout per poll
              
              const progressRes = await fetch(`/api/analysis-progress?id=${analysisId}`, {
                signal: controller.signal,
              });
              
              clearTimeout(timeoutId);
              
              if (!progressRes.ok) {
                // Don't fail immediately on first error - Contabo might be busy
                if (pollCount > 5) {  // Only fail after 5+ failed polls
                  clearInterval(pollInterval);
                  updateLastResult({
                    status: "error",
                    message: `Failed to fetch progress (HTTP ${progressRes.status})`,
                    duration: Date.now() - start6,
                  });
                  return;
                }
                // Just log and continue polling
                console.warn(`[Test] Progress poll failed (attempt ${pollCount}): ${progressRes.status}`);
                return;
              }

              const progressData = await progressRes.json();
              const { status, progress } = progressData;

              // Update message
              updateLastResult({
                status: "running",
                message: `${progress?.phase || "processing"}: ${progress?.message || "Working..."} (${progress?.pct || 0}%)`,
                details: progressData,
              });

              if (status === "completed") {
                clearInterval(pollInterval);
                const duration6 = Date.now() - start6;
                updateLastResult({
                  status: "success",
                  message: `Analysis complete! Found ${progressData.results?.batch_info?.total_variants || 0} variants`,
                  details: progressData,
                  duration: duration6,
                });

                // ============================================================
                // TEST 7: Verify Results
                // ============================================================
                addResult({
                  step: "7. Results Verification",
                  status: "running",
                  message: "Verifying results...",
                });

                const start7 = Date.now();
                const sections = [
                  "health_insights",
                  "drug_response",
                  "fitness_recommendations",
                  "nutrition_advice",
                  "longevity_aging",
                  "reproductive_health",
                  "exercise_genomics",
                  "environmental_sensitivity",
                  "food_sensitivities",
                ];

                const sectionCounts: Record<string, number> = {};
                let totalResults = 0;

                for (const section of sections) {
                  const count = Object.keys(progressData.results?.[section] || {}).length;
                  sectionCounts[section] = count;
                  totalResults += count;
                }

                const duration7 = Date.now() - start7;
                const hasResults = totalResults > 0;

                updateLastResult({
                  status: hasResults ? "success" : "warning",
                  message: hasResults
                    ? `Found ${totalResults} significant variants across ${sections.length} categories`
                    : "No significant variants found in results",
                  details: {
                    totalResults,
                    sectionCounts,
                    batchInfo: progressData.results?.batch_info,
                  },
                  duration: duration7,
                });

                // Final summary
                const totalDuration = Date.now() - globalStart;
                setSummary(
                  `✅ All tests complete in ${(totalDuration / 1000).toFixed(1)}s\n\n` +
                    `File: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)\n` +
                    `Variants: ${variantCount.toLocaleString()}\n` +
                    `Results: ${totalResults} significant variants\n` +
                    `Coverage: ${progressData.results?.batch_info?.db_coverage_pct || 0}%`
                );
              } else if (status === "error") {
                clearInterval(pollInterval);
                updateLastResult({
                  status: "error",
                  message: `Analysis failed: ${progress?.message || "Unknown error"}`,
                  details: progressData,
                  duration: Date.now() - start6,
                });
              } else if (pollCount >= maxPolls) {
                clearInterval(pollInterval);
                updateLastResult({
                  status: "error",
                  message: "Analysis timeout (6 minutes)",
                  duration: Date.now() - start6,
                });
              }
            } catch (err: any) {
              // Handle timeout and network errors gracefully
              const isTimeout = err.name === 'AbortError' || err.message?.includes('aborted');
              
              if (isTimeout) {
                console.warn(`[Test] Progress poll timeout (attempt ${pollCount})`);
              } else {
                console.warn(`[Test] Progress poll error (attempt ${pollCount}):`, err.message);
              }
              
              // Don't fail on transient errors - only after 5+ failures
              if (pollCount > 5) {
                clearInterval(pollInterval);
                updateLastResult({
                  status: "error",
                  message: `Polling error: ${err.message}`,
                  duration: Date.now() - start6,
                });
              }
            }
          }, 2000); // Poll every 2 seconds
        }
      } catch (err: any) {
        const duration5 = Date.now() - start5;
        updateLastResult({
          status: "error",
          message: `Upload error: ${err.message}`,
          details: {
            error: err.message,
            code: err.code,
            cause: err.cause?.message,
          },
          duration: duration5,
        });
      }
    } catch (err: any) {
      addResult({
        step: "Error",
        status: "error",
        message: `Test failed: ${err.message}`,
        details: { error: err.message, stack: err.stack },
      });
    } finally {
      setTesting(false);
    }
  };

  const getStatusIcon = (status: TestResult["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case "error":
        return <XCircle className="h-5 w-5 text-red-600" />;
      case "warning":
        return <AlertCircle className="h-5 w-5 text-yellow-600" />;
      case "running":
        return <Loader2 className="h-5 w-5 text-blue-600 animate-spin" />;
      default:
        return <div className="h-5 w-5 rounded-full border-2 border-gray-300" />;
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold mb-2">DNA Upload Debug Tool</h1>
        <p className="text-muted-foreground">
          Upload a DNA file to test the complete analysis pipeline and diagnose issues
        </p>
      </div>

      {/* File Upload */}
      <div className="border-2 border-dashed rounded-lg p-8 mb-6 text-center">
        <Upload className="h-12 w-12 mx-auto mb-4 text-gray-400" />
        <label htmlFor="debug-file" className="cursor-pointer">
          <div className="text-sm font-medium mb-2">
            {file ? file.name : "Click to select DNA file"}
          </div>
          {file && (
            <div className="text-xs text-muted-foreground mb-4">
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </div>
          )}
          <Button variant="outline" disabled={testing} asChild>
            <span>Select File</span>
          </Button>
          <input
            id="debug-file"
            type="file"
            className="hidden"
            accept=".txt,.vcf,.csv,.tsv"
            onChange={handleFileSelect}
          />
        </label>
      </div>

      {/* Run Test Button */}
      {file && !testing && (
        <Button onClick={runFullTest} className="w-full mb-6" size="lg">
          Run Full Diagnostic Test
        </Button>
      )}

      {/* Test Results */}
      {results.length > 0 && (
        <div className="space-y-4 mb-6">
          <h2 className="text-xl font-bold">Test Results</h2>
          {results.map((result, index) => (
            <div
              key={index}
              className="border rounded-lg p-4 bg-card"
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5">{getStatusIcon(result.status)}</div>
                <div className="flex-1">
                  <div className="font-medium">{result.step}</div>
                  <div className="text-sm text-muted-foreground mt-1">
                    {result.message}
                  </div>
                  {result.duration && (
                    <div className="text-xs text-muted-foreground mt-1">
                      Duration: {(result.duration / 1000).toFixed(2)}s
                    </div>
                  )}
                  {result.details && (
                    <details className="mt-2">
                      <summary className="text-xs font-mono cursor-pointer text-blue-600">
                        View Details
                      </summary>
                      <pre className="text-xs bg-muted p-2 rounded mt-2 overflow-auto max-h-64">
                        {JSON.stringify(result.details, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary */}
      {summary && (
        <div className="border rounded-lg p-4 bg-green-50 dark:bg-green-950">
          <h2 className="text-xl font-bold mb-2 text-green-800 dark:text-green-200">
            Summary
          </h2>
          <pre className="text-sm whitespace-pre-wrap text-green-700 dark:text-green-300">
            {summary}
          </pre>
        </div>
      )}

      {/* Help Text */}
      <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
        <h3 className="font-bold mb-2 text-blue-900 dark:text-blue-100">
          How to use this tool:
        </h3>
        <ol className="text-sm space-y-1 text-blue-800 dark:text-blue-200 list-decimal list-inside">
          <li>Select your DNA file (1M variant file recommended)</li>
          <li>Click "Run Full Diagnostic Test"</li>
          <li>Watch each test step complete</li>
          <li>Expand "View Details" to see technical information</li>
          <li>Check the summary for overall results</li>
        </ol>
        <p className="text-sm mt-3 text-blue-800 dark:text-blue-200">
          This tool will identify exactly where the upload process is failing.
        </p>
      </div>
    </div>
  );
}
