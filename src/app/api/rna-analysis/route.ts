/**
 * POST /api/rna-analysis  — upload + parse + AI analyse RNA-Seq file
 * GET  /api/rna-analysis  — fetch the user's latest RNA analysis results
 *
 * Architecture:
 *   Next.js (auth via Supabase) → contabo-api (PostgreSQL for storage)
 *   AI analysis uses the existing ai-provider.ts abstraction
 */

import { createClient }       from "@/lib/supabase/server";
import { NextResponse }       from "next/server";
import { NextRequest }        from "next/server";
import { contextualiseExpressionBatch } from "@/lib/gtex-client";
import { buildEvidenceLinks }            from "@/lib/ai-confidence";
import { getActiveAIProvider, callAI } from "@/lib/ai-provider";
import { hasFeatureAccess }   from "@/utils/feature-access";
import {
  parseRnaFile,
  computeRnaSummary,
  selectTopGenesForAI,
  classifyExpression,
  type RawGeneEntry,
} from "@/lib/rna-parser";
import {
  buildRnaAIMessages,
  parseRnaAIResponse,
} from "@/lib/rna-ai-helper";
import {
  runPathwayEnrichment,
  enrichedToRnaPathway,
} from "@/lib/pathway-enrichment";
import {
  createRnaAnalysis,
  getLatestRnaAnalysis,
  updateRnaAnalysis,
} from "@/lib/rna-analyses-client";
import { getLatestAnalysis } from "@/lib/analyses-client";

export const maxDuration = 300; // 5 minutes
export const runtime     = "nodejs";

// ─────────────────────────────────────────────────────────────
// Push expression rows to ClickHouse via contabo-api
// ─────────────────────────────────────────────────────────────
async function pushExpressionToClickHouse(
  analysisId: string,
  userId: string,
  genes: RawGeneEntry[],
): Promise<void> {
  try {
    const contaboUrl = process.env.CONTABO_API_URL || "http://127.0.0.1:3002";
    const apiKey     = process.env.CONTABO_API_KEY  || "4dna-local-dev-key-2026";

    // Map to the format ClickHouse expects
    const expressionRows = genes.map(g => ({
      gene_id:          g.gene_id,
      gene_name:        g.gene_name || g.gene_id,
      tpm:              g.tpm          ?? null,
      fpkm:             g.fpkm         ?? null,
      raw_count:        g.raw_count    ?? null,
      fold_change:      g.fold_change  ?? null,
      log2fc:           g.log2fc       ?? null,
      pvalue:           g.pvalue       ?? null,
      padj:             g.padj         ?? null,
      expression_level: classifyExpression(g),
      significance_tier: g.padj !== undefined
        ? (g.padj < 0.001 ? "***" : g.padj < 0.01 ? "**" : g.padj < 0.05 ? "*" : "NS")
        : null,
    }));

    const res = await fetch(`${contaboUrl}/api/rna-analyses/${analysisId}/expression`, {
      method:  "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-Key":     apiKey,
      },
      body: JSON.stringify({
        user_id:  userId,
        sample_id: analysisId,
        genes:     expressionRows,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      console.log(`[RNA ${analysisId}] Inserted ${data.inserted} expression rows into ClickHouse`);
    } else {
      console.warn(`[RNA ${analysisId}] ClickHouse expression insert failed: ${res.status}`);
    }
  } catch (err: any) {
    // Non-fatal — analysis still completes without ClickHouse data
    console.warn(`[RNA ${analysisId}] ClickHouse insert error (non-fatal):`, err.message);
  }
}

// ─────────────────────────────────────────────────────────────
// Background analysis pipeline
// ─────────────────────────────────────────────────────────────

async function runRnaAnalysis({
  analysisId,
  userId,
  fileContent,
  fileName,
  tissue = "whole_blood",
  dnaVariantGenes,
}: {
  analysisId:       string;
  userId:           string;
  fileContent:      string;
  fileName:         string;
  tissue?:          string;
  dnaVariantGenes?: string[];
}) {
  try {
    // ── Step 1: Parse file ───────────────────────────────────
    await updateRnaAnalysis(analysisId, {
      progress: { phase: "parsing", pct: 10, message: "Parsing RNA file..." },
    });

    const parseResult = parseRnaFile(fileContent, fileName);

    if (parseResult.genes.length === 0) {
      await updateRnaAnalysis(analysisId, {
        status:   "error",
        progress: { phase: "error", pct: 0, message: "No genes could be parsed from the file." },
      });
      return;
    }

    console.log(`[RNA ${analysisId}] Parsed ${parseResult.genes.length} genes (${parseResult.format_detected})`);

    // ── Step 2: Compute summary ──────────────────────────────
    await updateRnaAnalysis(analysisId, {
      progress: { phase: "summarising", pct: 25, message: `Summarising ${parseResult.genes.length.toLocaleString()} genes...` },
    });

    const summary = {
      ...computeRnaSummary(parseResult.genes),
      analysis_date: new Date().toISOString(),
      tool_source:   parseResult.format_detected,
    };

    // ── Step 3: Select top genes for AI ─────────────────────
    await updateRnaAnalysis(analysisId, {
      progress: { phase: "selecting", pct: 35, message: "Selecting top genes for AI analysis..." },
    });

    const topGenes = selectTopGenesForAI(parseResult.genes);
    console.log(`[RNA ${analysisId}] Selected ${topGenes.length} top genes for AI`);

    // ── Step 4: Call AI ──────────────────────────────────────
    await updateRnaAnalysis(analysisId, {
      progress: { phase: "ai_analysis", pct: 50, message: "Running AI transcriptomic analysis..." },
    });

    const provider = await getActiveAIProvider();
    if (!provider) {
      throw new Error("No AI provider configured. Set up an AI provider in Admin → AI Settings.");
    }

    const messages = buildRnaAIMessages(topGenes, summary, dnaVariantGenes);
    const aiResponse = await callAI(messages, {
      provider,
      maxTokens:   4000,
      temperature: 0.1,
    });

    // ── Step 5: Parse AI response ────────────────────────────
    await updateRnaAnalysis(analysisId, {
      progress: { phase: "parsing_results", pct: 80, message: "Processing AI results..." },
    });

    const aiResults = parseRnaAIResponse(aiResponse.content);

    // ── Step 6: Merge full expression profile ─────────────────
    // AI only saw topGenes — back-fill the rest from parser output
    const fullExpressionProfile: Record<string, any> = { ...aiResults.expression_profile };

    for (const gene of parseResult.genes) {
      if (!fullExpressionProfile[gene.gene_id]) {
        fullExpressionProfile[gene.gene_id] = {
          gene_id:          gene.gene_id,
          gene_name:        gene.gene_name || gene.gene_id,
          expression_level: classifyExpression(gene),
          tpm:              gene.tpm       ?? null,
          fpkm:             gene.fpkm      ?? null,
          raw_count:        gene.raw_count ?? null,
          fold_change:      gene.fold_change ?? null,
          insight:          "",
          tissue_context:   "",
          related_pathways: [],
          dna_correlation:  null,
        };
      }
    }

    // ── Step 6b: Merge padj / log2fc from parser into expression profile ──
    // The AI only received topGenes — back-fill statistical fields for ALL genes
    for (const gene of parseResult.genes) {
      const entry = fullExpressionProfile[gene.gene_id];
      if (entry) {
        if (gene.log2fc   !== undefined) entry.log2fc   = gene.log2fc;
        if (gene.padj     !== undefined) entry.padj     = gene.padj;
        if (gene.pvalue   !== undefined) entry.pvalue   = gene.pvalue;
        if (gene.fold_change !== undefined && entry.fold_change == null) {
          entry.fold_change = gene.fold_change;
        }
        // significance_tier from padj
        if (gene.padj !== undefined) {
          entry.significance_tier =
            gene.padj < 0.001 ? "***" :
            gene.padj < 0.01  ? "**"  :
            gene.padj < 0.05  ? "*"   : "NS";
        }
      }
    }

    // ── Step 6c: Fisher's exact pathway enrichment ───────────
    // Runs fully server-side against bundled gene-set DB (no AI needed).
    // Uses padj-significant genes as query; falls back to top-expressed.
    const hasPadj = parseResult.genes.some(g => g.padj !== undefined);
    const enrichmentInputs = parseResult.genes.map(g => ({
      gene_id:        g.gene_id,
      gene_name:      g.gene_name,
      is_significant: hasPadj
        ? (g.padj !== undefined && g.padj < 0.05)
        : (classifyExpression(g) === "high" || classifyExpression(g) === "low"),
    }));

    let statisticalPathways: ReturnType<typeof enrichedToRnaPathway>[] = [];
    try {
      const enriched = runPathwayEnrichment(enrichmentInputs, {
        minOverlap:     2,
        minPathwaySize: 10,
        maxPathwaySize: 500,
        padjCutoff:     0.05,
      });
      statisticalPathways = enriched.map(enrichedToRnaPathway);
      console.log(`[RNA ${analysisId}] Fisher's enrichment: ${statisticalPathways.length} enriched pathways (${hasPadj ? "DE mode" : "expression mode"})`);
    } catch (enrichErr: any) {
      console.warn(`[RNA ${analysisId}] Pathway enrichment failed (non-fatal):`, enrichErr.message);
    }
    // Non-fatal — analysis completes without GTEx if API unavailable
    try {
      await updateRnaAnalysis(analysisId, {
        progress: { phase: "gtex_enrichment", pct: 92, message: "Adding GTEx tissue context..." },
      });

      // Take ALL non-normal expressed genes for GTEx lookup (no arbitrary cap)
      // Prioritise high/low/silenced genes first, then fill with normal
      const sortedForGtex = parseResult.genes
        .filter(g => g.tpm !== undefined && g.tpm !== null)
        .sort((a, b) => {
          // Non-normal genes first, then by absolute deviation from 50
          const aLevel = classifyExpression(a);
          const bLevel = classifyExpression(b);
          const isAbnormal = (l: string) => l === 'high' || l === 'low' || l === 'silenced' ? 0 : 1;
          const abnDiff = isAbnormal(aLevel) - isAbnormal(bLevel);
          if (abnDiff !== 0) return abnDiff;
          return Math.abs((b.tpm || 0) - 50) - Math.abs((a.tpm || 0) - 50);
        });

      // Cap at 100 to keep GTEx API calls reasonable, but covers
      // all abnormal genes + the most significant normal ones
      const topForGtex = sortedForGtex.slice(0, 100);

      if (topForGtex.length > 0) {
        const gtexContexts = await contextualiseExpressionBatch(
          topForGtex.map(g => ({ gene_id: g.gene_id, gene_name: g.gene_name, tpm: g.tpm || 0 })),
          tissue,   // ← user-selected tissue instead of hardcoded whole_blood
          100,
        );

        // Merge GTEx context back into expression profile
        for (const ctx of gtexContexts) {
          if (fullExpressionProfile[ctx.gene_id]) {
            fullExpressionProfile[ctx.gene_id].gtex_context = {
              fold_vs_normal:  ctx.fold_vs_normal,
              context_level:   ctx.context_level,
              interpretation:  ctx.interpretation,
              gtex_median_tpm: ctx.gtex_median_tpm,
              tissue:          ctx.tissue,
            };
          }
        }

        console.log(`[RNA ${analysisId}] GTEx: enriched ${gtexContexts.length} genes with tissue baselines`);
      }
    } catch (gtexErr: any) {
      console.warn(`[RNA ${analysisId}] GTEx enrichment failed (non-fatal):`, gtexErr.message);
    }

    // ── Step 8: Add evidence links to health signals ──────────
    try {
      for (const [geneId, gene] of Object.entries(aiResults.health_signals)) {
        const g = gene as any;
        if (g && typeof g === 'object') {
          g._evidenceLinks = buildEvidenceLinks(geneId, g.gene_name || geneId, undefined);
        }
      }
    } catch { /* non-fatal */ }

    // ── Step 9: Save results ──────────────────────────────────
    await updateRnaAnalysis(analysisId, {
      progress: { phase: "saving", pct: 95, message: "Saving results..." },
    });

    // ── Merge pathway results ────────────────────────────────
    // Statistical pathways (Fisher's exact) take precedence.
    // AI-inferred pathways fill in any extras not covered by the gene-set DB.
    const statPathwayIds = new Set(statisticalPathways.map(p => p.pathway_id));
    const aiOnlyPathways = (aiResults.pathway_enrichment || []).filter(
      (p: any) => !statPathwayIds.has(p.pathway_id) && !statPathwayIds.has(p.pathway_name)
    ).map((p: any) => ({ ...p, source: "ai" }));

    // Statistical pathways first (sorted by padj), then AI supplements
    const mergedPathways = [
      ...statisticalPathways.map(p => ({ ...p, source: "fisher" })),
      ...aiOnlyPathways,
    ];

    const finalResults = {
      summary,
      expression_profile:  fullExpressionProfile,
      health_signals:      aiResults.health_signals,
      pathway_enrichment:  mergedPathways,
      dna_rna_correlation: aiResults.dna_rna_correlation,
      ai_insights:         aiResults.ai_insights,
      meta: {
        total_parsed:          parseResult.genes.length,
        format_detected:       parseResult.format_detected,
        sample_name:           parseResult.sample_name || null,
        warnings:              parseResult.warnings,
        ai_provider:           provider.provider_name,
        ai_model:              provider.model_name,
        enrichment_mode:       hasPadj ? "fisher_de" : "fisher_expression",
        fisher_pathway_count:  statisticalPathways.length,
        tissue:                tissue,
      },
    };

    await updateRnaAnalysis(analysisId, {
      status:   "completed",
      results:  finalResults,
      progress: { phase: "done", pct: 100, message: "RNA analysis complete!" },
    });

    // ── Step 8: Push expression data to ClickHouse ────────────
    // Non-blocking — analysis is already complete, this adds population analytics
    pushExpressionToClickHouse(analysisId, userId, parseResult.genes).catch(err => {
      console.warn(`[RNA ${analysisId}] ClickHouse push error (non-fatal):`, err.message);
    });

    console.log(`[RNA ${analysisId}] Analysis complete — ${parseResult.genes.length} genes, ${mergedPathways.length} pathways (${statisticalPathways.length} statistical, ${aiOnlyPathways.length} AI-inferred)`);

  } catch (err: any) {
    console.error(`[RNA ${analysisId}] Error:`, err.message);
    await updateRnaAnalysis(analysisId, {
      status:   "error",
      progress: { phase: "error", pct: 0, message: err.message || "Analysis failed" },
    });
  }
}

// ─────────────────────────────────────────────────────────────
// POST — upload & kick off analysis
// ─────────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // ── Feature gate: check RNA upload access ────────────────
    const { data: userRow } = await supabase
      .from("users")
      .select("email")
      .eq("id", user.id)
      .single();

    // Check subscription plan for RNA upload feature
    const { data: subRow } = await supabase
      .from("subscriptions")
      .select("plan_name")
      .eq("user_id", user.id)
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();

    const planName = subRow?.plan_name || undefined;
    if (!hasFeatureAccess(planName as any, "rna_upload" as any, userRow?.email || undefined)) {
      return NextResponse.json(
        { error: "RNA upload requires a Premium or higher plan. Upgrade to access RNA analysis." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { fileContent, fileName, fileSize, tissue } = body;

    if (!fileContent || typeof fileContent !== "string") {
      return NextResponse.json({ error: "fileContent is required" }, { status: 400 });
    }

    if (fileContent.length > 100 * 1024 * 1024) { // 100 MB
      return NextResponse.json({ error: "File too large. Maximum 100 MB." }, { status: 413 });
    }

    // ── Fetch user's DNA variant genes for correlation ───────
    // Get DNA analysis from contabo-api (same pattern as DNA flow)
    let dnaVariantGenes: string[] = [];
    try {
      const dnaAnalysis = await getLatestAnalysis(user.id);
      if (dnaAnalysis?.results) {
        const sections = [
          "health_insights", "fitness_recommendations", "nutrition_advice",
          "drug_response", "reproductive_health", "exercise_genomics",
          "environmental_sensitivity", "longevity_aging", "food_sensitivities",
        ];
        const geneSet = new Set<string>();
        for (const section of sections) {
          const s = dnaAnalysis.results[section];
          if (s && typeof s === "object") {
            for (const v of Object.values(s)) {
              const gene = (v as any)?.gene;
              if (gene && typeof gene === "string") geneSet.add(gene);
            }
          }
        }
        dnaVariantGenes = Array.from(geneSet);
      }
    } catch {
      // DNA data not available — continue without correlation
    }

    // ── Create analysis record in contabo-api PostgreSQL ────
    const created = await createRnaAnalysis(user.id, {
      progress: { phase: "queued", pct: 5, message: "Starting RNA analysis..." },
    });

    if (!created?.id) {
      return NextResponse.json(
        { error: "Failed to create RNA analysis record. Make sure the contabo-api server is running and the rna_analyses table exists." },
        { status: 500 }
      );
    }

    const analysisId = created.id;
    console.log(`[RNA] Created analysis ${analysisId} for user ${user.id}`);

    // ── Run analysis in background ───────────────────────────
    runRnaAnalysis({
      analysisId,
      userId: user.id,
      fileContent,
      fileName: fileName || "rna_data",
      tissue:   tissue   || "whole_blood",
      dnaVariantGenes,
    }).catch(err => {
      console.error(`[RNA] Background analysis error:`, err.message);
    });

    return NextResponse.json({
      analysis_id: analysisId,
      status:      "processing",
      message:     "RNA analysis started. Poll GET /api/rna-analysis/progress?id={analysis_id}",
    });

  } catch (err: any) {
    console.error("[RNA POST] Error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// ─────────────────────────────────────────────────────────────
// GET — fetch latest completed RNA analysis
// ─────────────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch from contabo-api PostgreSQL
    const analysis = await getLatestRnaAnalysis(user.id);

    if (!analysis) {
      return NextResponse.json({ error: "No RNA analysis found" }, { status: 404 });
    }

    if (analysis.status !== "completed") {
      return NextResponse.json({
        id:       analysis.id,
        status:   analysis.status,
        progress: analysis.progress,
        results:  null,
      });
    }

    // Build summary from results for section-cards
    const results = analysis.results || {};
    const summary = results.summary || {};

    return NextResponse.json({
      id:         analysis.id,
      status:     analysis.status,
      results:    results,
      summary: {
        total_genes:    summary.total_genes   || 0,
        upregulated:    summary.upregulated   || 0,
        downregulated:  summary.downregulated || 0,
        silenced:       summary.silenced      || 0,
      },
      created_at:  analysis.created_at,
      updated_at:  analysis.updated_at,
    });

  } catch (err: any) {
    console.error("[RNA GET] Error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
