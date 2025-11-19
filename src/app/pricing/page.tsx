import Navbar from "@/components/navbar";
import Footer from "@/components/footer";
import PricingCard from "@/components/pricing-card";
import { createClient } from "@/lib/supabase/server";

export default async function Pricing() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const plans = [
    { id: 1, name: "Basic", price: 40, popular: false },
    { id: 2, name: "Premium", price: 99, popular: true },
    { id: 3, name: "Enterprise", price: 6000, popular: false },
  ];

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-white">
        <div className="container mx-auto px-4 py-20">
          <div className="text-center mb-16">
            <div className="inline-block px-4 py-2 bg-blue-600 text-white rounded-full text-sm font-medium mb-4">
              Pricing Plans
            </div>
            <h1 className="text-5xl font-light mb-6 text-black">
              Simple, Transparent Pricing
            </h1>
            <p className="text-sm text-gray-600 max-w-2xl mx-auto">
              Choose the perfect plan for your DNA analysis journey. No hidden fees.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {plans.map((item) => (
              <PricingCard key={item.id} item={item} user={user} />
            ))}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}
