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
}: {
  item: any;
  user: User | null;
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

  // Define features based on plan type
  const getFeatures = (planName: string | undefined) => {
    const baseFeatures = [
      "DNA data upload & storage",
      "Basic health insights",
      "Ancestry analysis",
    ];

    // If planName is undefined or empty, return default features
    if (!planName) {
      return [
        "DNA data upload & storage",
        "Health insights",
        "Personalized recommendations",
      ];
    }

    const planNameLower = planName.toLowerCase();

    if (planNameLower.includes("basic") || planNameLower.includes("starter")) {
      return baseFeatures;
    } else if (
      planNameLower.includes("pro") ||
      planNameLower.includes("premium")
    ) {
      return [
        ...baseFeatures,
        "Detailed health reports",
        "Fitness & nutrition recommendations",
        "Quarterly updated insights",
      ];
    } else if (
      planNameLower.includes("ultimate") ||
      planNameLower.includes("enterprise")
    ) {
      return [
        ...baseFeatures,
        "Comprehensive health analysis",
        "Personalized fitness & nutrition plan",
        "Monthly updated insights",
        "1-on-1 genetic counseling session",
        "Family health risk assessment",
      ];
    }

    // Default features if plan name doesn't match expected patterns
    return [
      "DNA data upload & storage",
      "Health insights",
      "Personalized recommendations",
    ];
  };

  const features = getFeatures(item.name);

  return (
    <Card
      className={`w-[350px] relative overflow-hidden ${item.popular ? "border-2 border-blue-500 shadow-xl scale-105" : "border border-gray-200"}`}
    >
      {item.popular && (
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-white to-purple-50 opacity-30" />
      )}
      <CardHeader className="relative">
        {item.popular && (
          <div className="px-4 py-1.5 text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-purple-600 rounded-full w-fit mb-4">
            Most Popular
          </div>
        )}
        <CardTitle className="text-2xl font-bold tracking-tight text-gray-900">
          {item.name || "Premium Plan"}
        </CardTitle>
        <CardDescription className="flex items-baseline gap-2 mt-2">
          <span className="text-4xl font-bold text-gray-900">${item.price || 40}</span>
          <span className="text-gray-600">/month</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="relative">
        <ul className="space-y-3">
          {features.map((feature, index) => (
            <li key={index} className="flex items-start">
              <Check className="w-5 h-5 text-green-500 mr-2 flex-shrink-0 mt-0.5" />
              <span className="text-gray-700">{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter className="relative">
        {user ? (
          <CheckoutDialog 
            planName={item.name || "Premium"}
            monthlyPrice={item.price || 40}
            yearlyPrice={(item.price || 40) * 10}
          />
        ) : (
          <Button
            onClick={handleCheckout}
            className={`w-full py-6 text-lg font-medium`}
          >
            Sign Up & Select
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
