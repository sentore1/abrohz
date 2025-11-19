"use client";

import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "./ui/button";
import { useRouter } from "next/navigation";

export function SubscriptionNotification() {
  const [daysLeft, setDaysLeft] = useState<number | null>(null);
  const [showNotification, setShowNotification] = useState(false);
  const router = useRouter();

  useEffect(() => {
    async function checkSubscription() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      const { data: sub } = await supabase
        .from('subscriptions')
        .select('current_period_end')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .single();

      if (sub?.current_period_end) {
        const endDate = new Date(sub.current_period_end);
        const today = new Date();
        const diffTime = endDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays <= 7 && diffDays > 0) {
          setDaysLeft(diffDays);
        }
      }
    }

    checkSubscription();
  }, []);

  if (daysLeft === null) return null;

  return (
    <div className="relative">
      <button
        onClick={() => setShowNotification(!showNotification)}
        className="relative p-2 hover:bg-gray-100 rounded-full"
      >
        <Bell className="w-5 h-5" />
        <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full"></span>
      </button>
      
      {showNotification && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border p-4 z-50">
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-orange-500 mt-1" />
            <div className="flex-1">
              <h3 className="font-semibold text-sm">Subscription Expiring Soon</h3>
              <p className="text-sm text-gray-600 mt-1">
                Your subscription expires in {daysLeft} {daysLeft === 1 ? 'day' : 'days'}. Renew now to continue accessing premium features.
              </p>
              <Button 
                onClick={() => router.push('/pricing')}
                className="w-full mt-3"
                size="sm"
              >
                Renew Subscription
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
