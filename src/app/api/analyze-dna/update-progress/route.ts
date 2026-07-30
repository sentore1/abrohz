import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { updateAnalysis } from "@/lib/analyses-client";

/**
 * POST /api/analyze-dna/update-progress
 * Update analysis progress during streaming
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { analysis_id, progress } = await request.json();

    if (!analysis_id || !progress) {
      return NextResponse.json({ error: "analysis_id and progress required" }, { status: 400 });
    }

    const success = await updateAnalysis(analysis_id, {
      results: {
        progress: {
          ...progress,
          updated_at: new Date().toISOString(),
        },
      },
    });

    if (!success) {
      return NextResponse.json({ error: "Failed to update" }, { status: 500 });
    }

    return NextResponse.json({ success: true });

  } catch (error: any) {
    console.error("[UpdateProgress] Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
