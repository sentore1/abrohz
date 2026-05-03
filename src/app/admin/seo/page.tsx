"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Search, AlertCircle, CheckCircle, Info, TrendingUp } from "lucide-react";

interface SEOSettings {
  page_path: string;
  title: string;
  description: string;
  keywords: string[];
  og_image: string | null;
  robots: string;
}

interface SEORecommendation {
  type: "warning" | "error" | "info";
  message: string;
}

export default function SEOPage() {
  const [settings, setSettings] = useState<SEOSettings[]>([]);
  const [recommendations, setRecommendations] = useState<SEORecommendation[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editingPage, setEditingPage] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<SEOSettings>>({});

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [settingsRes, recsRes, analyticsRes] = await Promise.all([
        fetch("/api/admin/seo/settings"),
        fetch("/api/admin/seo/recommendations"),
        fetch("/api/admin/seo/analytics"),
      ]);

      const settingsData = await settingsRes.json();
      const recsData = await recsRes.json();
      const analyticsData = await analyticsRes.json();

      setSettings(settingsData.settings || []);
      setRecommendations(recsData.recommendations || []);
      setAnalytics(analyticsData.analytics || {});
    } catch (error) {
      console.error("Error fetching SEO data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (page: string) => {
    const existing = settings.find((s) => s.page_path === page);
    setEditingPage(page);
    setFormData(existing || { page_path: page });
  };

  const handleSave = async () => {
    if (!editingPage) return;

    try {
      const response = await fetch("/api/admin/seo/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          page_path: editingPage,
          ...formData,
        }),
      });

      if (response.ok) {
        setEditingPage(null);
        fetchData();
      }
    } catch (error) {
      console.error("Error saving SEO settings:", error);
    }
  };

  const getRecommendationIcon = (type: string) => {
    switch (type) {
      case "error":
        return <AlertCircle className="h-5 w-5 text-red-500" />;
      case "warning":
        return <AlertCircle className="h-5 w-5 text-yellow-500" />;
      case "info":
        return <Info className="h-5 w-5 text-blue-500" />;
      default:
        return <Info className="h-5 w-5" />;
    }
  };

  if (loading) {
    return <div className="container mx-auto px-4 py-8">Loading...</div>;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">SEO Management</h1>
        <p className="text-gray-600">
          Optimize your website for search engines
        </p>
      </div>

      {/* SEO Analytics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Organic Traffic
            </CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analytics?.totalOrganicTraffic || 0}
            </div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Pages Optimized
            </CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{settings.length}</div>
            <p className="text-xs text-muted-foreground">
              SEO settings configured
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Issues Found
            </CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{recommendations.length}</div>
            <p className="text-xs text-muted-foreground">
              Recommendations available
            </p>
          </CardContent>
        </Card>
      </div>

      {/* SEO Recommendations */}
      {recommendations.length > 0 && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>SEO Recommendations</CardTitle>
            <CardDescription>
              Issues and suggestions to improve your SEO
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {recommendations.map((rec, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-3 border rounded-lg"
                >
                  {getRecommendationIcon(rec.type)}
                  <div className="flex-1">
                    <p className="text-sm">{rec.message}</p>
                  </div>
                  <Badge
                    variant={
                      rec.type === "error"
                        ? "destructive"
                        : rec.type === "warning"
                        ? "default"
                        : "secondary"
                    }
                  >
                    {rec.type}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top Landing Pages */}
      {analytics?.topLandingPages && analytics.topLandingPages.length > 0 && (
        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Top Landing Pages</CardTitle>
            <CardDescription>
              Most visited pages from search engines
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {analytics.topLandingPages.map((page: any, index: number) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-sm font-semibold text-blue-600">
                      {index + 1}
                    </div>
                    <span className="font-medium">{page.page}</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm text-gray-600">
                      {page.visits} visits
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(page.page)}
                    >
                      Edit SEO
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Page SEO Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Page SEO Settings</CardTitle>
          <CardDescription>
            Configure meta tags and SEO settings for each page
          </CardDescription>
        </CardHeader>
        <CardContent>
          {editingPage ? (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Page Path</label>
                <Input value={editingPage} disabled />
              </div>

              <div>
                <label className="text-sm font-medium">Title</label>
                <Input
                  value={formData.title || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="Page title (50-60 characters)"
                  maxLength={60}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {formData.title?.length || 0}/60 characters
                </p>
              </div>

              <div>
                <label className="text-sm font-medium">Meta Description</label>
                <Textarea
                  value={formData.description || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Page description (150-160 characters)"
                  maxLength={160}
                  rows={3}
                />
                <p className="text-xs text-gray-500 mt-1">
                  {formData.description?.length || 0}/160 characters
                </p>
              </div>

              <div>
                <label className="text-sm font-medium">
                  Keywords (comma-separated)
                </label>
                <Input
                  value={formData.keywords?.join(", ") || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      keywords: e.target.value
                        .split(",")
                        .map((k) => k.trim())
                        .filter((k) => k),
                    })
                  }
                  placeholder="keyword1, keyword2, keyword3"
                />
              </div>

              <div>
                <label className="text-sm font-medium">OG Image URL</label>
                <Input
                  value={formData.og_image || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, og_image: e.target.value })
                  }
                  placeholder="https://yourdomain.com/og-image.jpg"
                />
              </div>

              <div>
                <label className="text-sm font-medium">Robots</label>
                <Input
                  value={formData.robots || "index, follow"}
                  onChange={(e) =>
                    setFormData({ ...formData, robots: e.target.value })
                  }
                  placeholder="index, follow"
                />
              </div>

              <div className="flex gap-2">
                <Button onClick={handleSave}>Save Changes</Button>
                <Button
                  variant="outline"
                  onClick={() => setEditingPage(null)}
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {[
                "/",
                "/pricing",
                "/features",
                "/howitworks",
                "/insights",
                "/science",
                "/fitness",
                "/nutrition",
                "/ancestry",
              ].map((page) => {
                const existing = settings.find((s) => s.page_path === page);
                return (
                  <div
                    key={page}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{page}</p>
                      {existing ? (
                        <p className="text-sm text-gray-600">
                          {existing.title}
                        </p>
                      ) : (
                        <p className="text-sm text-gray-400">
                          No SEO settings configured
                        </p>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(page)}
                    >
                      <Search className="mr-2 h-4 w-4" />
                      {existing ? "Edit" : "Configure"}
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
