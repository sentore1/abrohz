import { createClient } from "@/lib/supabase/server";

/**
 * Analytics tracking service for page visits
 */

export class AnalyticsService {
  /**
   * Track page visit
   */
  static async trackPageVisit(params: {
    userId: string | null;
    pagePath: string;
    sessionId: string;
    userAgent?: string;
    referrer?: string;
  }): Promise<void> {
    try {
      const supabase = await createClient();

      await supabase.from("page_visits").insert({
        user_id: params.userId,
        page_path: params.pagePath,
        session_id: params.sessionId,
        user_agent: params.userAgent,
        referrer: params.referrer,
        visited_at: new Date().toISOString(),
      });
    } catch (error) {
      console.error("Error tracking page visit:", error);
    }
  }

  /**
   * Generate or retrieve session ID from cookie
   */
  static getSessionId(): string {
    if (typeof window === "undefined") return "";

    let sessionId = localStorage.getItem("session_id");
    
    if (!sessionId) {
      sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem("session_id", sessionId);
    }

    return sessionId;
  }
}
