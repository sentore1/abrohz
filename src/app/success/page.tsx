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
  const refId = searchParams.get('ref');

  useEffect(() => {
    const createSubscription = async () => {
      if (!refId || subscriptionCreated || hasRun.current) return;
      hasRun.current = true;

      try {
        // Extract info from refId
        const parts = refId.split('_');
        if (parts.length >= 5) {
          const planName = parts[1];
          const billingCycle = parts[2];
          const emailPart = parts.slice(3, -1).join('_').replace('_at_', '@');
          
          const { data: { user } } = await supabase.auth.getUser();
          
          if (user) {
            const startDate = new Date();
            const endDate = new Date();
            if (billingCycle === 'monthly') {
              endDate.setMonth(endDate.getMonth() + 1);
            } else {
              endDate.setFullYear(endDate.getFullYear() + 1);
            }
            
            // Cancel old active subscriptions first
            await supabase
              .from('subscriptions')
              .update({ status: 'canceled' })
              .eq('user_id', user.id.toString())
              .eq('status', 'active');
            
            // Create new subscription
            const { data: newSub, error: subError } = await supabase.from('subscriptions').insert({
              user_id: user.id.toString(),
              plan_name: planName,
              billing_cycle: billingCycle,
              status: 'active',
              current_period_start: Math.floor(startDate.getTime() / 1000),
              current_period_end: Math.floor(endDate.getTime() / 1000),
              payment_reference: refId,
            });
            
            console.log('Subscription creation result:', newSub);
            console.log('Subscription creation error:', subError);
            console.log('User ID:', user.id);
            console.log('Plan details:', { planName, billingCycle, refId });
            
            if (subError) {
              console.error('Failed to create subscription:', subError.message);
            } else {
              setSubscriptionCreated(true);
              // Auto redirect immediately after successful subscription creation
              setTimeout(() => {
                window.location.href = '/dashboard';
              }, 1500);
            }
          }
        }
      } catch (error) {
        console.error('Error creating subscription:', error);
      } finally {
        setLoading(false);
      }
    };

    createSubscription();
  }, [refId, supabase]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Processing your subscription...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center max-w-md p-6">
        <div className="text-green-600 text-6xl mb-4">✓</div>
        <h1 className="text-2xl font-bold mb-2">Payment Successful!</h1>
        <p className="text-muted-foreground mb-6">
          Thank you for your purchase. Your subscription has been activated.
        </p>
        <div className="text-sm text-muted-foreground">
          Redirecting to dashboard...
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