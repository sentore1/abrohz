"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { hasFeatureAccess, type FeatureName } from "@/utils/feature-access";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Lock } from "lucide-react";

interface FeatureGateProps {
  feature: FeatureName;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function FeatureGate({ feature, children, fallback }: FeatureGateProps) {
  const [hasAccess, setHasAccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [planName, setPlanName] = useState<string>("");
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const checkAccess = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        
        if (!user) {
          setHasAccess(false);
          setLoading(false);
          return;
        }

        // Superadmin always has full access
        if (user.email?.toLowerCase() === "abdousentore@gmail.com") {
          setHasAccess(true);
          setPlanName("Enterprise");
          setLoading(false);
          return;
        }

        const { data: subscription } = await supabase
          .from("subscriptions")
          .select("plan_name")
          .eq("user_id", user.id)
          .eq("status", "active")
          .single();

        const plan = subscription?.plan_name || "";
        setPlanName(plan);
        setHasAccess(hasFeatureAccess(plan, feature, user.email ?? undefined));
      } catch (error) {
        console.error("Error checking feature access:", error);
        setHasAccess(false);
      } finally {
        setLoading(false);
      }
    };

    checkAccess();
  }, [feature, supabase]);

  if (loading) {
    return <div className="animate-pulse h-20 bg-gray-100 rounded" />;
  }

  if (!hasAccess) {
    const enterpriseFeatures = ['drug_response', 'reproductive_health', 'exercise_genomics', 'environmental_sensitivity', 'longevity_aging', 'food_sensitivities', 'experiments', 'comparison', 'templates', 'community_access'];
    const requiredPlan = enterpriseFeatures.includes(feature) ? 'Enterprise' : 'Premium';
    
    return fallback || (
      <Alert className="border-amber-200 bg-amber-50">
        <Lock className="h-4 w-4" />
        <AlertDescription className="flex items-center justify-between">
          <span>This feature requires {requiredPlan} plan. Current plan: {planName || 'Basic'}</span>
          <Button size="sm" onClick={() => router.push("/pricing")}>
            Upgrade to {requiredPlan}
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  return <>{children}</>;
}
