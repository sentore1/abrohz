"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Link from "next/link";
import { FormMessage } from "@/components/form-message";
import { signIn } from "@/app/actions";

// Create a client-safe wrapper for the server action
const clientSignIn = (formData: FormData) => signIn(formData);

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{
    error?: string;
    success?: string;
    message?: string;
  }>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage({});

    if (!email || !password) {
      setMessage({ error: "Email and password are required" });
      setLoading(false);
      return;
    }

    // Create a FormData object to pass to the server action
    const formData = new FormData();
    formData.append("email", email);
    formData.append("password", password);

    // Call the server action using a promise chain
    clientSignIn(formData)
      .then((result) => {
        console.log("Sign in result:", result);
        if (result && "error" in result) {
          setMessage({ error: result.error });
        } else if (result && "success" in result) {
          setMessage({ success: result.message || "Login successful" });

          // Small delay before redirect to ensure the user sees the success message
          setTimeout(() => {
            window.location.href = result.redirectUrl || "/dashboard";
          }, 500);
        } else {
          setMessage({ error: "Unexpected response from server" });
        }
      })
      .catch((error) => {
        console.error("Login error:", error);
        setMessage({
          error:
            error.message || "An unexpected error occurred. Please try again.",
        });
      })
      .finally(() => {
        setLoading(false);
      });
  };

  return (
    <>
      <Navbar />
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-8">
        <div className="w-full max-w-md rounded-lg border border-border bg-card p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="flex flex-col space-y-6">
            <div className="space-y-2 text-center">
              <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
              <p className="text-sm text-muted-foreground">
                Don't have an account?{" "}
                <Link
                  className="text-primary font-medium hover:underline transition-all"
                  href="/sign-up"
                >
                  Sign up
                </Link>
              </p>
            </div>

            <div className="space-y-4">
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
                <div className="flex justify-between items-center">
                  <Label htmlFor="password" className="text-sm font-medium">
                    Password
                  </Label>
                  <Link
                    className="text-xs text-muted-foreground hover:text-foreground hover:underline transition-all"
                    href="/forgot-password"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Your password"
                  required
                  className="w-full"
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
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
