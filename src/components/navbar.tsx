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
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setUser(user);
      
      // Check if user is superadmin
      if (user) {
        const { data: userData } = await supabase
          .from("users")
          .select("is_superadmin")
          .eq("id", user.id)
          .single();
        
        setIsSuperAdmin(userData?.is_superadmin || false);
      }
      
      setLoading(false);
    };

    getUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (!session?.user) {
        setIsSuperAdmin(false);
      }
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
            <Link href="/features" className="text-xs font-medium hover:opacity-70">
              Features
            </Link>
            <Link href="/howitworks" className="text-xs font-medium hover:opacity-70">
              How It Works
            </Link>
            <Link href="/insights" className="text-xs font-medium hover:opacity-70">
              Insights
            </Link>
            <Link href="/pricing" className="text-xs font-medium hover:opacity-70">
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
                <Link href="/dashboard" className="text-xs font-medium hover:opacity-70">
                  Dashboard
                </Link>
                {isSuperAdmin && (
                  <Link href="/admin" className="text-xs font-medium text-blue-600 hover:opacity-70">
                    Admin
                  </Link>
                )}
                <SubscriptionNotification />
                <UserProfile />
              </>
            ) : (
              <Link 
                href="/sign-in" 
                className="px-6 py-2 text-xs font-medium bg-gray-100 hover:bg-gray-200 rounded-full transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden mt-4 pb-4 space-y-3 border-t pt-4">
            <Link href="/features" className="block text-xs font-medium hover:opacity-70" onClick={() => setMobileMenuOpen(false)}>
              Features
            </Link>
            <Link href="/howitworks" className="block text-xs font-medium hover:opacity-70" onClick={() => setMobileMenuOpen(false)}>
              How It Works
            </Link>
            <Link href="/insights" className="block text-xs font-medium hover:opacity-70" onClick={() => setMobileMenuOpen(false)}>
              Insights
            </Link>
            <Link href="/pricing" className="block text-xs font-medium hover:opacity-70" onClick={() => setMobileMenuOpen(false)}>
              Pricing
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}
