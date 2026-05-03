import { createClient } from "@/lib/supabase/server";

/**
 * SEO Management Service
 * Handles SEO settings, meta tags, and search engine optimization
 */

export interface SEOSettings {
  id: string;
  page_path: string;
  title: string;
  description: string;
  keywords: string[];
  og_image: string | null;
  canonical_url: string | null;
  robots: string;
  schema_markup: any;
  updated_at: string;
}

export interface SEOAnalytics {
  topSearchTerms: Array<{ term: string; count: number }>;
  topLandingPages: Array<{ page: string; visits: number; bounceRate: number }>;
  avgTimeOnPage: number;
  totalOrganicTraffic: number;
}

export class SEOService {
  /**
   * Get SEO settings for a specific page
   */
  static async getPageSEO(pagePath: string): Promise<SEOSettings | null> {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("seo_settings")
      .select("*")
      .eq("page_path", pagePath)
      .single();

    if (error || !data) {
      return null;
    }

    return data as SEOSettings;
  }

  /**
   * Get all SEO settings
   */
  static async getAllSEOSettings(): Promise<SEOSettings[]> {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("seo_settings")
      .select("*")
      .order("page_path", { ascending: true });

    if (error) {
      console.error("Error fetching SEO settings:", error);
      return [];
    }

    return (data || []) as SEOSettings[];
  }

  /**
   * Update SEO settings for a page
   */
  static async updatePageSEO(
    pagePath: string,
    settings: Partial<SEOSettings>
  ): Promise<{ success: boolean; message: string }> {
    try {
      const supabase = await createClient();

      const { data: existing } = await supabase
        .from("seo_settings")
        .select("id")
        .eq("page_path", pagePath)
        .single();

      if (existing) {
        // Update existing
        await supabase
          .from("seo_settings")
          .update({
            ...settings,
            updated_at: new Date().toISOString(),
          })
          .eq("page_path", pagePath);
      } else {
        // Create new
        await supabase.from("seo_settings").insert({
          page_path: pagePath,
          ...settings,
          updated_at: new Date().toISOString(),
        });
      }

      return {
        success: true,
        message: "SEO settings updated successfully",
      };
    } catch (error) {
      console.error("Error updating SEO settings:", error);
      return {
        success: false,
        message: "Failed to update SEO settings",
      };
    }
  }

  /**
   * Get SEO analytics
   */
  static async getSEOAnalytics(days: number = 30): Promise<SEOAnalytics> {
    const supabase = await createClient();

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Get page visits with referrer data
    const { data: visits } = await supabase
      .from("page_visits")
      .select("page_path, referrer, visited_at, session_id")
      .gte("visited_at", startDate.toISOString());

    const visitsData = visits || [];

    // Calculate organic traffic (from search engines)
    const organicTraffic = visitsData.filter((v) => {
      const ref = v.referrer?.toLowerCase() || "";
      return (
        ref.includes("google") ||
        ref.includes("bing") ||
        ref.includes("yahoo") ||
        ref.includes("duckduckgo")
      );
    });

    // Calculate landing pages
    const landingPages: Record<string, { visits: number; sessions: Set<string> }> = {};
    visitsData.forEach((visit) => {
      if (!landingPages[visit.page_path]) {
        landingPages[visit.page_path] = { visits: 0, sessions: new Set() };
      }
      landingPages[visit.page_path].visits++;
      landingPages[visit.page_path].sessions.add(visit.session_id);
    });

    const topLandingPages = Object.entries(landingPages)
      .map(([page, data]) => ({
        page,
        visits: data.visits,
        bounceRate: 0, // Would need session duration data
      }))
      .sort((a, b) => b.visits - a.visits)
      .slice(0, 10);

    return {
      topSearchTerms: [], // Would need search query tracking
      topLandingPages,
      avgTimeOnPage: 0, // Would need session duration tracking
      totalOrganicTraffic: organicTraffic.length,
    };
  }

  /**
   * Generate sitemap data
   */
  static async generateSitemap(): Promise<Array<{
    url: string;
    lastmod: string;
    changefreq: string;
    priority: number;
  }>> {
    const supabase = await createClient();

    const { data: pages } = await supabase
      .from("seo_settings")
      .select("page_path, updated_at");

    const defaultPages = [
      { path: "/", priority: 1.0, changefreq: "daily" },
      { path: "/pricing", priority: 0.9, changefreq: "weekly" },
      { path: "/features", priority: 0.8, changefreq: "weekly" },
      { path: "/howitworks", priority: 0.8, changefreq: "monthly" },
      { path: "/insights", priority: 0.7, changefreq: "weekly" },
      { path: "/science", priority: 0.7, changefreq: "monthly" },
      { path: "/fitness", priority: 0.7, changefreq: "monthly" },
      { path: "/nutrition", priority: 0.7, changefreq: "monthly" },
      { path: "/ancestry", priority: 0.7, changefreq: "monthly" },
    ];

    return defaultPages.map((page) => ({
      url: page.path,
      lastmod: new Date().toISOString(),
      changefreq: page.changefreq,
      priority: page.priority,
    }));
  }

  /**
   * Get SEO recommendations
   */
  static async getSEORecommendations(): Promise<Array<{
    type: "warning" | "error" | "info";
    message: string;
    page?: string;
  }>> {
    const recommendations = [];
    const supabase = await createClient();

    const { data: settings } = await supabase
      .from("seo_settings")
      .select("*");

    const allSettings = settings || [];

    // Check for missing meta descriptions
    const missingDescriptions = allSettings.filter(
      (s) => !s.description || s.description.length < 50
    );
    if (missingDescriptions.length > 0) {
      recommendations.push({
        type: "warning" as const,
        message: `${missingDescriptions.length} pages have missing or short meta descriptions`,
      });
    }

    // Check for missing titles
    const missingTitles = allSettings.filter(
      (s) => !s.title || s.title.length < 10
    );
    if (missingTitles.length > 0) {
      recommendations.push({
        type: "error" as const,
        message: `${missingTitles.length} pages have missing or short titles`,
      });
    }

    // Check for duplicate titles
    const titles = allSettings.map((s) => s.title);
    const duplicateTitles = titles.filter(
      (title, index) => titles.indexOf(title) !== index
    );
    if (duplicateTitles.length > 0) {
      recommendations.push({
        type: "warning" as const,
        message: `${duplicateTitles.length} pages have duplicate titles`,
      });
    }

    // Check for missing keywords
    const missingKeywords = allSettings.filter(
      (s) => !s.keywords || s.keywords.length === 0
    );
    if (missingKeywords.length > 0) {
      recommendations.push({
        type: "info" as const,
        message: `${missingKeywords.length} pages have no keywords defined`,
      });
    }

    return recommendations;
  }
}
