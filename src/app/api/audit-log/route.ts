/**
 * GET /api/audit-log   Get audit log entries for the current user
 */
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { getAuditLog } from "@/lib/clinical/patient-portal";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get('limit') || '50');

    const logs = await getAuditLog(user.id, limit);
    return NextResponse.json({ auditLog: logs });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
