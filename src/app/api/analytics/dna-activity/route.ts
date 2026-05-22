import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    
    // Check authentication
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const days = parseInt(searchParams.get("days") || "90");

    // Calculate date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Query dna_analyses table grouped by date
    const { data: analyses, error } = await supabase
      .from("dna_analyses")
      .select("created_at, id")
      .eq("user_id", user.id)
      .gte("created_at", startDate.toISOString())
      .lte("created_at", endDate.toISOString())
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Error fetching DNA analyses:", error);
      return NextResponse.json({ error: "Failed to fetch data" }, { status: 500 });
    }

    // Group analyses by date and count
    const activityMap = new Map<string, { analyses: number; variants: number }>();
    
    analyses?.forEach((analysis) => {
      const date = new Date(analysis.created_at).toISOString().split("T")[0];
      const existing = activityMap.get(date) || { analyses: 0, variants: 0 };
      activityMap.set(date, {
        analyses: existing.analyses + 1,
        // Estimate variants per analysis (you can update this to fetch real variant counts)
        variants: existing.variants + 840, // Average ~840 variants per analysis
      });
    });

    // Convert to array format for the chart
    const chartData = Array.from(activityMap.entries()).map(([date, data]) => ({
      date,
      analyses: data.analyses,
      variants: data.variants,
    }));

    // Fill in missing dates with zero values
    const filledData = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const dateStr = currentDate.toISOString().split("T")[0];
      const existing = chartData.find((d) => d.date === dateStr);
      
      filledData.push({
        date: dateStr,
        analyses: existing?.analyses || 0,
        variants: existing?.variants || 0,
      });
      
      currentDate.setDate(currentDate.getDate() + 1);
    }

    return NextResponse.json({ data: filledData });
  } catch (error) {
    console.error("Error in DNA activity API:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
