/**
 * POST /api/check-ddi
 * Check drug-drug interactions for a list of medications.
 * Returns matching interactions from the DRUG_INTERACTIONS_DATABASE.
 */
import { createClient }  from "@/lib/supabase/server";
import { NextResponse }   from "next/server";
import { NextRequest }    from "next/server";
import { checkDrugInteractions } from "@/lib/cdss/cdss-engine";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { medications } = body;

    if (!Array.isArray(medications) || medications.length < 2) {
      return NextResponse.json({ error: "At least 2 medications required" }, { status: 400 });
    }

    if (medications.length > 20) {
      return NextResponse.json({ error: "Maximum 20 medications" }, { status: 400 });
    }

    const result = checkDrugInteractions(medications);
    return NextResponse.json(result);

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
