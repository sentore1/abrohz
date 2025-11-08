import { createClient } from "@/lib/supabase/client";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const notifications = [
      {
        id: 1,
        title: "DNA Analysis Complete",
        message: "Your genetic analysis results are ready to view",
        type: "success",
        read: false,
        created_at: new Date().toISOString()
      },
      {
        id: 2,
        title: "New Health Insights",
        message: "We found 3 new genetic variants in your profile",
        type: "info",
        read: false,
        created_at: new Date().toISOString()
      },
      {
        id: 3,
        title: "Report Generated",
        message: "Your PDF report is ready for download",
        type: "success",
        read: true,
        created_at: new Date().toISOString()
      }
    ];

    return NextResponse.json({ notifications });
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch notifications" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { notificationId } = await request.json();
    
    console.log(`Marking notification ${notificationId} as read for user ${user.id}`);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Failed to update notification" }, { status: 500 });
  }
}