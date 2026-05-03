"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function AnalyticsTracker({ userId }: { userId: string | null }) {
  const pathname = usePathname();

  useEffect(() => {
    // Get or create session ID
    let sessionId = localStorage.getItem("session_id");
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem("session_id", sessionId);
    }

    // Track page visit
    const trackVisit = async () => {
      try {
        await fetch("/api/analytics/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId,
            pagePath: pathname,
            sessionId,
            userAgent: navigator.userAgent,
            referrer: document.referrer,
          }),
        });
      } catch (error) {
        console.error("Error tracking page visit:", error);
      }
    };

    trackVisit();
  }, [pathname, userId]);

  return null;
}
