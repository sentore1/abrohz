import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { createAnalysis } from "@/lib/analyses-client";

/**
 * POST /api/analyze-dna/init
 * Create a pending analysis record before streaming starts
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { file_size, file_name } = await request.json();

    const analysis = await createAnalysis(user.id, {
      progress: {
        phase: "queued",
        pct: 0,
        message: `Preparing to upload ${file_name} (${(file_size / 1024 / 1024).toFixed(1)} MB)...`,
        started_at: new Date().toISOString(),
      },
    });

    if (!analysis) {
      return NextResponse.json({ error: "Failed to create analysis" }, { status: 500 });
    }

    return NextResponse.json({ analysis_id: analysis.id });

  } catch (error: any) {
    console.error("[Init] Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
