import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { updateAnalysis } from "@/lib/analyses-client";
import { 
  analyzeWithContabo, 
  contaboResultsToAnalysisFormat,
  type VariantLookupInput 
} from "@/lib/variant-client";

/**
 * POST /api/analyze-dna/complete
 * Process variants through Contabo API and categorize into health sections
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { analysis_id, stats, variants } = await request.json();

    if (!analysis_id) {
      return NextResponse.json({ error: "analysis_id required" }, { status: 400 });
    }

    console.log(`[Complete] Processing ${variants?.length || 0} variants for analysis ${analysis_id}`);

    // If variants array provided, analyze them
    if (variants && Array.isArray(variants) && variants.length > 0) {
      console.log(`[Complete] Calling analyzeWithContabo with ${variants.length} variants`);
      
      // Convert to VariantLookupInput format
      const variantInputs: VariantLookupInput[] = variants.map((v: any) => ({
        rsid: v.rsid,
        chromosome: v.chromosome,
        position: v.position,
        genotype: v.genotype,
      }));

      // Build genotype map for categorization
      const userGenotypes: Record<string, string> = {};
      for (const v of variants) {
        userGenotypes[v.rsid.toLowerCase()] = v.genotype;
        userGenotypes[v.rsid] = v.genotype;
      }

      // Call Contabo API
      const contaboResponse = await analyzeWithContabo(variantInputs, user.id);

      if (contaboResponse && contaboResponse.results.length > 0) {
        console.log(`[Complete] Received ${contaboResponse.results.length} results from Contabo`);
        
        // Categorize into health sections
        const sectionResults = contaboResultsToAnalysisFormat(contaboResponse.results, userGenotypes);
        
        const totalInsights = Object.values(sectionResults).reduce(
          (sum, s) => sum + Object.keys(s as any).length, 0
        );
        
        console.log(`[Complete] Categorized ${totalInsights} significant variants into health sections`);

        // Save with full results
        const success = await updateAnalysis(analysis_id, {
          status: "completed",
          results: {
            ...sectionResults,
            batch_info: {
              total_variants: variants.length,
              db_coverage_pct: contaboResponse.stats.coverage_pct,
              used_local_db: true,
              processing_end_time: new Date().toISOString(),
            },
            stats: contaboResponse.stats,
            progress: {
              phase: "done",
              pct: 100,
              message: "Analysis complete!",
              completed_at: new Date().toISOString(),
            },
          },
        });

        if (!success) {
          return NextResponse.json({ error: "Failed to update" }, { status: 500 });
        }

        return NextResponse.json({ success: true, total_insights: totalInsights });
      } else {
        console.error(`[Complete] No results from Contabo API`);
      }
    }

    // Fallback: just save stats without analysis
    console.warn(`[Complete] No variants provided, saving stats only`);
    const success = await updateAnalysis(analysis_id, {
      status: "completed",
      results: {
        stats,
        progress: {
          phase: "done",
          pct: 100,
          message: "Analysis complete!",
          completed_at: new Date().toISOString(),
        },
      },
    });

    if (!success) {
      return NextResponse.json({ error: "Failed to update" }, { status: 500 });
    }

    return NextResponse.json({ success: true });

  } catch (error: any) {
    console.error("[Complete] Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
