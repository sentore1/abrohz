"use client";

import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import UserProfile from "./user-profile";
import { SubscriptionNotification } from "./subscription-notification";
import { useEffect, useState } from "react";
import { User } from "@supabase/supabase-js";

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
      setLoading(false);
    };

    getUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [supabase.auth]);

  return (
    <nav className="w-full border-b">
      <div className="container mx-auto px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-8">
          <Link href="/" className="text-sm font-medium hover:opacity-70">
            Features
          </Link>
          <Link href="/howitworks" className="text-sm font-medium hover:opacity-70">
            How It Works
          </Link>
          <Link href="/insights" className="text-sm font-medium hover:opacity-70">
            Insights
          </Link>
          <Link href="/#pricing" className="text-sm font-medium hover:opacity-70">
            Pricing
          </Link>
        </div>

        <div className="flex gap-6 items-center">
          {loading ? null : user ? (
            <>
              <Link href="/dashboard" className="text-sm font-medium hover:opacity-70">
                Dashboard
              </Link>
              <SubscriptionNotification />
              <UserProfile />
            </>
          ) : (
            <Link href="/sign-in" className="text-sm font-medium hover:opacity-70">
              Sign In
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
