import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { ErrorBoundary } from "@/components/error-boundary";
import { ErrorLogger } from "@/components/error-logger";
import { TempoInit } from "@/components/tempo-init";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { createClient } from "@/lib/supabase/server";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "GenomeInsights - Unlock Your Genetic Potential",
  description:
    "Discover personalized health insights from your DNA with our secure and scientifically backed analysis.",
  verification: {
    google: "SvriGw4_AQA9DCmweSpSazgNpREU-xMEN9rDhnwHPoI",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <html lang="en" suppressHydrationWarning className={inter.variable}>
      <Script src="https://api.tempo.new/proxy-asset?url=https://storage.googleapis.com/tempo-public-assets/error-handling.js" />
      <body className={inter.className}>
        <ErrorLogger />
        <AnalyticsTracker userId={user?.id || null} />
        <ErrorBoundary>{children}</ErrorBoundary>
        <TempoInit />
      </body>
    </html>
  );
}
