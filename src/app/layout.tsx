import type { Metadata } from "next";
import { Inter, Instrument_Sans, Instrument_Serif, JetBrains_Mono, Comfortaa, Poppins } from "next/font/google";
import localFont from "next/font/local";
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

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-instrument-serif",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
});

const comfortaa = Comfortaa({
  subsets: ["latin"],
  variable: "--font-comfortaa",
});

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-poppins",
});

const intoreFonta = localFont({
  src: [{ path: "../../public/IntoreFonta-Regular.otf", weight: "400", style: "normal" }],
  variable: "--font-intore",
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
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${instrumentSans.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} ${comfortaa.variable} ${poppins.variable} ${intoreFonta.variable}`}>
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
