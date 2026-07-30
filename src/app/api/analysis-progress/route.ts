/**
 * GET /api/analysis-progress?id=<analysisId>
 * Polls local PostgreSQL (via contabo-api) instead of Supabase.
 */
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { getAnalysisProgress } from "@/lib/analyses-client";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      console.error('[AnalysisProgress] Auth error:', authError?.message);
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const analysisId = searchParams.get("id");

    if (!analysisId) {
      return NextResponse.json({ error: "id is required" }, { status: 400 });
    }

    console.log(`[AnalysisProgress] Polling for user=${user.id}, analysis=${analysisId}`);

    // Poll local PostgreSQL via contabo-api
    const row = await getAnalysisProgress(user.id, analysisId);

    if (!row) {
      console.warn(`[AnalysisProgress] Not found: user=${user.id}, analysis=${analysisId}`);
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    console.log(`[AnalysisProgress] Status: ${row.status}, Progress: ${row.progress?.pct || 0}%`);

    return NextResponse.json({
      id:         row.id,
      status:     row.status,
      progress:   row.progress || { phase: "processing", pct: 0, message: "Processing..." },
      updated_at: row.updated_at,
    });

  } catch (err: any) {
    console.error('[AnalysisProgress] Error:', err.message);
    return NextResponse.json({ error: `Failed: ${err.message}` }, { status: 500 });
  }
}
