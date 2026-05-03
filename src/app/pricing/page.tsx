import { createClient } from "@/lib/supabase/server";
import { polarPricingService } from "@/lib/polar-pricing";
import PricingClient from "./pricing-client";

export const revalidate = 300; // Revalidate every 5 minutes

export default async function Pricing() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Fetch dynamic pricing from Polar with automatic fallback
  const plans = await polarPricingService.getPricingPlans();

  return <PricingClient plans={plans} user={user} />;
}
