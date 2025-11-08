"use client";

import { CheckIcon, CreditCard } from "lucide-react";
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
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { CheckoutDialog } from "@/components/checkout-dialog";

export function BillingDialog() {
  const [selectedPlan, setSelectedPlan] = useState<"basic" | "premium" | "pro">("premium");

  const plans = [
    { id: "basic" as const, name: "Basic", price: "$9", description: "Essential DNA insights" },
    { id: "premium" as const, name: "Premium", price: "$29", description: "Complete analysis" },
    { id: "pro" as const, name: "Pro", price: "$99", description: "Advanced genomics" },
  ];

  const features = [
    "Health insights",
    "Fitness recommendations", 
    "Nutrition advice",
    "Ancestry analysis",
    "Drug response",
    "Priority support"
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
          <DialogTitle>Choose your DNA plan</DialogTitle>
          <DialogDescription>
            Select the plan that best fits your genetic analysis needs.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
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
              {features.map((feature, index) => (
                <li className="flex items-center gap-2 text-sm" key={index}>
                  <CheckIcon className="h-4 w-4 text-primary" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline">
            Cancel
          </Button>
          <CheckoutDialog 
            planName={plans.find((p) => p.id === selectedPlan)?.name || ""}
            monthlyPrice={selectedPlan === "basic" ? 9 : selectedPlan === "premium" ? 29 : 99}
            yearlyPrice={selectedPlan === "basic" ? 90 : selectedPlan === "premium" ? 290 : 990}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}