/**
 * POST /api/consent/revoke   Revoke consent for a data use type
 */
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { revokeConsent } from "@/lib/clinical/patient-portal";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { consentType } = body;

    if (!consentType) {
      return NextResponse.json({ error: "consentType is required" }, { status: 400 });
    }

    const success = await revokeConsent(user.id, consentType);
    if (!success) {
      return NextResponse.json({ error: "No active consent found for this type" }, { status: 404 });
    }

    return NextResponse.json({ status: "revoked" });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
