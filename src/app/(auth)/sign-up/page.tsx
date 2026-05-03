"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { FormMessage } from "@/components/form-message";
import { signUp } from "@/app/actions";
import Script from "next/script";

// Create a client-safe wrapper for the server action
const clientSignUp = (formData: FormData) => signUp(formData);

// Google Client ID
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

export default function SignUpPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    error?: string;
    success?: string;
    message?: string;
  }>({});

  // Initialize Google One Tap
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;

    const initializeGoogleOneTap = () => {
      if (typeof window !== "undefined" && (window as any).google) {
        // Generate a random nonce for security
        const nonce = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
        
        // Store nonce in sessionStorage to use in callback
        sessionStorage.setItem('google_nonce', nonce);
        
        (window as any).google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleCallback,
          auto_select: false,
          cancel_on_tap_outside: true,
          nonce: nonce, // Pass nonce to Google
        });

        // Display the One Tap prompt
        (window as any).google.accounts.id.prompt((notification: any) => {
          if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
            console.log("One Tap not displayed:", notification.getNotDisplayedReason());
          }
        });
      }
    };

    // Wait for Google script to load
    const checkGoogleLoaded = setInterval(() => {
      if ((window as any).google) {
        clearInterval(checkGoogleLoaded);
        initializeGoogleOneTap();
      }
    }, 100);

    return () => clearInterval(checkGoogleLoaded);
  }, []);

  // Handle Google One Tap callback
  const handleGoogleCallback = async (response: any) => {
    try {
      setLoading(true);
      setMessage({});

      const supabase = createClient();
      
      console.log("Google One Tap: Starting sign up...");
      
      // Retrieve the nonce we stored earlier
      const nonce = sessionStorage.getItem('google_nonce');
      
      // Sign up with Google ID token and nonce
      const { data, error } = await supabase.auth.signInWithIdToken({
        provider: 'google',
        token: response.credential,
        nonce: nonce || undefined, // Pass the same nonce to Supabase
      });

      console.log("Google One Tap: Sign up response:", { data, error });

      if (error) {
        console.error("Google One Tap: Error:", error);
        setMessage({ error: error.message });
        setLoading(false);
        return;
      }

      if (data?.user) {
        console.log("Google One Tap: Success! User:", data.user.email);
        setMessage({ success: "Account created successfully with Google!" });
        
        // Redirect to dashboard immediately
        console.log("Google One Tap: Redirecting to dashboard...");
        window.location.href = "/dashboard";
      } else {
        console.error("Google One Tap: No user data returned");
        setMessage({ error: "Sign up failed - no user data" });
        setLoading(false);
      }
    } catch (error: any) {
      console.error("Google One Tap: Exception:", error);
      setMessage({ error: error.message || "Failed to sign up with Google" });
      setLoading(false);
    }
  };

  // Handle Google Sign-Up Button Click
  const handleGoogleSignUp = async () => {
    try {
      setLoading(true);
      setMessage({});

      const supabase = createClient();
      
      // Sign up with Google OAuth
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
          queryParams: {
            access_type: 'offline',
            prompt: 'select_account',
          },
        },
      });

      if (error) {
        setMessage({ error: error.message });
        setLoading(false);
      }
      // If successful, user will be redirected to Google
    } catch (error: any) {
      console.error("Google sign-up error:", error);
      setMessage({ error: error.message || "Failed to sign up with Google" });
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage({});

    if (!email || !password || !confirmPassword) {
      setMessage({ error: "All fields are required" });
      setLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setMessage({ error: "Passwords do not match" });
      setLoading(false);
      return;
    }

    // Create a FormData object to pass to the server action
    const formData = new FormData();
    formData.append("email", email);
    formData.append("password", password);
    formData.append("full_name", fullName);

    // Call the server action using a client-safe wrapper
    clientSignUp(formData)
      .then(() => {
        // If we get here, the signup was successful
        setMessage({ success: "Check your email to confirm your account" });

        // Clear form
        setEmail("");
        setPassword("");
        setConfirmPassword("");
        setFullName("");
      })
      .catch((error) => {
        console.error("Signup error:", error);
        setMessage({ error: error.message || "An unexpected error occurred" });
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <>
      {/* Load Google Sign-In script */}
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
      />
      
      <Navbar />
      <div className="flex min-h-screen flex-col items-center justify-center bg-white px-4 py-8">
        <div className="w-full max-w-sm rounded-3xl border border-border bg-card p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="flex flex-col space-y-6">
            <div className="space-y-2 text-center">
              <h1 className="text-3xl font-semibold tracking-tight">Sign up</h1>
              <p className="text-sm text-muted-foreground">
                Already have an account?{" "}
                <Link
                  className="text-primary font-medium hover:underline transition-all"
                  href="/sign-in"
                >
                  Sign in
                </Link>
              </p>
            </div>

            {/* Google Sign-In Button */}
            {GOOGLE_CLIENT_ID && (
              <Button
                type="button"
                variant="outline"
                className="w-full rounded-2xl"
                onClick={handleGoogleSignUp}
                disabled={loading}
              >
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Continue with Google
              </Button>
            )}

            {/* Divider */}
            {GOOGLE_CLIENT_ID && (
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-card px-2 text-muted-foreground">
                    Or continue with email
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="full_name" className="text-sm font-medium">
                  Full Name
                </Label>
                <Input
                  id="full_name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="John Doe"
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">
                  Password
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  minLength={6}
                  required
                  className="w-full"
                />
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="confirmPassword"
                  className="text-sm font-medium"
                >
                  Confirm Password
                </Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm your password"
                  minLength={6}
                  required
                  className="w-full"
                />
              </div>
            </div>

            <Button type="submit" className="w-full rounded-2xl" disabled={loading}>
              {loading ? "Signing up..." : "Sign up"}
            </Button>

            {Object.keys(message).length > 0 && (
              <FormMessage message={message} />
            )}
          </form>
        </div>
      </div>
    </>
  );
}
