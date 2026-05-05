"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function SuccessContent() {
  const [loading, setLoading] = useState(true);
  const [subscriptionCreated, setSubscriptionCreated] = useState(false);
  const hasRun = useRef(false);
  const searchParams = useSearchParams();
  const router = useRouter();
  const supabase = createClient();
  const sessionId = searchParams.get('session_id');

  useEffect(() => {
    const verifyCheckout = async () => {
      if (!sessionId || subscriptionCreated || hasRun.current) return;
      hasRun.current = true;

      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          router.push('/sign-in?redirect=dashboard');
          return;
        }

        // Poll for subscription creation (check every 2 seconds for up to 20 seconds)
        let attempts = 0;
        const maxAttempts = 10;
        
        const checkSubscription = async (): Promise<boolean> => {
          const { data: subscriptions } = await supabase
            .from("subscriptions")
            .select("*")
            .eq("user_id", user.id)
            .eq("status", "active")
            .order("created_at", { ascending: false })
            .limit(1);
          
          return !!(subscriptions && subscriptions.length > 0);
        };

        const pollSubscription = async () => {
          attempts++;
          console.log(`Checking for subscription (attempt ${attempts}/${maxAttempts})...`);
          
          const hasSubscription = await checkSubscription();
          
          if (hasSubscription) {
            console.log('Subscription found! Redirecting to dashboard...');
            setSubscriptionCreated(true);
            setTimeout(() => {
              window.location.href = '/dashboard';
            }, 1000);
          } else if (attempts < maxAttempts) {
            // Try again in 2 seconds
            setTimeout(pollSubscription, 2000);
          } else {
            // Max attempts reached, redirect anyway
            console.log('Max attempts reached, redirecting to dashboard...');
            setSubscriptionCreated(true);
            setTimeout(() => {
              window.location.href = '/dashboard';
            }, 1000);
          }
        };

        // Start polling
        pollSubscription();
        
      } catch (error) {
        console.error('Error verifying checkout:', error);
      } finally {
        setLoading(false);
      }
    };

    verifyCheckout();
  }, [sessionId, supabase, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center bg-white p-8 rounded-2xl shadow-xl max-w-md">
          <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-600 mx-auto mb-4"></div>
          <p className="text-lg font-medium text-gray-700">Processing your subscription...</p>
          <p className="text-sm text-gray-500 mt-2">Waiting for payment confirmation</p>
          <div className="mt-4 text-xs text-gray-400">
            This may take up to 20 seconds
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-white">
      <div className="text-center max-w-md p-8 bg-white rounded-2xl shadow-xl">
        <h1 className="text-3xl font-bold mb-3 text-gray-900">Payment Successful!</h1>
        <p className="text-gray-600 mb-6 text-lg">
          Thank you for your purchase. Your subscription has been activated.
        </p>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-blue-800">
            Welcome to 4DNA! You now have access to all premium features.
          </p>
        </div>
        <div className="space-y-3">
          <div className="text-sm text-gray-500 flex items-center justify-center gap-2">
            <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-b-2 border-blue-600"></div>
            Redirecting to dashboard in 5 seconds...
          </div>
          <button
            onClick={() => window.location.href = '/dashboard'}
            className="text-sm text-blue-600 hover:text-blue-700 underline"
          >
            Go to Dashboard Now
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
      </div>
    }>
      <SuccessContent />
    </Suspense>
  );
}