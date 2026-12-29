/**
 * POST /api/share-link    Create a secure share link for a provider
 * GET  /api/share-link    Get all share links for the current user
 */
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { createShareLink, getShareLinks } from "@/lib/clinical/patient-portal";

export const runtime = "nodejs";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const links = await getShareLinks(user.id);
    return NextResponse.json({ shareLinks: links });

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
    const { provider, reportType, analysisId, expiresInHours, maxAccesses } = body;

    if (!provider?.name || !provider?.email || !reportType || !analysisId) {
      return NextResponse.json(
        { error: "provider.name, provider.email, reportType, and analysisId are required" },
        { status: 400 }
      );
    }

    const validRoles = ['physician', 'genetic_counselor', 'researcher', 'patient'];
    if (!provider.role || !validRoles.includes(provider.role)) {
      return NextResponse.json(
        { error: `provider.role must be one of: ${validRoles.join(', ')}` },
        { status: 400 }
      );
    }

    const link = await createShareLink(user.id, provider, {
      reportType,
      analysisId,
      expiresInHours: expiresInHours || 72,
      maxAccesses: maxAccesses ?? undefined,
    });

    if (!link) {
      return NextResponse.json({ error: "Failed to create share link" }, { status: 500 });
    }

    // Build the shareable URL
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || request.nextUrl.origin;
    const shareUrl = `${baseUrl}/shared/${link.share_token}`;

    return NextResponse.json({
      shareLink: link,
      url: shareUrl,
      expiresAt: link.expires_at,
    });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
