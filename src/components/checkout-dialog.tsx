"use client";

import { useState } from "react";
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

export function CheckoutDialog({ planName, monthlyPrice, yearlyPrice }: {
  planName: string;
  monthlyPrice: number;
  yearlyPrice: number;
}) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");
  const [customerName, setCustomerName] = useState("");
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const supabase = createClient();

  const handleCheckout = async () => {
    if (!customerName || !email) return;
    
    setIsLoading(true);
    try {
      const response = await fetch('/api/kpay-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          customerName,
          planName,
          billingCycle,
          monthlyPrice,
          yearlyPrice,
        }),
      });
      
      const data = await response.json();
      
      if (data.success && data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        alert('Checkout failed: ' + (data.error || data.message || 'Unknown error'));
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
        <Button className="w-full py-6 text-lg font-medium">Select Plan</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Complete your {planName} purchase</DialogTitle>
          <DialogDescription>
            Choose your billing cycle and enter payment details.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Billing cycle</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                className={cn(
                  "flex flex-col items-center justify-center rounded-lg border-2 p-4 transition-colors",
                  billingCycle === "monthly"
                    ? "border-primary bg-primary/5"
                    : "border-input hover:border-primary/50"
                )}
                onClick={() => setBillingCycle("monthly")}
                type="button"
              >
                <span className="font-semibold">Monthly</span>
                <span className="text-muted-foreground text-sm">${monthlyPrice}/mo</span>
              </button>
              <button
                className={cn(
                  "flex flex-col items-center justify-center rounded-lg border-2 p-4 transition-colors",
                  billingCycle === "yearly"
                    ? "border-primary bg-primary/5"
                    : "border-input hover:border-primary/50"
                )}
                onClick={() => setBillingCycle("yearly")}
                type="button"
              >
                <span className="font-semibold">Yearly</span>
                <span className="text-muted-foreground text-sm">${yearlyPrice}/yr</span>
                <span className="text-green-600 text-xs">Save 17%</span>
              </button>
            </div>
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
          <div className="text-sm text-muted-foreground">
            Amount: ${billingCycle === "monthly" ? monthlyPrice : yearlyPrice} USD ≈ {Math.round((billingCycle === "monthly" ? monthlyPrice : yearlyPrice) * 1300)} RWF
          </div>
          <div className="text-xs text-muted-foreground">
            Payment will be processed securely via KPay. Cards only (Visa/Mastercard).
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
            {isLoading ? "Processing..." : `Pay ${Math.round((billingCycle === "monthly" ? monthlyPrice : yearlyPrice) * 1300)} RWF`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}