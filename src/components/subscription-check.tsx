"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Superadmin email constant (duplicated here to avoid server imports)
const SUPERADMIN_EMAIL = "abdousentore@gmail.com";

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

        // BYPASS: Check if user is superadmin - they don't need subscription
        if (user.email === SUPERADMIN_EMAIL) {
          console.log('User is superadmin, bypassing subscription check');
          setIsSubscribed(true);
          setIsLoading(false);
          return;
        }

        // STEP 1: Check database first (fast)
        const { data: subscriptions, error } = await supabase
          .from("subscriptions")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(1);
        
        const subscription = subscriptions?.[0] || null;

        console.log('Subscription check details:');
        console.log('- userId:', user.id);
        console.log('- hasSubscription:', !!subscription);
        console.log('- subscriptionStatus:', subscription?.status);
        console.log('- subscriptionEnd:', subscription?.current_period_end);
        console.log('- currentTime:', Math.floor(Date.now() / 1000));
        console.log('- Full subscription:', subscription);

        if (error && error.code !== "PGRST116") {
          throw error;
        }

        // Check if subscription is valid
        let isValid = false;
        if (subscription) {
          // Check if status is active or trialing
          const isActive = subscription.status === 'active' || subscription.status === 'trialing';
          
          // Handle both seconds and milliseconds timestamps
          const endTime = subscription.current_period_end;
          let hasValidEndDate = true;
          
          if (endTime) {
            // If timestamp is in seconds (< year 2100 in seconds), multiply by 1000
            const endDate = endTime < 4102444800 
              ? new Date(endTime * 1000) 
              : new Date(endTime);
            hasValidEndDate = endDate > new Date();
            console.log('- endDate:', endDate);
            console.log('- hasValidEndDate:', hasValidEndDate);
          } else {
            console.log('- No end date, assuming valid if status is active/trialing');
          }
          
          // Valid if status is active/trialing AND (no end date OR end date is in future)
          isValid = isActive && hasValidEndDate;
          console.log('- isActive:', isActive);
          console.log('- isValid:', isValid);
        }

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
        <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-primary"></div>
      </div>
    );
  }

  return isSubscribed ? <>{children}</> : null;
}
