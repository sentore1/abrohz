"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface Subscription {
  plan_name: string;
  billing_cycle: string;
  status: string;
  current_period_end: string;
}

export function SubscriptionStatus() {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const fetchSubscription = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (user) {
        const { data } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('user_id', user.id)
          .eq('status', 'active')
          .single();
        
        setSubscription(data);
      }
      setLoading(false);
    };

    fetchSubscription();
  }, [supabase]);

  if (loading) return <div>Loading...</div>;

  if (!subscription) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Subscription Status</CardTitle>
        </CardHeader>
        <CardContent>
          <p>No active subscription</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Subscription Status</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex justify-between">
          <span>Plan:</span>
          <Badge>{subscription.plan_name}</Badge>
        </div>
        <div className="flex justify-between">
          <span>Billing:</span>
          <span>{subscription.billing_cycle}</span>
        </div>
        <div className="flex justify-between">
          <span>Status:</span>
          <Badge variant="default">{subscription.status}</Badge>
        </div>
        <div className="flex justify-between">
          <span>Expires:</span>
          <span>{new Date(subscription.current_period_end).toLocaleDateString()}</span>
        </div>
      </CardContent>
    </Card>
  );
}