import { NextResponse } from "next/server";
import { polarPricingService } from "@/lib/polar-pricing";

export const dynamic = 'force-dynamic';
export const revalidate = 300; // Cache for 5 minutes

export async function GET() {
  try {
    const plans = await polarPricingService.getPricingPlans();
    
    return NextResponse.json({
      success: true,
      plans,
    });
  } catch (error) {
    console.error("Error fetching pricing:", error);
    return NextResponse.json(
      { 
        success: false, 
        error: "Failed to fetch pricing",
        plans: [] 
      },
      { status: 500 }
    );
  }
}
