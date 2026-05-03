"use client";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

export function CheckoutDialog({ planName, monthlyPrice, yearlyPrice, defaultCycle = 'month' }: {
  planName: string;
  monthlyPrice: number;
  yearlyPrice: number;
  defaultCycle?: 'month' | 'year';
}) {
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [billingCycle, setBillingCycle] = useState<'month' | 'year'>(defaultCycle);
  const [isLoading, setIsLoading] = useState(false);
  const supabase = createClient();

  // Auto-fill user email if logged in
  useEffect(() => {
    const fetchUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.email) {
        setEmail(user.email);
        setCustomerName(user.user_metadata?.full_name || user.user_metadata?.name || '');
      }
    };
    fetchUser();
  }, [supabase]);

  const handleCheckout = async () => {
    if (!customerName || !email) return;
    
    setIsLoading(true);
    try {
      const response = await fetch('/api/polar-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          customerName,
          planName,
          billingCycle,
        }),
      });
      
      const data = await response.json();
      
      if (data.success && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        alert('Checkout failed: ' + (data.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Checkout error:', error);
      alert('Network error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button className="w-full py-3 text-sm font-medium rounded-2xl relative overflow-hidden group bg-black hover:bg-gray-900 text-white">
          <span className="relative z-10">Select Plan</span>
          <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover:translate-x-full transition-transform duration-700 ease-in-out"></span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Complete your {planName} purchase</DialogTitle>
          <DialogDescription>
            Enter your details to proceed with secure checkout via Polar.sh
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {/* Billing Cycle Toggle */}
          <div className="flex items-center justify-center gap-3 p-3 bg-gray-50 rounded-lg">
            <button
              type="button"
              onClick={() => setBillingCycle('month')}
              className={cn(
                "px-4 py-2 rounded-md text-sm font-medium transition-all",
                billingCycle === 'month'
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('year')}
              className={cn(
                "px-4 py-2 rounded-md text-sm font-medium transition-all",
                billingCycle === 'year'
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              Yearly
              <span className="ml-1.5 text-xs text-green-600 font-semibold">Save 17%</span>
            </button>
          </div>

          <div className="space-y-2">
            <Label htmlFor="customerName">Full Name</Label>
            <Input 
              id="customerName" 
              placeholder="John Doe" 
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input 
              id="email" 
              type="email"
              placeholder="john@example.com" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="text-sm font-medium text-blue-900 mb-1">
              {planName} Plan
            </div>
            {billingCycle === 'month' ? (
              <>
                <div className="text-2xl font-bold text-blue-600">
                  ${monthlyPrice}/month
                </div>
                <div className="text-xs text-blue-700 mt-1">
                  Billed monthly • Cancel anytime
                </div>
              </>
            ) : (
              <>
                <div className="text-2xl font-bold text-blue-600">
                  ${(monthlyPrice * 10).toFixed(0)}/year
                </div>
                <div className="text-xs text-blue-700 mt-1">
                  ${(monthlyPrice * 10 / 12).toFixed(0)}/month • Billed annually • Cancel anytime
                </div>
              </>
            )}
          </div>
          <div className="text-xs text-muted-foreground">
            Secure payment processing powered by Polar.sh. All major payment methods accepted.
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button type="button" variant="outline">
              Cancel
            </Button>
          </DialogClose>
          <Button 
            type="button" 
            onClick={handleCheckout}
            disabled={!customerName || !email || isLoading}
          >
            {isLoading ? "Processing..." : "Continue to Checkout"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}