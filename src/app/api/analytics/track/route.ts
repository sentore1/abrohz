import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  try {
    const { userId, pagePath, sessionId, userAgent, referrer } = await request.json();

    const supabase = await createClient();

    // Check if user is blocked
    if (userId) {
      const { data: user } = await supabase
        .from("users")
        .select("is_blocked")
        .eq("id", userId)
        .single();

      if (user?.is_blocked) {
        return NextResponse.json(
          { error: "User is blocked" },
          { status: 403 }
        );
      }
    }

    // Insert page visit
    await supabase.from("page_visits").insert({
      user_id: userId,
      page_path: pagePath,
      session_id: sessionId,
      user_agent: userAgent,
      referrer: referrer,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error tracking page visit:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
