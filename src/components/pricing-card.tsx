"use client";

import { User } from "@supabase/supabase-js";
import { Button } from "./ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { CheckoutDialog } from "./checkout-dialog";

export default function PricingCard({
  item,
  user,
  billingCycle = "monthly",
}: {
  item: any;
  user: User | null;
  billingCycle?: "monthly" | "yearly";
}) {
  const router = useRouter();

  // Polar product link
  const polarProductLink =
    "https://buy.polar.sh/polar_cl_wGk4n6VifX7Rl7uD8nxsxythDrxgxfCxl3goa0Oj3Li";

  // Handle checkout process
  const handleCheckout = () => {
    if (!user) {
      // Redirect to login if user is not authenticated
      window.location.href = "/sign-in?redirect=pricing";
      return;
    }
  };

  // Use features from item or fallback to default
  const features: string[] = item.features && item.features.length > 0 
    ? item.features 
    : ["Dashboard", "DNA Results", "Genetic Map", "Settings"];

  // Get price based on billing cycle
  const displayPrice = billingCycle === "yearly" 
    ? (item.yearlyPrice || (item.monthlyPrice || item.price || 40) * 10)
    : (item.monthlyPrice || item.price || 40);

  // Calculate monthly equivalent for yearly pricing
  const monthlyEquivalent = billingCycle === "yearly"
    ? Math.round(displayPrice / 12)
    : displayPrice;

  return (
    <Card
      className={`relative overflow-hidden transition-all hover:shadow-2xl hover:scale-105 rounded-3xl ${item.popular ? "shadow-xl scale-105 bg-white" : "border border-gray-200"}`}
    >
      {item.popular && (
        <div className="absolute top-0 right-0 bg-blue-600 text-white px-4 py-1.5 text-xs font-semibold rounded-bl-2xl">
          POPULAR
        </div>
      )}
      <CardHeader className="relative pt-6 pb-4">
        <CardTitle className="text-xl font-bold text-gray-900 mb-1.5">
          {item.name || "Premium Plan"}
        </CardTitle>
        <div className="flex items-baseline gap-1 mb-1.5">
          <span className="text-3xl text-gray-900">
            ${billingCycle === "yearly" ? monthlyEquivalent : displayPrice}
          </span>
          <span className="text-gray-500 text-xs">/month</span>
        </div>
        {billingCycle === "yearly" && (
          <p className="text-xs text-gray-600 mb-1.5">
            ${displayPrice} billed annually
          </p>
        )}
        <CardDescription className="text-gray-600 text-xs">
          {item.description || "Perfect plan for your DNA analysis needs"}
        </CardDescription>
      </CardHeader>
      <CardContent className="relative pb-4">
        <ul className="space-y-2">
          {features.map((feature: string, index: number) => (
            <li key={index} className="flex items-start gap-2">
              <div className="w-3.5 h-3.5 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <Check className="w-2 h-2 text-white" />
              </div>
              <span className="text-gray-700 text-[11px]">{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter className="relative pt-4 flex justify-center">
        {user ? (
          <CheckoutDialog 
            planName={item.name || "Premium"}
            monthlyPrice={item.monthlyPrice || item.price || 40}
            yearlyPrice={item.yearlyPrice || (item.monthlyPrice || item.price || 40) * 10}
            defaultCycle={billingCycle === "yearly" ? "year" : "month"}
          />
        ) : (
          <Button
            onClick={handleCheckout}
            className={`px-6 py-2 text-xs font-semibold rounded-2xl relative overflow-hidden group text-white ${item.popular ? "bg-blue-600 hover:bg-blue-700" : "bg-blue-600 hover:bg-blue-700"}`}
          >
            <span className="relative z-10">Get Started</span>
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/30 to-transparent group-hover:translate-x-full transition-transform duration-700 ease-in-out"></span>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
