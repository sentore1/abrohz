"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export async function signUp(formData: FormData) {
  const email = formData.get("email")?.toString();
  const password = formData.get("password")?.toString();
  const fullName = formData.get("full_name")?.toString() || "";

  if (!email || !password) {
    throw new Error("Email and password are required");
  }

  try {
    const supabase = await createClient();

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });

    if (error) {
      throw new Error(error.message);
    }

    // If user is created, also create a record in the users table
    if (data.user) {
      const { error: insertError } = await supabase.from("users").insert({
        id: data.user.id,
        email: data.user.email,
        full_name: fullName,
        token_identifier: data.user.id,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });

      if (insertError) {
        console.error("Error creating user record:", insertError);
      }
    }

    return {
      success: true,
      message: "Check your email to confirm your account",
    };
  } catch (error) {
    console.error("Signup error:", error);
    throw error;
  }
}

export async function signIn(formData: FormData) {
  const email = formData.get("email")?.toString();
  const password = formData.get("password")?.toString();

  if (!email || !password) {
    return {
      error: "Email and password are required",
    };
  }

  try {
    const supabase = await createClient();

    // Attempt to sign in
    const { data: authData, error: authError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (authError) {
      console.error("Authentication error:", authError);
      return {
        error: authError.message,
      };
    }

    if (!authData.user) {
      console.error("No user returned after authentication");
      return {
        error: "Authentication failed. Please try again.",
      };
    }

    // Create or update user record in users table
    const { error: upsertError } = await supabase.from("users").upsert(
      {
        id: authData.user.id,
        email: authData.user.email,
        full_name: authData.user.user_metadata?.full_name || null,
        token_identifier: authData.user.id,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "id",
      },
    );

    if (upsertError) {
      console.error("Error upserting user:", upsertError);
    }

    // User is authenticated successfully
    return {
      success: true,
      message: "Login successful",
      redirectUrl: "/dashboard",
    };
  } catch (error) {
    console.error("Login error:", error);
    return {
      error: "An unexpected error occurred. Please try again.",
    };
  }
}

export async function signOut() {
  try {
    const supabase = await createClient();

    const { error } = await supabase.auth.signOut();
    if (error) throw error;

    return redirect("/sign-in");
  } catch (error) {
    console.error("Signout error:", error);
    return redirect("/sign-in");
  }
}

export async function forgotPassword(formData: FormData) {
  const email = formData.get("email")?.toString();

  if (!email) {
    throw new Error("Email is required");
  }

  try {
    const supabase = await createClient();

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL || "https://beautiful-nightingale4-s9xvp.view-3.tempo-dev.app"}/dashboard/reset-password`,
    });

    if (error) {
      throw new Error(error.message);
    }

    return {
      success: true,
      message: "Check your email for a password reset link",
    };
  } catch (error) {
    console.error("Forgot password error:", error);
    throw error;
  }
}

export async function checkUserSubscription(userId: string) {
  try {
    const supabase = await createClient();

    const { data: subscription } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "active")
      .single();

    return !!subscription;
  } catch (error) {
    console.error("Subscription check error:", error);
    return false;
  }
}

export async function resetPassword(formData: FormData) {
  const password = formData.get("password")?.toString();
  const confirmPassword = formData.get("confirmPassword")?.toString();

  if (!password || !confirmPassword) {
    return redirect(
      "/dashboard/reset-password?error=Password and confirm password are required",
    );
  }

  if (password !== confirmPassword) {
    return redirect("/dashboard/reset-password?error=Passwords do not match");
  }

  try {
    const supabase = await createClient();

    const { error } = await supabase.auth.updateUser({
      password: password,
    });

    if (error) {
      return redirect(
        `/dashboard/reset-password?error=${encodeURIComponent(error.message)}`,
      );
    }

    return redirect(
      "/dashboard/reset-password?message=Password updated successfully",
    );
  } catch (error) {
    console.error("Reset password error:", error);
    return redirect(
      "/dashboard/reset-password?error=An unexpected error occurred",
    );
  }
}
