"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface SubscriptionCheckProps {
  children: React.ReactNode;
  redirectTo?: string;
}

export function SubscriptionCheck({
  children,
  redirectTo = "/pricing",
}: SubscriptionCheckProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    // Use a non-async function for the effect
    const checkSubscription = async () => {
      try {
        // Get user
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          router.push("/sign-in");
          return;
        }

        // Check subscription in Supabase
        const { data: subscriptions, error } = await supabase
          .from("subscriptions")
          .select("*")
          .eq("user_id", user.id)
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(1);
        
        const subscription = subscriptions?.[0] || null;

        console.log('Subscription check details:');
        console.log('- subscription:', subscription);
        console.log('- error:', error);
        console.log('- error message:', error?.message);
        console.log('- error code:', error?.code);
        console.log('- userId:', user.id);
        console.log('- hasSubscription:', !!subscription);
        console.log('- subscriptionStatus:', subscription?.status);
        console.log('- subscriptionEnd:', subscription?.current_period_end);
        console.log('- currentTime:', Math.floor(Date.now() / 1000));

        if (error && error.code !== "PGRST116") {
          // PGRST116 is "not found" error, which is expected if no subscription exists
          throw error;
        }

        if (subscription && new Date(subscription.current_period_end * 1000) > new Date()) {
          console.log('User has valid subscription');
          setIsSubscribed(true);
        } else {
          console.log('No valid subscription found, redirecting to pricing');
          setIsSubscribed(false);
          router.push(redirectTo);
        }
      } catch (error) {
        console.error("Error checking subscription:", error);
        setIsSubscribed(false);
        router.push(redirectTo);
      } finally {
        setIsLoading(false);
      }
    };

    checkSubscription();
  }, [redirectTo, router, supabase]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return isSubscribed ? <>{children}</> : null;
}
