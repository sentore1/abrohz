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
import { forgotPassword } from "@/app/actions";

// Create a client-safe wrapper for the server action
const clientForgotPassword = (formData: FormData) => forgotPassword(formData);

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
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

    if (!email) {
      setMessage({ error: "Email is required" });
      setLoading(false);
      return;
    }

    // Create a FormData object to pass to the server action
    const formData = new FormData();
    formData.append("email", email);

    // Call the server action using a client-safe wrapper
    clientForgotPassword(formData)
      .then(() => {
        // If we get here, the request was successful
        setMessage({ success: "Check your email for a password reset link" });

        // Clear form
        setEmail("");
      })
      .catch((error) => {
        console.error("Password reset error:", error);
        setMessage({ error: error.message || "An unexpected error occurred" });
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
              <h1 className="text-3xl font-semibold tracking-tight">
                Reset Password
              </h1>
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
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Sending reset link..." : "Reset Password"}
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
