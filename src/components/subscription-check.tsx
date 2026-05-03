"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

interface SubscriptionCheckProps {
  children: React.ReactNode;
  redirectTo?: string;
  verifyWithPolar?: boolean; // Option to verify with Polar API
}

export function SubscriptionCheck({
  children,
  redirectTo = "/pricing",
  verifyWithPolar = false,
}: SubscriptionCheckProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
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

        // STEP 1: Check database first (fast)
        const { data: subscriptions, error } = await supabase
          .from("subscriptions")
          .select("*")
          .eq("user_id", user.id)
          .eq("status", "active")
          .order("created_at", { ascending: false })
          .limit(1);
        
        const subscription = subscriptions?.[0] || null;

        console.log('Subscription check details:');
        console.log('- userId:', user.id);
        console.log('- hasSubscription:', !!subscription);
        console.log('- subscriptionStatus:', subscription?.status);
        console.log('- subscriptionEnd:', subscription?.current_period_end);
        console.log('- currentTime:', Math.floor(Date.now() / 1000));

        if (error && error.code !== "PGRST116") {
          throw error;
        }

        // Check if subscription is valid
        const isValid = subscription && 
          new Date(subscription.current_period_end * 1000) > new Date();

        if (isValid) {
          console.log('User has valid subscription in database');
          
          // STEP 2: Optional - Verify with Polar API (slower but accurate)
          if (verifyWithPolar) {
            try {
              console.log('Verifying subscription with Polar API...');
              const response = await fetch('/api/subscription/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ subscriptionId: subscription.stripe_id }),
              });
              
              const { isActive } = await response.json();
              
              if (!isActive) {
                console.log('Polar API says subscription is not active, updating database...');
                // Update database to match Polar
                await supabase
                  .from("subscriptions")
                  .update({ status: 'canceled' })
                  .eq("id", subscription.id);
                
                setIsSubscribed(false);
                router.push(redirectTo);
                return;
              }
              
              console.log('Polar API confirmed subscription is active');
            } catch (verifyError) {
              console.error('Error verifying with Polar, trusting database:', verifyError);
              // If Polar check fails, trust the database
            }
          }
          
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
  }, [redirectTo, router, supabase, verifyWithPolar]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return isSubscribed ? <>{children}</> : null;
}
