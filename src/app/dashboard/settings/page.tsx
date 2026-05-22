"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/components/ui/use-toast";
import { SettingsSkeleton } from "@/components/settings-skeleton";
import { useRouter } from "next/navigation";
import { Loader2, CheckCircle2, AlertCircle, TestTube2, Plus, Trash2, Shield } from "lucide-react";

interface AIProvider {
  id: string;
  provider_name: string;
  api_key: string;
  model_name: string;
  is_active: boolean;
  is_default: boolean;
  priority: number;
  max_tokens: number;
  temperature: number;
}

const PROVIDER_OPTIONS = [
  { value: "openai", label: "OpenAI", models: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-3.5-turbo"] },
  { value: "gemini", label: "Google Gemini", models: ["gemini-2.0-flash-exp", "gemini-1.5-pro", "gemini-1.5-flash"] },
  { value: "claude", label: "Anthropic Claude", models: ["claude-3-5-sonnet-20241022", "claude-3-opus-20240229", "claude-3-haiku-20240307"] },
  { value: "groq", label: "Groq", models: ["llama-3.3-70b-versatile", "mixtral-8x7b-32768", "gemma2-9b-it"] },
];

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [marketingEmails, setMarketingEmails] = useState(false);
  const [dataSharing, setDataSharing] = useState(false);
  const [activeTab, setActiveTab] = useState("notifications");
  
  // AI Provider states
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [savingProvider, setSavingProvider] = useState(false);
  const [testing, setTesting] = useState<string | null>(null);
  
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setUser(user);
        
        // Check if user is admin
        const adminEmail = "abdousentore@gmail.com";
        setIsAdmin(user.email === adminEmail);
        
        // Fetch user preferences
        const { data } = await supabase
          .from("users")
          .select("email_notifications, marketing_emails, data_sharing")
          .eq("id", user.id)
          .single();

        if (data) {
          setEmailNotifications(data.email_notifications ?? true);
          setMarketingEmails(data.marketing_emails ?? false);
          setDataSharing(data.data_sharing ?? false);
        }
        
        // Fetch AI providers if admin
        if (user.email === adminEmail) {
          fetchProviders();
        }
      } else {
        router.push("/sign-in");
      }
      setLoading(false);
    };

    getUser();
  }, []);

  const saveNotificationSettings = async () => {
    if (!user) return;

    setSavingNotifications(true);
    try {
      const { error } = await supabase
        .from("users")
        .update({
          email_notifications: emailNotifications,
          marketing_emails: marketingEmails,
        })
        .eq("id", user.id);

      if (error) throw error;

      toast({
        title: "Notification settings saved",
        description: "Your notification preferences have been updated.",
      });
    } catch (error: any) {
      toast({
        title: "Error saving settings",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSavingNotifications(false);
    }
  };

  const savePrivacySettings = async () => {
    if (!user) return;

    setSavingPrivacy(true);
    try {
      const { error } = await supabase
        .from("users")
        .update({
          data_sharing: dataSharing,
        })
        .eq("id", user.id);

      if (error) throw error;

      toast({
        title: "Privacy settings saved",
        description: "Your privacy preferences have been updated.",
      });
    } catch (error: any) {
      toast({
        title: "Error saving settings",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setSavingPrivacy(false);
    }
  };

  // AI Provider functions (admin only)
  const fetchProviders = async () => {
    try {
      const response = await fetch("/api/admin/ai-settings");
      if (!response.ok) throw new Error("Failed to fetch providers");
      const data = await response.json();
      setProviders(data);
    } catch (error) {
      console.error("Error fetching providers:", error);
    }
  };

  const handleSaveProvider = async (provider: AIProvider) => {
    setSavingProvider(true);
    try {
      const response = await fetch("/api/admin/ai-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(provider),
      });

      if (!response.ok) throw new Error("Failed to save provider");

      toast({
        title: "Success",
        description: `${provider.provider_name} settings saved successfully`,
      });

      fetchProviders();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save provider settings",
        variant: "destructive",
      });
    } finally {
      setSavingProvider(false);
    }
  };

  const handleTestProvider = async (provider: AIProvider) => {
    if (!provider.api_key) {
      toast({
        title: "Error",
        description: "Please enter an API key first",
        variant: "destructive",
      });
      return;
    }

    setTesting(provider.id || provider.provider_name);
    try {
      const response = await fetch("/api/admin/ai-settings/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: data.message,
        });
      } else {
        toast({
          title: "Test Failed",
          description: data.message || "Provider test failed",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to test provider connection",
        variant: "destructive",
      });
    } finally {
      setTesting(null);
    }
  };

  const handleAddProvider = () => {
    const newProvider: AIProvider = {
      id: "",
      provider_name: "openai",
      api_key: "",
      model_name: "gpt-4o-mini",
      is_active: false,
      is_default: false,
      priority: providers.length + 1,
      max_tokens: 4000,
      temperature: 0.7,
    };
    setProviders([...providers, newProvider]);
  };

  const handleDeleteProvider = async (id: string) => {
    if (!confirm("Are you sure you want to delete this provider?")) return;

    try {
      const response = await fetch(`/api/admin/ai-settings?id=${id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete provider");

      toast({
        title: "Success",
        description: "Provider deleted successfully",
      });

      fetchProviders();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete provider",
        variant: "destructive",
      });
    }
  };

  const updateProvider = (index: number, field: keyof AIProvider, value: any) => {
    const updated = [...providers];
    updated[index] = { ...updated[index], [field]: value };
    
    // If setting as default, unset others
    if (field === "is_default" && value === true) {
      updated.forEach((p, i) => {
        if (i !== index) p.is_default = false;
      });
    }
    
    setProviders(updated);
  };

  if (loading) {
    return <SettingsSkeleton />
  }

  return (
    <div>
      <div className="mb-3 sm:mb-4">
        <h1 className="text-base sm:text-lg font-medium">Settings</h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Manage your account preferences
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5 sm:gap-2 mb-3 sm:mb-4">
        <Button size="sm" variant={activeTab === "notifications" ? "default" : "outline"} onClick={() => setActiveTab("notifications")} className="text-xs sm:text-sm px-2 sm:px-3">Notifications</Button>
        <Button size="sm" variant={activeTab === "privacy" ? "default" : "outline"} onClick={() => setActiveTab("privacy")} className="text-xs sm:text-sm px-2 sm:px-3">Privacy</Button>
        <Button size="sm" variant={activeTab === "account" ? "default" : "outline"} onClick={() => setActiveTab("account")} className="text-xs sm:text-sm px-2 sm:px-3">Account</Button>
      </div>

      <Tabs value={activeTab} className="w-full">

        <TabsContent value="notifications">
          <div className="border rounded-lg p-3 sm:p-4">
            <h3 className="text-sm sm:text-base font-medium mb-2">Notification Preferences</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between space-x-2">
                <Label
                  htmlFor="email-notifications"
                  className="flex flex-col space-y-1"
                >
                  <span>Email Notifications</span>
                  <span className="font-normal text-sm text-muted-foreground">
                    Receive updates about your DNA analysis results
                  </span>
                </Label>
                <Switch
                  id="email-notifications"
                  checked={emailNotifications}
                  onCheckedChange={setEmailNotifications}
                />
              </div>

              <div className="flex items-center justify-between space-x-2">
                <Label
                  htmlFor="marketing-emails"
                  className="flex flex-col space-y-1"
                >
                  <span>Marketing Emails</span>
                  <span className="font-normal text-sm text-muted-foreground">
                    Receive news and special offers
                  </span>
                </Label>
                <Switch
                  id="marketing-emails"
                  checked={marketingEmails}
                  onCheckedChange={setMarketingEmails}
                />
              </div>
            </div>
            <Button
              size="sm"
              onClick={saveNotificationSettings}
              disabled={savingNotifications}
              className="mt-4"
            >
              {savingNotifications && (
                <Loader2 className="mr-2 h-3 w-3 animate-spin" />
              )}
              Save
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="privacy">
          <div className="border rounded-lg p-3 sm:p-4">
            <h3 className="text-sm sm:text-base font-medium mb-2">Privacy Settings</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between space-x-2">
                <Label
                  htmlFor="data-sharing"
                  className="flex flex-col space-y-1"
                >
                  <span>Anonymous Data Sharing</span>
                  <span className="font-normal text-sm text-muted-foreground">
                    Allow anonymous sharing of your genetic data for research
                    purposes
                  </span>
                </Label>
                <Switch
                  id="data-sharing"
                  checked={dataSharing}
                  onCheckedChange={setDataSharing}
                />
              </div>
            </div>
            <Button
              size="sm"
              onClick={savePrivacySettings}
              disabled={savingPrivacy}
              className="mt-4"
            >
              {savingPrivacy && (
                <Loader2 className="mr-2 h-3 w-3 animate-spin" />
              )}
              Save
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="account">
          <div className="border rounded-lg p-3 sm:p-4">
            <h3 className="text-sm sm:text-base font-medium mb-2">Account Management</h3>
            <div className="space-y-2 flex flex-col items-start">
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.push("/dashboard/profile")}
                className="w-auto px-6"
              >
                Edit Profile
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.push("/dashboard/reset-password")}
                className="w-auto px-6"
              >
                Change Password
              </Button>
              <Button 
                size="sm" 
                variant="destructive"
                className="w-auto px-6"
                onClick={async () => {
                  if (confirm("Are you sure you want to delete all your DNA data? This action cannot be undone.")) {
                    try {
                      const supabase = createClient();
                      const { data: { user } } = await supabase.auth.getUser();
                      
                      if (!user) {
                        alert("Please sign in to delete your data");
                        return;
                      }

                      // First check if there's any data to delete
                      const { data: existingData, error: checkError } = await supabase
                        .from("dna_analyses")
                        .select("id")
                        .eq("user_id", user.id);

                      if (checkError) {
                        console.error("Error checking data:", checkError);
                        alert("Failed to check your data. Please try again.");
                        return;
                      }

                      if (!existingData || existingData.length === 0) {
                        alert("You don't have any DNA data to delete.");
                        return;
                      }

                      console.log(`Found ${existingData.length} DNA analysis records to delete`);

                      // Delete DNA analysis data
                      const { error: deleteError } = await supabase
                        .from("dna_analyses")
                        .delete()
                        .eq("user_id", user.id);

                      if (deleteError) {
                        console.error("Error deleting data:", deleteError);
                        alert(`Failed to delete your data: ${deleteError.message}`);
                        return;
                      }

                      // Clear any browser cache
                      if ('caches' in window) {
                        const cacheNames = await caches.keys();
                        await Promise.all(
                          cacheNames.map(cacheName => caches.delete(cacheName))
                        );
                      }

                      alert("Your DNA data has been successfully deleted.");
                      // Force a hard reload to clear all cached data
                      window.location.href = "/dashboard?deleted=true";
                    } catch (error) {
                      console.error("Error:", error);
                      alert("An error occurred while deleting your data.");
                    }
                  }
                }}
              >
                Delete My Data
              </Button>
              <Button size="sm" variant="destructive" className="w-auto px-6">Delete Account</Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

    </div>
  );
}
