/**
 * GET /api/gtex?geneId=ENSG00000139618&tpm=245.3&tissue=whole_blood
 * Returns GTEx tissue-specific expression context for a gene.
 */
import { createClient }  from "@/lib/supabase/server";
import { NextResponse }   from "next/server";
import { NextRequest }    from "next/server";
import { contextualiseExpression } from "@/lib/gtex-client";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const geneId   = searchParams.get("geneId")   || "";
    const geneName = searchParams.get("geneName")  || geneId;
    const tpm      = parseFloat(searchParams.get("tpm") || "0");
    const tissue   = searchParams.get("tissue")    || "whole_blood";

    if (!geneId) {
      return NextResponse.json({ error: "geneId required" }, { status: 400 });
    }

    const ctx = await contextualiseExpression(geneId, geneName, tpm, tissue);
    return NextResponse.json(ctx);

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
