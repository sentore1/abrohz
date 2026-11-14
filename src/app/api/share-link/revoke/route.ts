/**
 * POST /api/share-link/revoke — Revoke a provider share link
 */
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { revokeShareLink } from "@/lib/clinical/patient-portal";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { shareLinkId } = body;

    if (!shareLinkId) {
      return NextResponse.json({ error: "shareLinkId is required" }, { status: 400 });
    }

    const success = await revokeShareLink(user.id, shareLinkId);
    if (!success) {
      return NextResponse.json({ error: "Share link not found or already revoked" }, { status: 404 });
    }

    return NextResponse.json({ status: "revoked" });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
