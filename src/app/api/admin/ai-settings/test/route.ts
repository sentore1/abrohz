import { createClient } from "@/lib/supabase/server";
import { AdminService } from "@/lib/admin";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";
import { testAIProvider } from "@/lib/ai-provider";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Check if user is superadmin
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isSuperAdmin = await AdminService.isSuperAdmin(user.email || "");

    if (!isSuperAdmin) {
      return NextResponse.json({ error: "Forbidden - Superadmin access required" }, { status: 403 });
    }

    const body = await request.json();
    const provider = body.provider;

    if (!provider) {
      return NextResponse.json(
        { error: "Provider configuration is required" },
        { status: 400 }
      );
    }

    // Test the provider
    const isWorking = await testAIProvider(provider);

    return NextResponse.json({
      success: isWorking,
      message: isWorking
        ? `${provider.provider_name} is working correctly`
        : `${provider.provider_name} test failed`,
    });
  } catch (error: any) {
    console.error("Error testing AI provider:", error);
    return NextResponse.json(
      { error: error.message || "Failed to test AI provider" },
      { status: 500 }
    );
  }
}
