"use client";

import { useState } from "react";
import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import PricingCard from "@/components/pricing-card";
import { User } from "@supabase/supabase-js";

interface PricingClientProps {
  plans: any[];
  user: User | null;
}

export default function PricingClient({ plans, user }: PricingClientProps) {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "yearly">("monthly");

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-white">
        <div className="container mx-auto px-4 py-16">
          <div className="text-center mb-12">
            <div className="inline-block px-3 py-1.5 bg-blue-600 text-white rounded-full text-xs font-medium mb-3">
              Pricing Plans
            </div>
            <h1 className="text-2xl font-light mb-4 text-black">
              Simple, Transparent Pricing
            </h1>
            <p className="text-xs text-gray-600 max-w-2xl mx-auto mb-6">
              Choose the perfect plan for your DNA analysis journey. No hidden fees.
            </p>

            {/* Billing Cycle Toggle */}
            <div className="flex items-center justify-center gap-3 mb-6">
              <span
                className={`text-xs font-medium transition-colors ${
                  billingCycle === "monthly" ? "text-blue-600" : "text-gray-500"
                }`}
              >
                Monthly
              </span>
              <button
                onClick={() =>
                  setBillingCycle(billingCycle === "monthly" ? "yearly" : "monthly")
                }
                className="relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                style={{
                  backgroundColor: billingCycle === "yearly" ? "#2563eb" : "#e5e7eb",
                }}
                aria-label="Toggle billing cycle"
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                    billingCycle === "yearly" ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
              <span
                className={`text-xs font-medium transition-colors ${
                  billingCycle === "yearly" ? "text-blue-600" : "text-gray-500"
                }`}
              >
                Yearly
                <span className="ml-1.5 inline-block px-1.5 py-0.5 bg-green-100 text-green-700 text-[10px] rounded-full font-semibold">
                  Save 17%
                </span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {plans.map((item) => (
              <PricingCard
                key={item.id}
                item={item}
                user={user}
                billingCycle={billingCycle}
              />
            ))}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
