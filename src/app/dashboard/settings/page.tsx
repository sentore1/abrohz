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
import { toast } from "@/components/ui/use-toast";
import { SettingsSkeleton } from "@/components/settings-skeleton";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export default function SettingsPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [savingPrivacy, setSavingPrivacy] = useState(false);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [marketingEmails, setMarketingEmails] = useState(false);
  const [dataSharing, setDataSharing] = useState(false);
  const [activeTab, setActiveTab] = useState("notifications");
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setUser(user);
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
            <div className="space-y-2 flex flex-col">
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.push("/dashboard/profile")}
              >
                Edit Profile
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.push("/dashboard/reset-password")}
              >
                Change Password
              </Button>
              <Button size="sm" variant="destructive">Delete Account</Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>

    </div>
  );
}
