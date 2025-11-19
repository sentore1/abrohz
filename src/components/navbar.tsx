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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
    <nav className="w-full bg-white">
      <div className="container mx-auto px-4 sm:px-6 py-3 sm:py-4">
        <div className="flex justify-between items-center">
          <Link href="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="4-DNA" className="h-8 w-auto" />
          </Link>
          <div className="hidden md:flex items-center gap-4 lg:gap-8">
            <Link href="/featureson" className="text-xs sm:text-sm font-medium hover:opacity-70">
              Features
            </Link>
            <Link href="/howitworks" className="text-xs sm:text-sm font-medium hover:opacity-70">
              How It Works
            </Link>
            <Link href="/insights" className="text-xs sm:text-sm font-medium hover:opacity-70">
              Insights
            </Link>
            <Link href="/pricing" className="text-xs sm:text-sm font-medium hover:opacity-70">
              Pricing
            </Link>
          </div>

          <button 
            className="md:hidden text-gray-700"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="hidden md:flex gap-3 sm:gap-6 items-center">
            {loading ? null : user ? (
              <>
                <Link href="/dashboard" className="text-xs sm:text-sm font-medium hover:opacity-70">
                  Dashboard
                </Link>
                <SubscriptionNotification />
                <UserProfile />
              </>
            ) : (
              <Link href="/sign-in" className="text-xs sm:text-sm font-medium hover:opacity-70">
                Sign In
              </Link>
            )}
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden mt-4 pb-4 space-y-3 border-t pt-4">
            <Link href="/features" className="block text-sm font-medium hover:opacity-70" onClick={() => setMobileMenuOpen(false)}>
              Features
            </Link>
            <Link href="/howitworks" className="block text-sm font-medium hover:opacity-70" onClick={() => setMobileMenuOpen(false)}>
              How It Works
            </Link>
            <Link href="/insights" className="block text-sm font-medium hover:opacity-70" onClick={() => setMobileMenuOpen(false)}>
              Insights
            </Link>
            <Link href="/pricing" className="block text-sm font-medium hover:opacity-70" onClick={() => setMobileMenuOpen(false)}>
              Pricing
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}
