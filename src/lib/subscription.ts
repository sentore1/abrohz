import { createClient } from "@/lib/supabase/server";
import { polarService } from "@/lib/polar";

/**
 * Subscription Management Service
 * Handles subscription lifecycle, upgrades, downgrades, and cancellations
 */

export interface Subscription {
  id: string;
  user_id: string;
  stripe_id: string;
  customer_id: string;
  price_id: string;
  status: string;
  plan_name: string;
  current_period_start: number;
  current_period_end: number;
  cancel_at_period_end: boolean;
  canceled_at: number | null;
  interval: string;
  amount: number;
  currency: string;
}

export class SubscriptionService {
  /**
   * Get user's active subscription
   */
  static async getUserSubscription(userId: string): Promise<Subscription | null> {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("user_id", userId)
      .in("status", ["active", "trialing"])
      .single();

    if (error || !data) {
      return null;
    }

    return data as Subscription;
  }

  /**
   * Check if user has active subscription
   */
  static async hasActiveSubscription(userId: string): Promise<boolean> {
    const subscription = await this.getUserSubscription(userId);
    return subscription !== null && subscription.status === "active";
  }

  /**
   * Get subscription status with details
   */
  static async getSubscriptionStatus(userId: string) {
    const subscription = await this.getUserSubscription(userId);

    if (!subscription) {
      return {
        hasSubscription: false,
        status: "none",
        planName: null,
        expiresAt: null,
        willCancel: false,
      };
    }

    return {
      hasSubscription: true,
      status: subscription.status,
      planName: subscription.plan_name,
      expiresAt: new Date(subscription.current_period_end * 1000),
      willCancel: subscription.cancel_at_period_end,
      canceledAt: subscription.canceled_at
        ? new Date(subscription.canceled_at * 1000)
        : null,
    };
  }

  /**
   * Cancel subscription (at period end)
   */
  static async cancelSubscription(userId: string): Promise<{
    success: boolean;
    message: string;
  }> {
    try {
      const subscription = await this.getUserSubscription(userId);

      if (!subscription) {
        return {
          success: false,
          message: "No active subscription found",
        };
      }

      // Cancel in Polar
      await polarService.cancelSubscription(subscription.stripe_id);

      // Update in database
      const supabase = await createClient();
      await supabase
        .from("subscriptions")
        .update({
          cancel_at_period_end: true,
          updated_at: new Date().toISOString(),
        })
        .eq("id", subscription.id);

      return {
        success: true,
        message: "Subscription will be cancelled at the end of the billing period",
      };
    } catch (error) {
      console.error("Error cancelling subscription:", error);
      return {
        success: false,
        message: "Failed to cancel subscription",
      };
    }
  }

  /**
   * Reactivate a cancelled subscription
   */
  static async reactivateSubscription(userId: string): Promise<{
    success: boolean;
    message: string;
  }> {
    try {
      const subscription = await this.getUserSubscription(userId);

      if (!subscription) {
        return {
          success: false,
          message: "No subscription found",
        };
      }

      if (!subscription.cancel_at_period_end) {
        return {
          success: false,
          message: "Subscription is not scheduled for cancellation",
        };
      }

      // Update in database
      const supabase = await createClient();
      await supabase
        .from("subscriptions")
        .update({
          cancel_at_period_end: false,
          updated_at: new Date().toISOString(),
        })
        .eq("id", subscription.id);

      return {
        success: true,
        message: "Subscription reactivated successfully",
      };
    } catch (error) {
      console.error("Error reactivating subscription:", error);
      return {
        success: false,
        message: "Failed to reactivate subscription",
      };
    }
  }

  /**
   * Create checkout session for new subscription or upgrade
   */
  static async createCheckoutSession(params: {
    userId: string;
    userEmail: string;
    productId: string;
    planName: string;
    successUrl: string;
  }): Promise<{
    success: boolean;
    checkoutUrl?: string;
    message?: string;
  }> {
    try {
      // Check if user already has subscription
      const existingSubscription = await this.getUserSubscription(params.userId);

      const result = await polarService.createCheckoutSession({
        priceId: params.productId, // Note: This is actually a priceId, not productId
        customerEmail: params.userEmail,
        successUrl: params.successUrl,
        metadata: {
          userId: params.userId,
          planName: params.planName,
          isUpgrade: existingSubscription ? "true" : "false",
          previousPlan: existingSubscription?.plan_name || "none",
        },
      });

      return {
        success: true,
        checkoutUrl: result.checkoutUrl,
      };
    } catch (error) {
      console.error("Error creating checkout session:", error);
      return {
        success: false,
        message: "Failed to create checkout session",
      };
    }
  }

  /**
   * Handle subscription change from webhook
   */
  static async handleSubscriptionChange(data: any): Promise<void> {
    const supabase = await createClient();
    const userId = data.metadata?.userId;

    console.log('Processing subscription change:', {
      subscriptionId: data.id,
      userId,
      status: data.status,
      productId: data.product_id,
      priceId: data.price_id,
    });

    if (!userId) {
      console.error("No userId in subscription metadata — cannot save subscription");
      return;
    }

    if (!data.current_period_end) {
      console.error("No current_period_end in subscription data — cannot save subscription");
      return;
    }

    const startDate = data.current_period_start ? new Date(data.current_period_start) : new Date();
    const endDate = new Date(data.current_period_end);

    // Get plan name from metadata first, fallback to product lookup
    let planName = data.metadata?.planName || "Unknown";
    
    // If no plan name in metadata, try to get from product
    if (planName === "Unknown" && data.product_id) {
      const product = await polarService.getProduct(data.product_id);
      planName = product?.name || "Unknown";
    }

    console.log('Subscription plan name:', planName);

    // Check if subscription exists
    const { data: existingSub } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("stripe_id", data.id)
      .single();

    const subscriptionData = {
      user_id: userId,
      stripe_id: data.id,
      customer_id: data.customer_id,
      price_id: data.price_id || data.product_id,
      plan_name: planName,
      status: data.status,
      current_period_start: Math.floor(startDate.getTime() / 1000),
      current_period_end: Math.floor(endDate.getTime() / 1000),
      cancel_at_period_end: data.cancel_at_period_end || false,
      interval: data.recurring_interval || "month",
      amount: data.amount || 0,
      currency: data.currency || "usd",
      metadata: data.metadata || {},
      updated_at: new Date().toISOString(),
    };

    if (existingSub) {
      // Update existing subscription
      await supabase
        .from("subscriptions")
        .update(subscriptionData)
        .eq("stripe_id", data.id);

      console.log("Subscription updated for user:", userId);
    } else {
      // Create new subscription
      await supabase.from("subscriptions").insert({
        ...subscriptionData,
        created_at: new Date().toISOString(),
      });

      console.log("Subscription created for user:", userId);
    }

    // Log the change
    await supabase.from("subscription_changes").insert({
      user_id: userId,
      subscription_id: data.id,
      change_type: existingSub ? "updated" : "created",
      old_plan: existingSub?.plan_name || null,
      new_plan: planName,
      old_status: existingSub?.status || null,
      new_status: data.status,
      changed_at: new Date().toISOString(),
    });
  }

  /**
   * Handle subscription cancellation from webhook
   */
  static async handleSubscriptionCancellation(data: any): Promise<void> {
    const supabase = await createClient();

    const { data: subscription } = await supabase
      .from("subscriptions")
      .select("*")
      .eq("stripe_id", data.id)
      .single();

    await supabase
      .from("subscriptions")
      .update({
        status: "canceled",
        canceled_at: Math.floor(Date.now() / 1000),
        updated_at: new Date().toISOString(),
      })
      .eq("stripe_id", data.id);

    // Log the cancellation
    if (subscription) {
      await supabase.from("subscription_changes").insert({
        user_id: subscription.user_id,
        subscription_id: data.id,
        change_type: "canceled",
        old_plan: subscription.plan_name,
        new_plan: null,
        old_status: subscription.status,
        new_status: "canceled",
        changed_at: new Date().toISOString(),
      });
    }

    console.log("Subscription canceled:", data.id);
  }

  /**
   * Get subscription history for user
   */
  static async getSubscriptionHistory(userId: string) {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("subscription_changes")
      .select("*")
      .eq("user_id", userId)
      .order("changed_at", { ascending: false });

    if (error) {
      console.error("Error fetching subscription history:", error);
      return [];
    }

    return data || [];
  }
}
