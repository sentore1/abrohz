import { createClient } from "@/lib/supabase/server";

/**
 * Admin Service for superadmin operations
 */

export const SUPERADMIN_EMAIL = "abdousentore@gmail.com";

export interface UserAnalytics {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  subscription_status: string | null;
  plan_name: string | null;
  total_logins: number;
  is_blocked: boolean;
}

export interface PageVisit {
  id: string;
  user_id: string | null;
  page_path: string;
  visited_at: string;
  user_email?: string;
  session_id: string;
}

export interface TrafficStats {
  totalVisits: number;
  uniqueVisitors: number;
  topPages: Array<{ page: string; visits: number }>;
  recentVisits: PageVisit[];
}

export interface RnaStats {
  totalAnalyses:      number;
  completed:          number;
  processing:         number;
  totalGenesProcessed:number;
}

export class AdminService {
  /**
   * Check if user is superadmin
   */
  static async isSuperAdmin(email: string): Promise<boolean> {
    return email === SUPERADMIN_EMAIL;
  }

  /**
   * Get all users with analytics
   */
  static async getAllUsers(): Promise<UserAnalytics[]> {
    const supabase = await createClient();

    const { data: users, error } = await supabase
      .from("users")
      .select(`
        id,
        email,
        created_at,
        last_sign_in_at,
        is_blocked,
        subscriptions (
          status,
          plan_name
        )
      `)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching users:", error);
      return [];
    }

    return (users || []).map((user: any) => ({
      id: user.id,
      email: user.email || "",
      created_at: user.created_at,
      last_sign_in_at: user.last_sign_in_at,
      subscription_status: user.subscriptions?.[0]?.status || null,
      plan_name: user.subscriptions?.[0]?.plan_name || null,
      total_logins: 0, // Will be calculated from page_visits
      is_blocked: user.is_blocked || false,
    }));
  }

  /**
   * Block/Unblock user
   */
  static async toggleUserBlock(userId: string, blocked: boolean): Promise<boolean> {
    const supabase = await createClient();

    const { error } = await supabase
      .from("users")
      .update({ is_blocked: blocked })
      .eq("id", userId);

    if (error) {
      console.error("Error toggling user block:", error);
      return false;
    }

    return true;
  }

  /**
   * Delete user (cancel subscription and remove data)
   */
  static async deleteUser(userId: string): Promise<boolean> {
    const supabase = await createClient();

    // Delete subscriptions first
    await supabase.from("subscriptions").delete().eq("user_id", userId);

    // Delete page visits
    await supabase.from("page_visits").delete().eq("user_id", userId);

    // Delete user
    const { error } = await supabase.from("users").delete().eq("id", userId);

    if (error) {
      console.error("Error deleting user:", error);
      return false;
    }

    return true;
  }

  /**
   * Get traffic statistics
   */
  static async getTrafficStats(days: number = 30): Promise<TrafficStats> {
    const supabase = await createClient();

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const { data: visits, error } = await supabase
      .from("page_visits")
      .select(`
        id,
        user_id,
        page_path,
        visited_at,
        session_id,
        users (email)
      `)
      .gte("visited_at", startDate.toISOString())
      .order("visited_at", { ascending: false })
      .limit(1000);

    if (error) {
      console.error("Error fetching traffic stats:", error);
      return {
        totalVisits: 0,
        uniqueVisitors: 0,
        topPages: [],
        recentVisits: [],
      };
    }

    const visitsData = visits || [];
    const uniqueVisitors = new Set(visitsData.map((v: any) => v.session_id)).size;

    // Calculate top pages
    const pageCount: Record<string, number> = {};
    visitsData.forEach((visit: any) => {
      pageCount[visit.page_path] = (pageCount[visit.page_path] || 0) + 1;
    });

    const topPages = Object.entries(pageCount)
      .map(([page, visits]) => ({ page, visits }))
      .sort((a, b) => b.visits - a.visits)
      .slice(0, 10);

    const recentVisits = visitsData.slice(0, 50).map((v: any) => ({
      id: v.id,
      user_id: v.user_id,
      page_path: v.page_path,
      visited_at: v.visited_at,
      user_email: v.users?.email,
      session_id: v.session_id,
    }));

    return {
      totalVisits: visitsData.length,
      uniqueVisitors,
      topPages,
      recentVisits,
    };
  }

  /**
   * Get user page visit history
   */
  static async getUserVisits(userId: string, limit: number = 100): Promise<PageVisit[]> {
    const supabase = await createClient();

    const { data: visits, error } = await supabase
      .from("page_visits")
      .select("*")
      .eq("user_id", userId)
      .order("visited_at", { ascending: false })
      .limit(limit);

    if (error) {
      console.error("Error fetching user visits:", error);
      return [];
    }

    return visits || [];
  }

  /**
   * Get RNA analysis statistics from contabo-api
   */
  static async getRnaStats(): Promise<RnaStats> {
    try {
      const contaboUrl = process.env.CONTABO_API_URL || "http://127.0.0.1:3002";
      const apiKey     = process.env.CONTABO_API_KEY  || "4dna-local-dev-key-2026";

      const res = await fetch(`${contaboUrl}/api/rna-analyses/stats/overview`, {
        headers: { "X-API-Key": apiKey },
      });

      if (!res.ok) {
        console.warn("[AdminService] RNA stats fetch failed:", res.status);
        return { totalAnalyses: 0, completed: 0, processing: 0, totalGenesProcessed: 0 };
      }

      const data = await res.json();
      return {
        totalAnalyses:      data.total_analyses || 0,
        completed:          data.completed || 0,
        processing:         data.processing || 0,
        totalGenesProcessed: data.total_genes_processed || 0,
      };
    } catch (err: any) {
      console.warn("[AdminService] RNA stats error:", err.message);
      return { totalAnalyses: 0, completed: 0, processing: 0, totalGenesProcessed: 0 };
    }
  }
}
