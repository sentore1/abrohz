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
        const { data: subscription, error } = await supabase
          .from("subscriptions")
          .select("*")
          .eq("user_id", user.id)
          .eq("status", "active")
          .single();

        if (error && error.code !== "PGRST116") {
          // PGRST116 is "not found" error, which is expected if no subscription exists
          throw error;
        }

        if (subscription) {
          setIsSubscribed(true);
        } else {
          // For now, assume all users have access
          // In a real implementation, check with Polar's API
          setIsSubscribed(true);
          // Uncomment to redirect users without subscription
          // router.push(redirectTo);
        }
      } catch (error) {
        console.error("Error checking subscription:", error);
        // Uncomment to redirect on error
        // router.push(redirectTo);

        // For now, allow access even on error
        setIsSubscribed(true);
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
