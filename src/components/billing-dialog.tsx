"use client";

import { CheckIcon, CreditCard } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { CheckoutDialog } from "@/components/checkout-dialog";
import { createClient } from "@/lib/supabase/client";

export function BillingDialog() {
  const [selectedPlan, setSelectedPlan] = useState<"basic" | "premium" | "family">("premium");
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const supabase = createClient();

  const fetchSubscription = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .order('created_at', { ascending: false })
        .maybeSingle();
      
      // Transform subscription data to match expected format
      if (data) {
        const transformedData = {
          ...data,
          plan_name: data.metadata?.planName || 'Premium',
          billing_cycle: data.interval || 'monthly',
        };
        setSubscription(transformedData);
      } else {
        setSubscription(null);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchSubscription();
  }, [supabase]);

  const plans = [
    { id: "basic" as const, name: "Basic", price: "$40", description: "Monthly", features: ["Health Insights", "700K+ Markers", "PDF Reports"] },
    { id: "premium" as const, name: "Premium", price: "$99", description: "Monthly", features: ["All Basic", "Ancestry", "Traits Analysis"] },
    { id: "family" as const, name: "Family", price: "$199", description: "Monthly", features: ["All Premium", "5 Members", "Priority Support"] },
  ];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="w-full justify-start gap-2">
          <CreditCard className="h-4 w-4" />
          Billing
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{subscription ? 'Current Subscription' : 'Simple Pricing'}</DialogTitle>
          <DialogDescription>
            {subscription ? 'Manage your subscription' : 'Choose the plan that fits your needs'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {subscription && (
            <div className="p-4 border rounded-lg bg-green-50">
              <div className="flex justify-between items-center mb-2">
                <span className="font-semibold">Active Plan: {subscription.plan_name}</span>
                <Badge variant="default">Active</Badge>
              </div>
              <div className="text-sm text-muted-foreground mb-3">
                <p>Billing: {subscription.billing_cycle}</p>
                <p>Expires: {new Date(subscription.current_period_end * 1000).toLocaleDateString()}</p>
                <p className="text-xs mt-1">Powered by Polar.sh</p>
              </div>
              {subscription.plan_name !== 'Family' && (
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="flex-1"
                    onClick={() => setShowUpgrade(true)}
                  >
                    Upgrade Plan
                  </Button>
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    onClick={fetchSubscription}
                  >
                    Refresh
                  </Button>
                </div>
              )}
            </div>
          )}
          {showUpgrade && subscription && (
            <div className="space-y-3">
              <h4 className="font-semibold">Upgrade Options</h4>
              {subscription.plan_name === 'Basic' && (
                <div className="p-3 border rounded-lg">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-medium">Premium Plan</span>
                      <p className="text-sm text-muted-foreground">$99/month</p>
                    </div>
                    <CheckoutDialog planName="Premium" monthlyPrice={99} yearlyPrice={99} />
                  </div>
                </div>
              )}
              {(subscription.plan_name === 'Basic' || subscription.plan_name === 'Premium') && (
                <div className="p-3 border rounded-lg">
                  <div className="flex justify-between items-center">
                    <div>
                      <span className="font-medium">Family Plan</span>
                      <p className="text-sm text-muted-foreground">$199/month</p>
                    </div>
                    <CheckoutDialog planName="Family" monthlyPrice={199} yearlyPrice={199} />
                  </div>
                </div>
              )}
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => setShowUpgrade(false)}>
                  Cancel
                </Button>
                <Button 
                  size="sm" 
                  variant="outline" 
                  onClick={() => {
                    setShowUpgrade(false);
                    fetchSubscription();
                  }}
                >
                  Refresh
                </Button>
              </div>
            </div>
          )}
          {!subscription && !loading && (
            <>
              <div className="grid grid-cols-3 gap-2">
                {plans.map((plan) => (
                  <button
                    className={cn(
                      "flex flex-col items-center justify-center rounded-lg border-2 p-4 transition-colors",
                      selectedPlan === plan.id
                        ? "border-primary bg-primary/5"
                        : "border-input hover:border-primary/50"
                    )}
                    key={plan.id}
                    onClick={() => setSelectedPlan(plan.id)}
                    type="button"
                  >
                    <span className="font-semibold">{plan.name}</span>
                    <span className="font-bold text-lg">{plan.price}</span>
                    <span className="text-center text-muted-foreground text-xs">
                      {plan.description}
                    </span>
                  </button>
                ))}
              </div>
              <div className="space-y-2">
                <h4 className="font-semibold text-sm">Features included:</h4>
                <ul className="space-y-2">
                  {plans.find((p) => p.id === selectedPlan)?.features.map((feature, index) => (
                    <li className="flex items-center gap-2 text-sm" key={index}>
                      <CheckIcon className="h-4 w-4 text-primary" />
                      <span>✓ {feature}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-muted-foreground mt-4">30-day money-back guarantee • No hidden fees</p>
              </div>
            </>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          {!subscription && !showUpgrade && (
            <CheckoutDialog 
              planName={plans.find((p) => p.id === selectedPlan)?.name || ""}
              monthlyPrice={selectedPlan === "basic" ? 40 : selectedPlan === "premium" ? 99 : 199}
              yearlyPrice={selectedPlan === "basic" ? 400 : selectedPlan === "premium" ? 990 : 1990}
            />
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}