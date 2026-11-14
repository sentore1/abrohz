/**
 * GET /api/clinical-trials?gene=BRCA1&drug=olaparib&status=RECRUITING
 * Search ClinicalTrials.gov for open trials matching gene+drug.
 */
import { createClient }  from "@/lib/supabase/server";
import { NextResponse }   from "next/server";
import { NextRequest }    from "next/server";
import { findTrialsForTherapyMatch } from "@/lib/clinicaltrials-client";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const gene   = searchParams.get("gene")   || "";
    const drug   = searchParams.get("drug")   || "";
    const status = (searchParams.get("status") || "RECRUITING") as "RECRUITING" | "ALL";

    if (!gene && !drug) {
      return NextResponse.json({ error: "gene or drug parameter required" }, { status: 400 });
    }

    const trials = await findTrialsForTherapyMatch(gene, drug, status);
    return NextResponse.json({ trials, total: trials.length, gene, drug });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
