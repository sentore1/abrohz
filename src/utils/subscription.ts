import { createClient } from "@/lib/supabase/server";
import { hasFeatureAccess, type FeatureName } from "./feature-access";

export interface SubscriptionInfo {
  isActive: boolean;
  planName?: string;
  billingCycle?: 'monthly' | 'yearly';
  currentPeriodEnd?: string;
  hasFeature?: (feature: FeatureName) => boolean;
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

    const now = new Date();
    const gracePeriod = new Date(now);
    gracePeriod.setDate(gracePeriod.getDate() - 3); // 3 day grace period

    const { data: subscription, error } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", userId)
      .eq("status", "active")
      .gte("current_period_end", gracePeriod.toISOString())
      .maybeSingle();

    // Auto-expire subscriptions past grace period
    if (subscription && new Date(subscription.current_period_end) < gracePeriod) {
      await supabase
        .from("subscriptions")
        .update({ status: "expired" })
        .eq("id", subscription.id);
      return { isActive: false };
    }

    if (error) {
      console.error("Error checking subscription status:", error);
      return { isActive: true }; // Fallback
    }

    if (subscription) {
      const planName = subscription.plan_name;
      return {
        isActive: true,
        planName,
        billingCycle: subscription.billing_cycle,
        currentPeriodEnd: subscription.current_period_end,
        hasFeature: (feature: FeatureName) => hasFeatureAccess(planName, feature),
      };
    }

    return { isActive: true }; // Fallback for now
  } catch (error) {
    console.error("Error in getSubscriptionInfo:", error);
    return { isActive: true }; // Fallback
  }
}
