import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Check if user is admin
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", user.id)
      .single();

    if (!profile?.is_admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Fetch all AI provider settings
    const { data: providers, error } = await supabase
      .from("ai_provider_settings")
      .select("*")
      .order("priority", { ascending: false });

    if (error) {
      console.error("Error fetching AI providers:", error);
      return NextResponse.json(
        { error: "Failed to fetch AI providers" },
        { status: 500 }
      );
    }

    return NextResponse.json(providers || []);
  } catch (error) {
    console.error("Error in GET /api/admin/ai-settings:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Check if user is admin
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", user.id)
      .single();

    if (!profile?.is_admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const {
      id,
      provider_name,
      api_key,
      model_name,
      is_active,
      is_default,
      priority,
      max_tokens,
      temperature,
    } = body;

    // If setting as default, unset other defaults
    if (is_default) {
      await supabase
        .from("ai_provider_settings")
        .update({ is_default: false })
        .neq("id", id || "");
    }

    // Upsert the provider
    const { data, error } = await supabase
      .from("ai_provider_settings")
      .upsert({
        ...(id && { id }),
        provider_name,
        api_key,
        model_name,
        is_active,
        is_default,
        priority,
        max_tokens,
        temperature,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error("Error saving AI provider:", error);
      return NextResponse.json(
        { error: "Failed to save AI provider" },
        { status: 500 }
      );
    }

    return NextResponse.json(data);
  } catch (error) {
    console.error("Error in POST /api/admin/ai-settings:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Check if user is admin
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("is_admin")
      .eq("id", user.id)
      .single();

    if (!profile?.is_admin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Provider ID is required" },
        { status: 400 }
      );
    }

    const { error } = await supabase
      .from("ai_provider_settings")
      .delete()
      .eq("id", id);

    if (error) {
      console.error("Error deleting AI provider:", error);
      return NextResponse.json(
        { error: "Failed to delete AI provider" },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error in DELETE /api/admin/ai-settings:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
