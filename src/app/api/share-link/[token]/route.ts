/**
 * GET /api/share-link/[token] — Provider accesses shared results via token
 * Public endpoint — does not require authentication (token IS the auth)
 */
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { accessShareLink } from "@/lib/clinical/patient-portal";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: { token: string } }
) {
  try {
    const token = params.token;
    if (!token) {
      return NextResponse.json({ error: "Token is required" }, { status: 400 });
    }

    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || null;
    const ua = request.headers.get('user-agent') || null;

    const result = await accessShareLink(token, ip || undefined, ua || undefined);

    if (!result.valid) {
      return NextResponse.json({ error: result.reason || "Invalid share link" }, { status: 403 });
    }

    return NextResponse.json({
      valid: true,
      data: result.data,
    });

  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
