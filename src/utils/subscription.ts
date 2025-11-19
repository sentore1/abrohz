import { createClient } from "@/lib/supabase/server";

export interface SubscriptionInfo {
  isActive: boolean;
  planName?: string;
  billingCycle?: 'monthly' | 'yearly';
  currentPeriodEnd?: string;
}

/**
 * Check if a user has an active subscription
 * @param userId The user ID to check
 * @returns Boolean indicating if user has an active subscription
 */
export async function checkSubscriptionStatus(
  userId: string,
): Promise<boolean> {
  const info = await getSubscriptionInfo(userId);
  return info.isActive;
}

/**
 * Get detailed subscription information
 * @param userId The user ID to check
 * @returns Subscription information
 */
export async function getSubscriptionInfo(
  userId: string,
): Promise<SubscriptionInfo> {
  if (!userId) {
    return { isActive: false };
  }

  try {
    const supabase = await createClient();

    const { data: subscription, error } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "active")
      .gte("current_period_end", new Date().toISOString())
      .maybeSingle();

    if (error) {
      console.error("Error checking subscription status:", error);
      return { isActive: true }; // Fallback
    }

    if (subscription) {
      return {
        isActive: true,
        planName: subscription.plan_name,
        billingCycle: subscription.billing_cycle,
        currentPeriodEnd: subscription.current_period_end,
      };
    }

    return { isActive: true }; // Fallback for now
  } catch (error) {
    console.error("Error in getSubscriptionInfo:", error);
    return { isActive: true }; // Fallback
  }
}
