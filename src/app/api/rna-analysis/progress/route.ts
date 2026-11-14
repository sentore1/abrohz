/**
 * GET /api/rna-analysis/progress?id=<analysisId>
 * Polls contabo-api PostgreSQL for RNA analysis progress.
 * Mirrors /api/analysis-progress but for RNA analyses.
 */

import { createClient } from "@/lib/supabase/server";
import { NextResponse }  from "next/server";
import { NextRequest }   from "next/server";
import { getRnaAnalysisProgress } from "@/lib/rna-analyses-client";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const analysisId = searchParams.get("id");

    if (!analysisId) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    console.log(`[RNA Progress] Polling for user=${user.id}, analysis=${analysisId}`);

    // Poll contabo-api PostgreSQL
    const row = await getRnaAnalysisProgress(user.id, analysisId);

    if (!row) {
      console.warn(`[RNA Progress] Not found: user=${user.id}, analysis=${analysisId}`);
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    console.log(`[RNA Progress] Status: ${row.status}, Progress: ${row.progress?.pct || 0}%`);

    return NextResponse.json({
      id:         row.id,
      status:     row.status,
      progress:   row.progress || { phase: "processing", pct: 0, message: "Processing..." },
      updated_at: row.updated_at,
    });

  } catch (err: any) {
    console.error("[RNA Progress] Error:", err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
