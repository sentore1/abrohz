import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { getActiveAIProvider, callAI, AIMessage } from "@/lib/ai-provider";
import { jsonrepair } from "jsonrepair";
import {
  analyzeWithContabo,
  contaboResultsToAnalysisFormat,
  type VariantLookupInput,
} from "@/lib/variant-client";
import { isVcfContent, parseVcf, vcfToGeneticData } from "@/lib/vcf-parser";
import { parseCnvs, isPharmacogenomicCnv } from "@/lib/bioinformatics/cnv-parser";
import {
  createAnalysis,
  getLatestAnalysis,
  updateAnalysis,
} from "@/lib/analyses-client";
import { parseWithRust, isRustParserAvailable } from "@/lib/rust-parser-client";
import { buildGenotypeCalls, buildExtendedGenotypeCalls } from "@/lib/cdss/pgx-genotype-mapper";
import { runFullCdss } from "@/lib/cdss/cdss-engine";
import { getAllCpicRecommendations, getActionableRecommendations, getPhenotype } from "@/lib/cdss/cpic-engine";
import { matchTherapies } from "@/lib/cdss/therapy-matcher";
import { generatePgxReport } from "@/lib/cdss/pgx-report-generator";
import { enrichAnalysisSectionWithConfidence } from "@/lib/ai-confidence";
import { enqueueAnalysis } from "@/lib/analysis-queue";
import { findTrialsForAllMatches } from "@/lib/clinicaltrials-client";

// App Router route segment config
export const maxDuration = 300; // 5 minutes for large files (3B variants)
// Force Node.js runtime   Edge Runtime blocks outbound TCP to localhost
export const runtime = 'nodejs';

// ─────────────────────────────────────────────────────────────
// STREAMING UPLOAD HANDLER for 3B+ variants
// Processes file line-by-line without loading into memory
// ─────────────────────────────────────────────────────────────
async function handleStreamingUpload(request: NextRequest, userId: string) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const fileSizeGB = file.size / (1024 * 1024 * 1024);
    console.log(`[Analyze] Streaming upload: ${file.name}, size: ${fileSizeGB.toFixed(2)} GB`);

    // Create pending analysis record
    const pendingAnalysis = await createAnalysis(userId, {
      progress: {
        phase:      "streaming",
        pct:        0,
        message:    `Streaming ${file.name} (${fileSizeGB.toFixed(1)} GB)...`,
        started_at: new Date().toISOString(),
      },
    });

    if (!pendingAnalysis) {
      return NextResponse.json(
        { error: "Failed to create analysis record" },
        { status: 500 }
      );
    }

    // Process in background
    processStreamingFile({
      analysisId: pendingAnalysis.id,
      userId,
      file,
    }).catch((err) => {
      console.error(`[Analysis ${pendingAnalysis.id}] Streaming error:`, err);
    });

    return NextResponse.json({
      analysis_id:    pendingAnalysis.id,
      status:         "streaming",
      file_size_gb:   fileSizeGB,
      message:        "Streaming upload started. Poll GET /api/analyze-dna for progress.",
    });

  } catch (error: any) {
    console.error("[Streaming] Upload error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// ─────────────────────────────────────────────────────────────
// Process streaming file line-by-line (supports 3B variants)
// ─────────────────────────────────────────────────────────────
async function processStreamingFile({
  analysisId,
  userId,
  file,
}: {
  analysisId: string;
  userId:     string;
  file:       File;
}) {
  const { updateAnalysis: updateLocalAnalysis } = await import("@/lib/analyses-client");

  try {
    const stream = file.stream();
    const reader = stream.getReader();
    const decoder = new TextDecoder();

    let buffer = '';
    let lineNumber = 0;
    let validVariants = 0;
    let headerDetected = false;
    let isHeaderless = false;
    let delimiter: string | RegExp = '\t';
    let rsidIdx = 0, chromIdx = 1, posIdx = 2, genotypeIdx = 3;

    const originalGeneticData: Record<string, any> = {};
    const BATCH_SIZE = 100_000; // Send to Contabo every 100K variants
    let currentBatch: VariantLookupInput[] = [];

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        lineNumber++;
        const trimmed = line.trim();

        // Skip empty lines and comments
        if (!trimmed || trimmed.startsWith('#')) continue;

        // Detect header on first data line
        if (!headerDetected) {
          const firstCol = trimmed.split(/[\t,\s;]/)[0];
          isHeaderless = /^rs\d+$/i.test(firstCol);

          if (!isHeaderless) {
            // Parse header to find column indices
            const headerCols = trimmed.split(/[\t,]/);
            const findCol = (names: string[]) => {
              for (const name of names) {
                const i = headerCols.findIndex((c) => c.toLowerCase().trim() === name.toLowerCase());
                if (i !== -1) return i;
              }
              return -1;
            };

            rsidIdx = findCol(["rsid", "rs", "snp"]);
            chromIdx = findCol(["chromosome", "chr", "chrom"]);
            posIdx = findCol(["position", "pos", "bp"]);
            genotypeIdx = findCol(["genotype", "allele", "gt"]);

            if (rsidIdx === -1 || chromIdx === -1 || genotypeIdx === -1) {
              // Fallback to positional
              rsidIdx = 0; chromIdx = 1; posIdx = 2; genotypeIdx = 3;
            }

            headerDetected = true;
            continue; // Skip header line
          }

          headerDetected = true;
        }

        // Parse variant
        const cols = trimmed.split(/[\t,\s;]/);
        if (cols.length <= Math.max(rsidIdx, chromIdx, genotypeIdx)) continue;

        const rsid = cols[rsidIdx]?.trim();
        const chrom = cols[chromIdx]?.trim().replace(/^chr/i, '').replace(/[^0-9XYxy]/g, '');
        const posStr = posIdx !== -1 ? cols[posIdx]?.trim() : '';
        const genotype = cols[genotypeIdx]?.trim();

        if (!rsid || !chrom || !genotype) continue;
        if (['--', '00', '..', 'NN'].includes(genotype)) continue;

        const cleanRsid = rsid.replace(/[^a-zA-Z0-9:_-]/g, '');
        const cleanGenotype = genotype.replace(/[^ATCGID\/-]/g, '').toUpperCase().replace(/[/-]/g, '');

        if (!cleanRsid || !cleanGenotype) continue;

        const position = posStr ? parseInt(posStr.replace(/[^0-9]/g, '')) || 1 : 1;

        originalGeneticData[cleanRsid] = {
          chromosome: chrom,
          position,
          genotype: cleanGenotype,
          original_rsid: rsid,
        };

        currentBatch.push({
          rsid: cleanRsid,
          chromosome: chrom,
          position,
          genotype: cleanGenotype,
        });

        validVariants++;

        // Process batch when full
        if (currentBatch.length >= BATCH_SIZE) {
          await processBatch(analysisId, userId, currentBatch, validVariants);
          currentBatch = [];
        }

        // Progress update every 100K
        if (validVariants % 100_000 === 0) {
          const pct = Math.min(90, Math.floor(validVariants / 10_000)); // Rough estimate
          await updateLocalAnalysis(analysisId, {
            results: {
              progress: {
                phase: "streaming",
                pct,
                message: `Parsed ${validVariants.toLocaleString()} variants...`,
                updated_at: new Date().toISOString(),
              },
            },
          });
        }
      }
    }

    // Process remaining buffer
    if (buffer.trim()) {
      // Parse final line (same logic as above)
      const trimmed = buffer.trim();
      if (trimmed && !trimmed.startsWith('#')) {
        const cols = trimmed.split(/[\t,\s;]/);
        if (cols.length > Math.max(rsidIdx, chromIdx, genotypeIdx)) {
          const rsid = cols[rsidIdx]?.trim();
          const chrom = cols[chromIdx]?.trim().replace(/^chr/i, '').replace(/[^0-9XYxy]/g, '');
          const posStr = posIdx !== -1 ? cols[posIdx]?.trim() : '';
          const genotype = cols[genotypeIdx]?.trim();

          if (rsid && chrom && genotype && !['--', '00', '..', 'NN'].includes(genotype)) {
            const cleanRsid = rsid.replace(/[^a-zA-Z0-9:_-]/g, '');
            const cleanGenotype = genotype.replace(/[^ATCGID\/-]/g, '').toUpperCase().replace(/[/-]/g, '');

            if (cleanRsid && cleanGenotype) {
              const position = posStr ? parseInt(posStr.replace(/[^0-9]/g, '')) || 1 : 1;
              originalGeneticData[cleanRsid] = {
                chromosome: chrom,
                position,
                genotype: cleanGenotype,
                original_rsid: rsid,
              };
              currentBatch.push({
                rsid: cleanRsid,
                chromosome: chrom,
                position,
                genotype: cleanGenotype,
              });
              validVariants++;
            }
          }
        }
      }
    }

    // Process final batch
    if (currentBatch.length > 0) {
      await processBatch(analysisId, userId, currentBatch, validVariants);
    }

    console.log(`[Analysis ${analysisId}] Streaming complete: ${validVariants.toLocaleString()} variants`);

    // Now run full analysis
    await runAnalysis({
      analysisId,
      userId,
      originalGeneticData,
      validVariants,
      dataLinesCount: validVariants,
    });

  } catch (error: any) {
    console.error(`[Analysis ${analysisId}] Streaming failed:`, error);
    await updateLocalAnalysis(analysisId, {
      status: 'error',
      results: {
        progress: {
          phase: 'error',
          pct: 0,
          message: error.message || 'Streaming failed',
        },
      },
    });
  }
}

// Helper: Process a batch of variants
async function processBatch(
  analysisId: string,
  userId: string,
  batch: VariantLookupInput[],
  totalProcessed: number
) {
  // This can optionally send batches to Contabo in real-time
  // For now, we accumulate and process at the end
  // Future optimization: stream directly to Contabo API
  console.log(`[Analysis ${analysisId}] Batch processed: ${batch.length} variants (${totalProcessed.toLocaleString()} total)`);
}

// ─────────────────────────────────────────────────────────────
// POST /api/analyze-dna
// Non-blocking: creates a DB record and returns analysis_id
// immediately. Processing continues in the background.
// ─────────────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const contentType = request.headers.get("content-type") || "";

    // ── STREAMING MODE: FormData with file upload (supports 3B+ variants) ───
    if (contentType.includes("multipart/form-data")) {
      return handleStreamingUpload(request, user.id);
    }

    // ── LEGACY MODE: JSON payload (max 100MB, ~1M variants) ────────────────
    const { fileContent } = await request.json();

    if (!fileContent?.trim()) {
      return NextResponse.json({ error: "No DNA data provided" }, { status: 400 });
    }

    console.log(`[Analyze] Received file content: ${(fileContent.length / 1024 / 1024).toFixed(2)} MB`);

      // ── Parse file (Try Rust first, fall back to Node.js) ───────────
    let parseResult: any;
    
    // Try Rust parser for large files (>50K chars / ~10K variants)
    if (fileContent.length > 50000) {
      console.log('[Analyze] Attempting Rust parser for large file...');
      const rustResult = await parseWithRust(fileContent);
      
      if (rustResult.success) {
        // Rust parser succeeded!
        parseResult = {
          success: true,
          originalGeneticData: rustResult.original_genetic_data,
          validVariants: rustResult.valid_variants,
          dataLinesCount: rustResult.data_lines_count,
          fileFormat: rustResult.file_format,
        };
        console.log(`[Analyze] ✅ Rust parser: ${rustResult.parse_time_ms}ms (${Math.round(rustResult.valid_variants / (rustResult.parse_time_ms / 1000)).toLocaleString()} variants/sec)`);
      } else {
        // Rust parser failed, fall back to Node.js
        console.log('[Analyze] Rust parser unavailable, falling back to Node.js parser...');
        parseResult = parseDnaFile(fileContent);
      }
    } else {
      // Small file - use Node.js parser directly
      parseResult = parseDnaFile(fileContent);
    }

    if (!parseResult.success) {
      return NextResponse.json({ error: parseResult.error }, { status: 400 });
    }

    const { originalGeneticData, validVariants, dataLinesCount } = parseResult;

    if (validVariants === 0) {
      return NextResponse.json(
        { error: "No valid variants found in the file." },
        { status: 400 }
      );
    }

    // ── Create pending analysis record   LOCAL PostgreSQL ────
    const pendingAnalysis = await createAnalysis(user.id, {
      progress: {
        phase:      "queued",
        pct:        0,
        message:    "Starting analysis...",
        started_at: new Date().toISOString(),
      },
    });

    if (!pendingAnalysis) {
      return NextResponse.json(
        { error: "Failed to create analysis record. Is contabo-api running?" },
        { status: 500 }
      );
    }

    // ── Queue the analysis (tracked, retryable, crash-resistant) ──
    enqueueAnalysis(user.id, 'dna', async () => {
      await runAnalysis({
        analysisId:         pendingAnalysis.id,
        userId:             user.id,
        originalGeneticData,
        validVariants,
        dataLinesCount,
        // Pass raw VCF text so the CNV parser can extract copy numbers
        vcfContent: parseResult.fileFormat === 'vcf' ? fileContent : undefined,
      });
    });

    return NextResponse.json({
      analysis_id:    pendingAnalysis.id,
      status:         "processing",
      total_variants: validVariants,
      message:        `Analysis started for ${validVariants} variants. Poll GET /api/analyze-dna for progress.`,
    });

  } catch (error) {
    console.error("Error in analyze-dna POST:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}

// ─────────────────────────────────────────────────────────────
// GET /api/analyze-dna
// Returns the latest analysis (or a specific one via ?id=...)
// ─────────────────────────────────────────────────────────────
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const analysisId = searchParams.get("id");

    // Read from local PostgreSQL (not Supabase)
    let analysis: any;
    if (analysisId) {
      // Get specific analysis   use getLatestAnalysis with user filter via contabo
      const res = await fetch(
        `${process.env.CONTABO_API_URL || 'http://127.0.0.1:3002'}/api/analyses/${user.id}?limit=20`,
        { headers: { 'X-API-Key': process.env.CONTABO_API_KEY || '4dna-local-dev-key-2026' } }
      );
      if (res.ok) {
        const all = await res.json() as any[];
        analysis = Array.isArray(all)
          ? all.find((a: any) => a.id === analysisId) || all[0]
          : all;
      }
    } else {
      analysis = await getLatestAnalysis(user.id);
    }

    if (!analysis) {
      return NextResponse.json({ error: "No analysis results found" }, { status: 404 });
    }

    return NextResponse.json({
      results:    analysis.results,
      status:     analysis.status,
      created_at: analysis.created_at,
      updated_at: analysis.updated_at,
    });

  } catch (error) {
    console.error("Error retrieving DNA analysis:", error);
    return NextResponse.json({ error: "Failed to process request" }, { status: 500 });
  }
}

// ─────────────────────────────────────────────────────────────
// Background analysis runner
// ─────────────────────────────────────────────────────────────
async function runAnalysis({
  analysisId,
  userId,
  originalGeneticData,
  validVariants,
  dataLinesCount,
  vcfContent,
}: {
  analysisId:          string;
  userId:              string;
  originalGeneticData: Record<string, { chromosome: string; position: number; genotype: string; original_rsid: string; isPhased?: boolean; allele1?: string; allele2?: string }>;
  validVariants:       number;
  dataLinesCount:      number;
  vcfContent?:         string;   // raw VCF text   used for CNV/structural-variant extraction
}): Promise<void> {
  // Use service-role client   bypasses RLS so background writes succeed
  // even after the user's session cookie has expired.
  const { createServiceClient } = await import("@/lib/supabase/service");
  const supabase = createServiceClient();

  // Local analyses client for dna_analyses storage
  const { updateAnalysis: updateLocalAnalysis } = await import("@/lib/analyses-client");

  const updateProgress = async (phase: string, pct: number, message: string) => {
    // Update local PostgreSQL   fast, no RLS issues
    await updateLocalAnalysis(analysisId, {
      results: {
        progress: { phase, pct, message, updated_at: new Date().toISOString() },
      },
    });
  };

  try {
    await updateProgress("lookup", 5, `Looking up ${validVariants} variants in local database...`);

    // ── Step 1: Contabo local DB lookup (fast path) ──────────
    const allRsids   = Object.keys(originalGeneticData);
    const variantInputs: VariantLookupInput[] = allRsids.map((rsid) => ({
      rsid,
      chromosome: originalGeneticData[rsid].chromosome,
      position:   originalGeneticData[rsid].position,
      genotype:   originalGeneticData[rsid].genotype,
    }));

    // Build a genotype map (lowercase rsid → genotype) for the format converter
    const userGenotypes: Record<string, string> = {};
    for (const [rsid, data] of Object.entries(originalGeneticData)) {
      userGenotypes[rsid.toLowerCase()] = data.genotype;
      userGenotypes[rsid] = data.genotype;
    }

    let combinedResults: Record<string, any> = buildEmptySections();
    let dbCoverage = 0;
    let usedContabo = false;

    // Progress callback   called periodically during the NDJSON stream
    const onContaboProgress = async (found: number, total: number) => {
      const pct = Math.round(5 + (found / total) * 55); // 5% → 60%
      const msg = `Scanning database: ${found.toLocaleString()} / ${total.toLocaleString()} variants found...`;
      await updateLocalAnalysis(analysisId, {
        results: { progress: { phase: "lookup", pct, message: msg, updated_at: new Date().toISOString() } },
      });
    };

    const contaboResponse = await analyzeWithContabo(variantInputs, userId, onContaboProgress);

    if (contaboResponse) {
      usedContabo = true;
      dbCoverage  = contaboResponse.stats.coverage_pct;

      console.log(
        `[Analysis ${analysisId}] Contabo: ${contaboResponse.stats.found_in_db} in DB, ` +
        `${contaboResponse.stats.analyzed_by_groq} via Groq, ` +
        `${dbCoverage}% coverage`
      );
      console.log(`[Analysis ${analysisId}] Received ${contaboResponse.results.length} results from stream`);
      
      // DEBUG: Check if results array is actually populated
      if (contaboResponse.results.length === 0) {
        console.error(`[Analysis ${analysisId}] ❌ CRITICAL: Received 0 results but stats say ${contaboResponse.stats.found_in_db} found!`);
        console.error(`[Analysis ${analysisId}] This means the NDJSON stream reading failed or was empty`);
      } else {
        console.log(`[Analysis ${analysisId}] Sample result:`, JSON.stringify(contaboResponse.results[0]).substring(0, 200));
      }

      await updateProgress("ai_analysis", 75, `Categorising ${contaboResponse.stats.found_in_db.toLocaleString()} variants into health sections...`);

      // Convert contabo results into the 9-section format
      // filterSections() inside keeps only significant variants   max ~4,500 total
      const sectionResults = contaboResultsToAnalysisFormat(contaboResponse.results, userGenotypes);
      combinedResults = { ...combinedResults, ...sectionResults };

      // Count total insights after filtering
      const totalInsights = Object.values(sectionResults).reduce(
        (sum, s) => sum + Object.keys(s as any).length, 0
      );
      console.log(`[Analysis ${analysisId}] Filtered to ${totalInsights} significant variants for storage`);
      console.log(`[Analysis ${analysisId}] Section breakdown:`, Object.fromEntries(
        Object.entries(sectionResults).map(([k, v]) => [k, Object.keys(v as any).length])
      ));

    } else {
      // ── Fallback: AI provider analysis (original flow) ──────
      // SAFETY CAP: Never run AI fallback on more than 200 variants.
      // For large files (1M+) without contabo, only analyze a representative sample.
      console.log(`[Analysis ${analysisId}] Contabo not available, using AI provider fallback`);

      const MAX_AI_FALLBACK = 200;
      const allRsidsForAI   = Object.keys(originalGeneticData);

      if (allRsidsForAI.length > MAX_AI_FALLBACK) {
        console.log(`[Analysis ${analysisId}] Capping AI fallback at ${MAX_AI_FALLBACK} variants (from ${allRsidsForAI.length})`);

        // Pick a representative sample   prioritise rs IDs that look like real clinical variants
        const sample: Record<string, any> = {};
        // First take any known clinical rsIDs present
        const knownClinical = ['rs429358','rs7412','rs1801133','rs1801131','rs4244285','rs1065852',
          'rs3892097','rs4680','rs9923231','rs4149056','rs1799966','rs9939609','rs7903146',
          'rs1815739','rs4988235','rs671','rs1800460','rs12248560','rs2909451'];
        for (const rsid of knownClinical) {
          if (originalGeneticData[rsid] && Object.keys(sample).length < MAX_AI_FALLBACK) {
            sample[rsid] = originalGeneticData[rsid];
          }
        }
        // Fill remaining slots from the beginning of the dataset
        for (const rsid of allRsidsForAI) {
          if (Object.keys(sample).length >= MAX_AI_FALLBACK) break;
          if (!sample[rsid]) sample[rsid] = originalGeneticData[rsid];
        }

        await updateProgress("ai_analysis", 20, `Local DB unavailable. Running AI on ${MAX_AI_FALLBACK} representative variants...`);
        const aiResults = await runAIAnalysis(analysisId, sample, MAX_AI_FALLBACK, supabase);
        combinedResults = { ...combinedResults, ...aiResults };
      } else {
        await updateProgress("ai_analysis", 20, "Local DB not available. Running AI analysis...");
        const aiResults = await runAIAnalysis(analysisId, originalGeneticData, validVariants, supabase);
        combinedResults = { ...combinedResults, ...aiResults };
      }
    }

    // ── Step 3: Run CDSS / Pharmacogenomics / Therapy Matching ──
    await updateProgress("cdss", 92, "Running clinical decision support analysis...");

    const cdssResults: Record<string, any> = {};

    try {
      // ── Extract PGx copy numbers from VCF structural variants ──
      // parseCnvs reads symbolic ALT alleles (<DEL>, <DUP>) and INFO/CN fields.
      // This feeds CYP2D6 *5 (deletion) and duplication detection   the
      // structural-variant gap that SNP counting alone cannot see.
      const pgxCopyNumbers: Record<string, number> = {};
      if (vcfContent) {
        try {
          const cnvResult = parseCnvs(vcfContent);
          for (const cnv of cnvResult.variants) {
            if (!isPharmacogenomicCnv(cnv)) continue;
            if (cnv.copyNumber === null) continue;
            for (const gene of cnv.genes) {
              const g = gene.toUpperCase();
              // Use the highest-confidence call if multiple CNVs overlap the same gene
              if (!(g in pgxCopyNumbers) || cnv.confidence === 'high') {
                pgxCopyNumbers[g] = cnv.copyNumber;
              }
            }
          }

          // ── Depth-based CYP2D6 CNV inference ──────────────────
          // If no symbolic SV was found for CYP2D6, try inferring copy number
          // from read depth. parseVcf() now exposes medianDepth and
          // cyp2d6LocusDepth when the FORMAT:DP field is present.
          if (!('CYP2D6' in pgxCopyNumbers) && vcfContent) {
            try {
              const { inferCyp2d6CopyNumber } = await import("@/lib/bioinformatics/cnv-parser");
              const { parseVcf: parseVcfFn, isVcfContent: isVcfFn } = await import("@/lib/vcf-parser");
              if (isVcfFn(vcfContent)) {
                const vcfResult = parseVcfFn(vcfContent);
                if (vcfResult.success && vcfResult.medianDepth && vcfResult.cyp2d6LocusDepth) {
                  const inferred = inferCyp2d6CopyNumber(vcfResult.cyp2d6LocusDepth, vcfResult.medianDepth);
                  if (inferred !== null && inferred !== 2) {
                    pgxCopyNumbers['CYP2D6'] = inferred;
                    console.log(`[Analysis ${analysisId}] CYP2D6 CNV inferred from depth: CN=${inferred} (locus DP=${vcfResult.cyp2d6LocusDepth.toFixed(1)}, median=${vcfResult.medianDepth.toFixed(1)})`);
                  }
                }
              }
            } catch (depthErr: any) {
              console.warn(`[Analysis ${analysisId}] Depth-based CYP2D6 inference (non-fatal):`, depthErr.message);
            }
          }

          if (Object.keys(pgxCopyNumbers).length > 0) {
            console.log(`[Analysis ${analysisId}] PGx CNVs detected:`, pgxCopyNumbers);
          }
        } catch (cnvErr: any) {
          console.warn(`[Analysis ${analysisId}] CNV parse (non-fatal):`, cnvErr.message);
        }
      }

      // ── PharmCAT genotype calling (VCF only) ──────────────
      // Try the PharmCAT sidecar first. It is the CPIC reference
      // implementation and handles phasing + complete star-allele
      // tables. Falls back to buildGenotypeCalls if:
      //   • PharmCAT jar is not installed (503 + fallback:true)
      //   • The sidecar times out or returns an error
      //   • The input was not a VCF (vcfContent is undefined)
      let genotypeCalls = await callPharmCatOrFallback(
        analysisId,
        vcfContent,
        originalGeneticData,
        Object.keys(pgxCopyNumbers).length > 0 ? pgxCopyNumbers : undefined,
      );

      // Build extended genotype calls (HLA-B, G6PD, NUDT15, CYP2B6, NAT2, F5, F2, etc.)
      const extendedCalls = buildExtendedGenotypeCalls(
        Object.fromEntries(
          Object.entries(originalGeneticData).map(([rsid, v]) => [rsid, { genotype: v.genotype }])
        )
      );

      const totalPgxGenes = genotypeCalls.length + extendedCalls.length;
      console.log(`[Analysis ${analysisId}] PGx: ${genotypeCalls.length} standard + ${extendedCalls.length} extended gene calls`);

      if (totalPgxGenes > 0) {
        // Run all three engines in one call: standard CPIC + extended PGx + DDI
        const fullCdss = runFullCdss(genotypeCalls, extendedCalls, []);

        cdssResults.cdss = {
          alerts:               fullCdss.combined.allAlerts,
          interactions:         fullCdss.ddi.interactions,
          contraindicatedDrugs: fullCdss.combined.allContraindicated,
          doseModifications:    [
            ...fullCdss.standard.doseModifications,
            ...fullCdss.extended.doseModifications,
          ],
          summary:              fullCdss.combined.summary,
          highestSeverity:      fullCdss.combined.highestSeverity,
        };

        cdssResults.cpic = {
          recommendations:  getAllCpicRecommendations(genotypeCalls),
          actionable:       getActionableRecommendations(genotypeCalls),
          genotypeCalls:    genotypeCalls.map(c => ({
            gene:      c.gene,
            diplotype: c.diplotype,
            phenotype: getPhenotype(c) || 'unknown',
          })),
          extendedCalls: extendedCalls,
        };

        // Therapy matching
        const variantList = Object.entries(originalGeneticData).map(([rsid, v]) => ({
          rsid,
          original_rsid: rsid,
          chromosome:    v.chromosome,
          position:      v.position,
          genotype:      v.genotype,
          ref_allele:    '',
          alt_allele:    '',
          filter:        'PASS',
          qual:          null as any,
        }));

        const therapy = matchTherapies(variantList as any);
        cdssResults.therapy = {
          matches:                therapy.matches,
          immunotherapyEligible:  therapy.immunotherapyEligible,
          immunotherapyRationale: therapy.immunotherapyRationale,
          parpInhibitorCandidate: therapy.parpInhibitorCandidate,
          parpRationale:          therapy.parpRationale,
          summary:                therapy.summary,
        };

        // ── Fetch and store clinical trials for FDA-approved therapy matches ──
        try {
          const fdaMatches = therapy.matches.filter(m => m.fdaApproved).slice(0, 5);
          if (fdaMatches.length > 0) {
            console.log(`[Analysis ${analysisId}] Fetching clinical trials for ${fdaMatches.length} FDA-approved matches...`);
            const trials = await findTrialsForAllMatches(
              fdaMatches.map(m => ({
                gene:     m.gene,
                therapy:  m.therapy,
                indication: m.indication,
              })),
              3, // max 3 trials per match
            );
            cdssResults.clinical_trials = trials;
            console.log(`[Analysis ${analysisId}] Clinical trials: ${Object.keys(trials).length} gene:drug pairs with trials`);
          }
        } catch (trialErr: any) {
          console.warn(`[Analysis ${analysisId}] ClinicalTrials.gov fetch failed (non-fatal):`, trialErr.message);
        }

        // Generate structured PGx report
        try {
          const pgxReport = generatePgxReport({ standardCalls: genotypeCalls, extendedCalls });
          cdssResults.pgx_report = pgxReport;
        } catch (pgxErr: any) {
          console.warn(`[Analysis ${analysisId}] PGx report generation failed (non-fatal):`, pgxErr.message);
        }

        console.log(
          `[Analysis ${analysisId}] CDSS: ${fullCdss.combined.allAlerts.length} alerts, ` +
          `${fullCdss.ddi.interactions.length} DDIs, ` +
          `${fullCdss.combined.allContraindicated.length} contraindications`
        );
      } else {
        console.log(`[Analysis ${analysisId}] CDSS: No pharmacogenomic variants detected`);
      }
    } catch (cdssErr: any) {
      console.warn(`[Analysis ${analysisId}] CDSS error (non-fatal):`, cdssErr.message);
    }

    // ── Step 4: Finalize and save ────────────────────────────
    await updateProgress("saving", 95, "Saving results...");

    // Enrich key AI sections with confidence scores and evidence links
    const sectionsToEnrich = [
      'health_insights', 'drug_response', 'reproductive_health', 'longevity_aging',
    ] as const;
    for (const section of sectionsToEnrich) {
      if (combinedResults[section] && typeof combinedResults[section] === 'object') {
        try {
          combinedResults[section] = enrichAnalysisSectionWithConfidence(
            combinedResults[section],
            'ai',
          );
        } catch { /* non-fatal */ }
      }
    }

    const batchInfo = {
      total_variants:     validVariants,
      total_raw_lines:    dataLinesCount,
      db_coverage_pct:    dbCoverage,
      used_local_db:      usedContabo,
      processing_end_time:new Date().toISOString(),
    };

    const finalResults = {
      ...combinedResults,
      ...cdssResults,
      batch_info: batchInfo,
      // Do NOT save original_genetic_data for large files   it's 50MB+ and will blow Supabase limits
      // Only save it for small files (<= 10K variants) for the genetic map feature
      ...(validVariants <= 10_000 ? { original_genetic_data: originalGeneticData } : {}),
      progress: { phase: "done", pct: 100, message: "Complete", updated_at: new Date().toISOString() },
    };

    await updateLocalAnalysis(analysisId, {
      status:  "completed",
      results: finalResults,
    });

    console.log(`[Analysis ${analysisId}] Complete   ${validVariants} variants processed.`);

  } catch (err: any) {
    console.error(`[Analysis ${analysisId}] Failed:`, err);
    await updateLocalAnalysis(analysisId, {
      status:  "error",
      results: {
        progress: {
          phase:   "error",
          pct:     0,
          message: err.message || "Analysis failed",
        },
      },
    });
  }
}

// ─────────────────────────────────────────────────────────────
// AI fallback analysis (used when contabo-api is not reachable)
// ─────────────────────────────────────────────────────────────
async function runAIAnalysis(
  analysisId:         string,
  originalGeneticData:Record<string, any>,
  validVariants:      number,
  _supabase:          any   // kept for signature compat, not used (writes go to local DB)
): Promise<Record<string, any>> {
  const aiProvider = await getActiveAIProvider();

  if (!aiProvider) {
    console.warn(`[Analysis ${analysisId}] No AI provider configured`);
    return buildEmptySections();
  }

  const { updateAnalysis: updateLocalAnalysis } = await import("@/lib/analyses-client");

  const isGroq    = aiProvider.provider_name === "groq";
  // Groq free tier: 12K TPM. 10 variants × ~400 tokens = 4K tokens/batch → safe with 6s delay
  const batchSize = isGroq ? 10 : 150;
  // Groq needs 6s between batches to stay under 12K TPM (10 variants × ~400 tokens ≈ 4K, 3 batches/min)
  const batchDelay = isGroq ? 6000 : 500;

  const allRsids     = Object.keys(originalGeneticData);
  const totalBatches = Math.ceil(allRsids.length / batchSize);
  const combined     = buildEmptySections();

  for (let i = 0; i < totalBatches; i++) {
    const slice   = allRsids.slice(i * batchSize, (i + 1) * batchSize);
    const pct     = Math.round(20 + ((i / totalBatches) * 70));
    const message = `AI analysis: batch ${i + 1}/${totalBatches} (${slice.length} variants)`;

    await updateLocalAnalysis(analysisId, {
      results: {
        ...combined,
        progress: { phase: "ai_analysis", pct, message, updated_at: new Date().toISOString() },
      },
    });

    const batchLines = slice.map(
      (rsid) =>
        `${rsid}\t${originalGeneticData[rsid].chromosome}\t${originalGeneticData[rsid].position}\t${originalGeneticData[rsid].genotype}`
    ).join("\n");

    try {
      const messages: AIMessage[] = [
        {
          role: "system",
          content: `You are a clinical geneticist. Analyze each genetic variant and return ONLY valid JSON with these 9 keys:
health_insights, fitness_recommendations, nutrition_advice, drug_response, reproductive_health,
exercise_genomics, environmental_sensitivity, longevity_aging, food_sensitivities.
Each key maps rsID → { genotype, insight, risk_level, confidence, clinical_significance, recommendations[], related_conditions[] }.
Return {} for sections with no relevant variants. No markdown, no explanation   pure JSON only.`,
        },
        {
          role: "user",
          content: `Analyze these variants (rsid TAB chromosome TAB position TAB genotype):\n${batchLines}\n\nReturn JSON only.`,
        },
      ];

      const aiResponse = await callAI(messages, {
        provider:  aiProvider,
        maxTokens: isGroq ? 6000 : 8000,
        temperature: 0.1,
      });

      let jsonContent = aiResponse.content.trim();
      if (jsonContent.startsWith("```")) {
        jsonContent = jsonContent.replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/i, "");
      }
      const jsonMatch = jsonContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) jsonContent = jsonMatch[0];

      const batchResults = JSON.parse(jsonrepair(jsonContent));

      for (const section of Object.keys(combined)) {
        if (batchResults[section] && typeof batchResults[section] === "object") {
          (combined as any)[section] = {
            ...(combined as any)[section],
            ...batchResults[section],
          };
        }
      }
    } catch (err: any) {
      console.error(`[Analysis ${analysisId}] Batch ${i + 1} failed:`, err.message);
    }

    if (i < totalBatches - 1) {
      await new Promise((r) => setTimeout(r, batchDelay));
    }
  }

  return combined;
}

// ─────────────────────────────────────────────────────────────
// File parser   auto-detects VCF vs flat file
// ─────────────────────────────────────────────────────────────
function parseDnaFile(fileContent: string): {
  success:             true;
  originalGeneticData: Record<string, { chromosome: string; position: number; genotype: string; original_rsid: string }>;
  validVariants:       number;
  dataLinesCount:      number;
  fileFormat:          string;
} | { success: false; error: string } {

  console.log(`[Parser] Starting file parse, size: ${(fileContent.length / 1024 / 1024).toFixed(2)} MB`);

  if (fileContent.length > 100 * 1024 * 1024) {
    return { success: false, error: "File exceeds 100 MB limit." };
  }

  // ── VCF format ───────────────────────────────────────────
  if (isVcfContent(fileContent)) {
    const vcfResult = parseVcf(fileContent);
    if (!vcfResult.success) return { success: false, error: vcfResult.error };
    const { originalGeneticData, validVariants, dataLinesCount } = vcfToGeneticData(vcfResult);
    if (validVariants === 0)
      return { success: false, error: "No valid variants found in VCF file." };
    console.log(`[VCF] ${validVariants} variants from ${vcfResult.totalLines} lines (${vcfResult.skipped} skipped, sample: ${vcfResult.sampleName || "unknown"}, phased: ${vcfResult.phasedCount})`);
    return { success: true, originalGeneticData, validVariants, dataLinesCount, fileFormat: "vcf" };
  }

  // ── Flat file (23andMe / AncestryDNA / FTDNA / CSV) ─────
  // Use line-by-line iteration to avoid loading entire file array into memory at once
  const allLines = fileContent.split("\n");
  let lineCount = 0;
  
  // Filter comment/metadata lines without creating intermediate arrays
  const dataAndHeaderLines: string[] = [];
  for (const line of allLines) {
    lineCount++;
    const trimmed = line.trim();
    if (trimmed.length > 0 && !trimmed.startsWith("#")) {
      dataAndHeaderLines.push(line);
    }
  }

  if (dataAndHeaderLines.length < 2) return { success: false, error: "File is empty or has no data rows." };

  let delimiter: string | RegExp = "\t";
  let header = dataAndHeaderLines[0].split(delimiter);
  if (header.length < 3) { delimiter = ",";   header = dataAndHeaderLines[0].split(delimiter); }
  if (header.length < 3) { delimiter = /\s+/; header = dataAndHeaderLines[0].split(delimiter); }
  if (header.length < 3) { delimiter = ";";   header = dataAndHeaderLines[0].split(delimiter); }

  const findCol = (names: string[]) => {
    for (const name of names) {
      const i = header.findIndex((c) => c && c.toLowerCase().trim() === name.toLowerCase());
      if (i !== -1) return i;
    }
    for (const name of names) {
      const i = header.findIndex((c) => c && c.toLowerCase().trim().includes(name.toLowerCase()));
      if (i !== -1) return i;
    }
    return -1;
  };

  let rsidIdx     = findCol(["rsid", "rs", "snp", "variant", "id", "name"]);
  let chromIdx    = findCol(["chromosome", "chr", "chrom", "#chr", "#chrom"]);
  let posIdx      = findCol(["position", "pos", "bp", "start", "coordinate"]);
  let genotypeIdx = findCol(["genotype", "allele", "alleles", "gt", "call", "result"]);

  // Detect headerless file: first non-comment line starts with an rsID (rs followed by digits)
  // This covers generated files, some lab exports, and files without a header row.
  const firstCol = dataAndHeaderLines[0].trim().split(typeof delimiter === "string" ? delimiter : /\s+/)[0];
  const isHeaderless = /^rs\d+$/i.test(firstCol);

  if (isHeaderless) {
    // Force positional columns   ignore whatever findCol found
    rsidIdx     = 0;
    chromIdx    = 1;
    posIdx      = 2;
    genotypeIdx = 3;
  } else if (rsidIdx === -1 && dataAndHeaderLines.length > 1) {
    // Try positional from second line as last resort
    const testCols = dataAndHeaderLines[1].split(typeof delimiter === "string" ? delimiter : /\s+/);
    if (/^rs\d+$/i.test(testCols[0]?.trim() || "")) {
      rsidIdx     = 0;
      chromIdx    = 1;
      posIdx      = 2;
      genotypeIdx = 3;
    }
  }

  if (rsidIdx === -1 || chromIdx === -1 || genotypeIdx === -1) {
    return {
      success: false,
      error:   `Could not detect required columns (rsid, chromosome, genotype). Header: ${header.join(", ")}`,
    };
  }

  // Headerless files: include the first line as data; headed files: skip it
  const startIdx = isHeaderless ? 0 : 1;
  const originalGeneticData: Record<string, any> = {};
  let validVariants = 0;

  // Process lines without creating intermediate array slice
  for (let i = startIdx; i < dataAndHeaderLines.length; i++) {
    const line = dataAndHeaderLines[i];
    if (!line.trim()) continue;
    
    const cols = typeof delimiter === "string" ? line.split(delimiter) : line.split(delimiter);
    const max  = Math.max(rsidIdx, chromIdx, genotypeIdx);
    if (cols.length <= max) continue;

    const rsid     = cols[rsidIdx]?.trim();
    const chrom    = cols[chromIdx]?.trim().replace(/^chr/i, "").replace(/[^0-9XYxy]/g, "");
    const posStr   = posIdx !== -1 ? cols[posIdx]?.trim() : "";
    const genotype = cols[genotypeIdx]?.trim();

    if (!rsid || !chrom || !genotype) continue;
    const cleanRsid = rsid.replace(/[^a-zA-Z0-9:_-]/g, "");
    if (!cleanRsid) continue;
    if (["--", "00", "..", "NN"].includes(genotype)) continue;
    const cleanGenotype = genotype.replace(/[^ATCGID\/-]/g, "").toUpperCase().replace(/[/-]/g, "");
    if (!cleanGenotype) continue;

    let position = 1;
    if (posStr) {
      const p = parseInt(posStr.replace(/[^0-9]/g, ""));
      if (!isNaN(p) && p > 0) position = p;
    }

    originalGeneticData[cleanRsid] = { chromosome: chrom || "1", position, genotype: cleanGenotype, original_rsid: rsid };
    validVariants++;
    
    // Log progress for very large files
    if (validVariants % 100000 === 0) {
      console.log(`[Parser] Processed ${validVariants.toLocaleString()} variants...`);
    }
  }

  const delStr = delimiter === "\t" ? "TSV" : delimiter === "," ? "CSV" : "whitespace";
  const totalDataLines = isHeaderless ? dataAndHeaderLines.length : Math.max(0, dataAndHeaderLines.length - 1);
  
  console.log(
    `[Parser] Complete: ${validVariants.toLocaleString()} valid variants from ${totalDataLines.toLocaleString()} data lines, ` +
    `format: ${delStr}, headerless: ${isHeaderless}`
  );
  
  return { success: true, originalGeneticData, validVariants, dataLinesCount: totalDataLines, fileFormat: delStr };
}

// ─────────────────────────────────────────────────────────────
// PharmCAT integration helper
// Tries the PharmCAT sidecar first; falls back to buildGenotypeCalls.
// ─────────────────────────────────────────────────────────────

import type { GenotypeCall } from "@/lib/cdss/cpic-engine";

async function callPharmCatOrFallback(
  analysisId:          string,
  vcfContent:          string | undefined,
  originalGeneticData: Record<string, { chromosome: string; position: number; genotype: string; original_rsid: string; isPhased?: boolean; allele1?: string; allele2?: string }>,
  pgxCopyNumbers:      Record<string, number> | undefined,
): Promise<GenotypeCall[]> {
  // Only attempt PharmCAT when we have a VCF and the sidecar URL is configured
  const contaboUrl = process.env.CONTABO_API_URL || "http://127.0.0.1:3002";
  const contaboKey = process.env.CONTABO_API_KEY || "";

  // ── Determine VCF content to send to PharmCAT ─────────────
  // Priority 1: real VCF uploaded by the user (best quality, may be phased)
  // Priority 2: minimal VCF synthesised from 23andMe/flat file data
  let vcfToSend: string | undefined = vcfContent;

  if (!vcfToSend) {
    try {
      const { flatToMinimalVcf, hasPgxVariants } = await import("@/lib/vcf-converter");
      if (hasPgxVariants(originalGeneticData)) {
        const conversion = flatToMinimalVcf(originalGeneticData);
        if (conversion.variantsWritten > 0) {
          vcfToSend = conversion.vcf;
          console.log(
            `[Analysis ${analysisId}] Flat→VCF: ${conversion.variantsWritten} PGx variants converted` +
            (conversion.warnings.length > 0 ? ` (${conversion.warnings[0]})` : "")
          );
        }
      }
    } catch (convErr: any) {
      console.warn(`[Analysis ${analysisId}] Flat→VCF conversion failed (non-fatal): ${convErr.message}`);
    }
  }

  if (vcfToSend) {
    try {
      // Check availability first (cheap HEAD-equivalent)
      const statusRes = await fetch(`${contaboUrl}/api/pharmcat/status`, {
        headers: { "X-API-Key": contaboKey },
        signal:  AbortSignal.timeout(5000),
      });

      if (statusRes.ok) {
        const status = await statusRes.json() as { available: boolean };

        if (status.available) {
          console.log(`[Analysis ${analysisId}] PharmCAT available   using validated caller`);

          const pharmRes = await fetch(`${contaboUrl}/api/pharmcat`, {
            method:  "POST",
            headers: {
              "Content-Type": "text/plain",
              "X-API-Key":    contaboKey,
            },
            body:   vcfToSend,
            signal: AbortSignal.timeout(150_000), // 2.5 min   PharmCAT can be slow
          });

          const pharmData = await pharmRes.json() as {
            success:       boolean;
            fallback?:     boolean;
            genotypeCalls?: GenotypeCall[];
            genesFound?:   string[];
            elapsed?:      number;
            error?:        string;
          };

          if (pharmData.success && pharmData.genotypeCalls && pharmData.genotypeCalls.length > 0) {
            console.log(
              `[Analysis ${analysisId}] PharmCAT called ${pharmData.genesFound?.length ?? 0} genes ` +
              `in ${pharmData.elapsed ?? 0}ms`,
            );
            return pharmData.genotypeCalls;
          }

          if (pharmData.fallback) {
            console.log(`[Analysis ${analysisId}] PharmCAT fallback requested   using SNP engine`);
          } else if (!pharmData.success) {
            console.warn(`[Analysis ${analysisId}] PharmCAT error (falling back): ${pharmData.error}`);
          }
          // Fall through to SNP-counting fallback
        } else {
          console.log(`[Analysis ${analysisId}] PharmCAT not installed   using SNP engine`);
        }
      }
    } catch (err: any) {
      // Network error, timeout, etc   always fall back gracefully
      console.warn(`[Analysis ${analysisId}] PharmCAT unavailable (${err.message})   using SNP engine`);
    }
  }

  // ── Fallback: existing SNP-counting engine ─────────────────
  return buildGenotypeCalls(
    originalGeneticData,
    pgxCopyNumbers,
  );
}

function buildEmptySections(): Record<string, any> {
  return {
    health_insights:          {},
    fitness_recommendations:  {},
    nutrition_advice:         {},
    drug_response:            {},
    reproductive_health:      {},
    exercise_genomics:        {},
    environmental_sensitivity:{},
    longevity_aging:          {},
    food_sensitivities:       {},
  };
}
