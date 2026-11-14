/**
 * POST /api/consent   — Grant consent for a data use type
 * GET  /api/consent   — Get all consent records for the current user
 */
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { grantConsent, getAllConsents } from "@/lib/clinical/patient-portal";

export const runtime = "nodejs";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const consents = await getAllConsents(user.id);
    return NextResponse.json({ consents });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { consentType, version, notes } = body;

    if (!consentType) {
      return NextResponse.json({ error: "consentType is required" }, { status: 400 });
    }

    const validTypes = ['research_use', 'ehr_sharing', 'third_party', 'genetic_counseling', 'deidentified', 'recontact'];
    if (!validTypes.includes(consentType)) {
      return NextResponse.json({ error: `Invalid consent type. Must be one of: ${validTypes.join(', ')}` }, { status: 400 });
    }

    const record = await grantConsent(user.id, consentType, {
      version: version || '1.0',
      notes: notes || '',
    });

    if (!record) {
      return NextResponse.json({ error: "Failed to record consent" }, { status: 500 });
    }

    return NextResponse.json({ consent: record, status: "granted" });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
