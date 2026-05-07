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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { CheckoutDialog } from "@/components/checkout-dialog";
import { createClient } from "@/lib/supabase/client";

interface PricingPlan {
  id: string;
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  features: string[];
  description: string;
}

export function BillingDialog() {
  const [selectedPlan, setSelectedPlan] = useState<string>("premium");
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showUpgrade, setShowUpgrade] = useState(false);
  const [plans, setPlans] = useState<PricingPlan[]>([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const supabase = createClient();

  const fetchSubscription = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      console.log('Fetching subscription for user:', user?.id);
      
      if (user) {
        // Order: active first, then trialing; use limit(1) to avoid maybeSingle() error on multiple rows
        const { data, error } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('user_id', user.id)
          .in('status', ['active', 'trialing'])
          .order('status', { ascending: true }) // 'active' sorts before 'trialing'
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        
        console.log('Subscription query result:', { data, error });
        
        // Transform subscription data to match expected format
        if (data) {
          const transformedData = {
            ...data,
            plan_name: data.metadata?.planName || data.plan_name || 'Premium',
            billing_cycle: data.interval || 'monthly',
          };
          console.log('Setting subscription:', transformedData);
          setSubscription(transformedData);
        } else {
          console.log('No active subscription found');
          setSubscription(null);
        }
      }
    } catch (error) {
      console.error('Error fetching subscription:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPlans = async () => {
    setPlansLoading(true);
    try {
      const response = await fetch('/api/pricing');
      if (response.ok) {
        const data = await response.json();
        setPlans(data.plans || []);
        // Set default selected plan to the first one or premium
        if (data.plans && data.plans.length > 0) {
          const premiumPlan = data.plans.find((p: PricingPlan) => 
            p.name.toLowerCase().includes('premium')
          );
          setSelectedPlan(premiumPlan?.id || data.plans[0].id);
        }
      }
    } catch (error) {
      console.error('Error fetching plans:', error);
    } finally {
      setPlansLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscription();
    fetchPlans();
  }, [supabase]);

  const handleSyncPolar = async () => {
    setSyncing(true);
    try {
      console.log('Starting Polar sync...');
      const response = await fetch('/api/sync-polar-subscriptions', {
        method: 'POST',
      });
      
      console.log('Sync response status:', response.status);
      const data = await response.json();
      console.log('Sync response data:', data);
      
      if (data.success) {
        alert(`Success! ${data.message}\nPlan: ${data.subscription?.plan || 'N/A'}`);
        await fetchSubscription();
      } else {
        const errorMsg = data.message || data.error || 'Failed to sync subscription';
        console.error('Sync failed:', data);
        alert(`Sync failed: ${errorMsg}\n\nDetails: ${data.hint || data.details || 'Check console for more info'}`);
      }
    } catch (error) {
      console.error('Sync error:', error);
      alert(`Network error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setSyncing(false);
    }
  };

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
          <DialogTitle>
            {loading ? 'Loading...' : subscription ? 'Current Subscription' : 'Choose Your Plan'}
          </DialogTitle>
          <DialogDescription>
            {subscription ? 'Manage your subscription' : 'Select a plan to unlock all features'}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {loading && (
            <div className="text-center py-8 text-muted-foreground">
              <div className="animate-pulse">Loading subscription...</div>
            </div>
          )}
          {!loading && subscription && (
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
          {showUpgrade && subscription && !plansLoading && (
            <div className="space-y-3">
              <h4 className="font-semibold">Upgrade Options</h4>
              {plans
                .filter(plan => {
                  const currentPlanIndex = plans.findIndex(p => 
                    p.name.toLowerCase() === subscription.plan_name.toLowerCase()
                  );
                  const planIndex = plans.findIndex(p => p.id === plan.id);
                  return planIndex > currentPlanIndex;
                })
                .map(plan => (
                  <div key={plan.id} className="p-3 border rounded-lg">
                    <div className="flex justify-between items-center">
                      <div>
                        <span className="font-medium">{plan.name} Plan</span>
                        <p className="text-sm text-muted-foreground">${plan.monthlyPrice}/month</p>
                      </div>
                      <CheckoutDialog 
                        planName={plan.name} 
                        monthlyPrice={plan.monthlyPrice} 
                        yearlyPrice={plan.yearlyPrice} 
                      />
                    </div>
                  </div>
                ))}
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
              {plansLoading ? (
                <div className="text-center py-8 text-muted-foreground">
                  <div className="animate-pulse">Loading plans...</div>
                </div>
              ) : plans.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-2">No plans available</p>
                  <p className="text-xs text-muted-foreground">Please contact support</p>
                </div>
              ) : (
                <>
                  <Alert className="bg-blue-50 border-blue-200">
                    <AlertDescription className="text-xs">
                      You don't have an active subscription yet. Choose a plan below to get started!
                    </AlertDescription>
                  </Alert>
                  <Alert className="bg-yellow-50 border-yellow-200">
                    <AlertDescription className="text-xs flex items-center justify-between">
                      <span>Have a subscription in Polar but not seeing it?</span>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={handleSyncPolar}
                        disabled={syncing}
                        className="ml-2"
                      >
                        {syncing ? 'Syncing...' : 'Sync Now'}
                      </Button>
                    </AlertDescription>
                  </Alert>
                  <div className="grid grid-cols-3 gap-2">
                    {plans.slice(0, 3).map((plan) => (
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
                        <span className="font-semibold text-sm">{plan.name}</span>
                        <span className="font-bold text-lg">${plan.monthlyPrice}</span>
                        <span className="text-center text-muted-foreground text-xs">
                          /month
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
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-xs text-muted-foreground mt-4">30-day money-back guarantee • No hidden fees</p>
                  </div>
                </>
              )}
            </>
          )}
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          {!subscription && !showUpgrade && !plansLoading && plans.length > 0 && (
            <CheckoutDialog 
              planName={plans.find((p) => p.id === selectedPlan)?.name || ""}
              monthlyPrice={plans.find((p) => p.id === selectedPlan)?.monthlyPrice || 0}
              yearlyPrice={plans.find((p) => p.id === selectedPlan)?.yearlyPrice || 0}
            />
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}