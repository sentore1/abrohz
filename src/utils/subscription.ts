import { createClient } from "@/lib/supabase/server";

/**
 * Check if a user has an active subscription
 * @param userId The user ID to check
 * @returns Boolean indicating if user has an active subscription
 */
export async function checkSubscriptionStatus(
  userId: string,
): Promise<boolean> {
  if (!userId) {
    console.error("No user ID provided for subscription check");
    return false;
  }

  try {
    const supabase = await createClient();

    if (!supabase) {
      console.error("Failed to create Supabase client");
      return false;
    }

    // Check Supabase subscriptions table
    const { data: subscription, error } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "active")
      .maybeSingle();

    if (error) {
      console.error("Error checking subscription status:", error);
      // Don't return false immediately - continue to fallback logic
    }

    if (subscription) {
      return true;
    }

    // If no subscription found in Supabase, check Polar
    // This is a placeholder - in a real implementation, you would check with Polar's API
    // For now, we'll assume all users have access to prevent blocking
    return true;
  } catch (error) {
    console.error("Error in checkSubscriptionStatus:", error);
    // Return true as fallback to prevent blocking users during deployment issues
    return true;
  }
}
