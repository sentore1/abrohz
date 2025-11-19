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
    if (!planName) return ["Dashboard", "DNA Results", "Genetic Map", "Settings"];

    const planNameLower = planName.toLowerCase();

    if (planNameLower.includes("basic")) {
      return [
        "Dashboard",
        "DNA Results (all tabs)",
        "Genetic Map",
        "Settings"
      ];
    } else if (planNameLower.includes("premium")) {
      return [
        "All Basic Features",
        "Playground",
        "Analytics",
        "Fitness",
        "Nutrition",
        "PDF Download"
      ];
    } else if (planNameLower.includes("enterprise")) {
      return [
        "All Premium Features",
        "Experiments",
        "Comparison",
        "Templates",
        "Community"
      ];
    }

    return ["Dashboard", "DNA Results", "Genetic Map", "Settings"];
  };

  const features = getFeatures(item.name);

  return (
    <Card
      className={`relative overflow-hidden transition-all hover:shadow-2xl rounded-3xl ${item.popular ? "border-2 border-blue-500 shadow-xl scale-105 bg-white" : "border border-gray-200 hover:border-blue-300"}`}
    >
      {item.popular && (
        <div className="absolute top-0 right-0 bg-blue-600 text-white px-6 py-2 text-sm font-semibold rounded-bl-2xl">
          POPULAR
        </div>
      )}
      <CardHeader className="relative pt-8 pb-6">
        <CardTitle className="text-3xl font-bold text-gray-900 mb-2">
          {item.name || "Premium Plan"}
        </CardTitle>
        <div className="flex items-baseline gap-1 mb-4">
          <span className="text-5xl font-extrabold text-blue-600">
            ${item.price || 40}
          </span>
          <span className="text-gray-500 text-lg">/month</span>
        </div>
        <CardDescription className="text-gray-600 text-base">
          {item.name === "Basic" && "Perfect for getting started with DNA analysis"}
          {item.name === "Premium" && "Most comprehensive analysis for serious users"}
          {item.name === "Enterprise" && "Complete solution for organizations and teams"}
        </CardDescription>
      </CardHeader>
      <CardContent className="relative pb-6">
        <ul className="space-y-4">
          {features.map((feature, index) => (
            <li key={index} className="flex items-start gap-3">
              <div className="w-5 h-5 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <Check className="w-3 h-3 text-blue-600" />
              </div>
              <span className="text-gray-700 text-sm">{feature}</span>
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter className="relative pt-6">
        {user ? (
          <CheckoutDialog 
            planName={item.name || "Premium"}
            monthlyPrice={item.price || 40}
            yearlyPrice={(item.price || 40) * 10}
          />
        ) : (
          <Button
            onClick={handleCheckout}
            className={`w-full py-6 text-base font-semibold rounded-xl ${item.popular ? "bg-blue-600 hover:bg-blue-700" : ""}`}
          >
            Get Started
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
