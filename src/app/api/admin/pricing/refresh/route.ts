import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { AdminService } from "@/lib/admin";
import { polarPricingService } from "@/lib/polar-pricing";
import { revalidatePath } from "next/cache";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isSuperAdmin = await AdminService.isSuperAdmin(user.email || "");

    if (!isSuperAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Force refresh pricing from Polar
    const plans = await polarPricingService.refreshPricing();

    // Revalidate the pricing page
    revalidatePath("/pricing");

    return NextResponse.json({
      success: true,
      plans,
      message: "Pricing refreshed successfully",
    });
  } catch (error) {
    console.error("Error refreshing pricing:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
