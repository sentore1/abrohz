"use client";

import { useState, useEffect } from "react";
import { Button } from "./ui/button";
import { Label } from "./ui/label";
import { Input } from "./ui/input";
import { Switch } from "./ui/switch";
import { createClient } from "@/lib/supabase/client";
import { toast } from "./ui/use-toast";
import { Loader2, User, Mail, Shield } from "lucide-react";

export function UserProfileSettings({ userId, onUpdate }: { userId?: string; onUpdate?: () => void } = {}) {
  const supabase = createClient();
  const [loading, setLoading] = useState(false);
  const [userData, setUserData] = useState({
    full_name: "",
    email: "",
    avatar_url: "",
    data_sharing: false,
    email_notifications: true,
    marketing_emails: false,
  });

  useEffect(() => {
    fetchUserData();
  }, [userId]);

  const fetchUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const targetUserId = userId || user.id;
        const { data } = await supabase
          .from("users")
          .select("*")
          .eq("id", targetUserId)
          .single();

        setUserData({
          full_name: data?.full_name || user.user_metadata?.full_name || "",
          email: data?.email || user.email || "",
          avatar_url: data?.avatar_url || user.user_metadata?.avatar_url || "",
          data_sharing: data?.data_sharing || false,
          email_notifications: data?.email_notifications ?? true,
          marketing_emails: data?.marketing_emails || false,
        });
      }
    } catch (error) {
      console.error("Error fetching user data:", error);
    }
  };

  const updateProfile = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase.from("users").upsert({
        id: user.id,
        full_name: userData.full_name,
        email: userData.email,
        avatar_url: userData.avatar_url,
        data_sharing: userData.data_sharing,
        email_notifications: userData.email_notifications,
        marketing_emails: userData.marketing_emails,
        updated_at: new Date().toISOString(),
      });

      if (error) throw error;

      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
      });

      if (onUpdate) {
        onUpdate();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="grid grid-cols-4 items-center gap-4">
          <Label htmlFor="fullName" className="text-right">
            Full Name
          </Label>
          <Input
            id="fullName"
            value={userData.full_name}
            onChange={(e) => setUserData({ ...userData, full_name: e.target.value })}
            className="col-span-3"
            placeholder="John Doe"
          />
        </div>

        <div className="grid grid-cols-4 items-center gap-4">
          <Label htmlFor="email" className="text-right">
            Email
          </Label>
          <Input
            id="email"
            type="email"
            value={userData.email}
            onChange={(e) => setUserData({ ...userData, email: e.target.value })}
            className="col-span-3"
            placeholder="john@example.com"
          />
        </div>

        <div className="grid grid-cols-4 items-center gap-4">
          <Label htmlFor="avatar" className="text-right">
            Avatar URL
          </Label>
          <Input
            id="avatar"
            value={userData.avatar_url}
            onChange={(e) => setUserData({ ...userData, avatar_url: e.target.value })}
            className="col-span-3"
            placeholder="https://example.com/avatar.jpg"
          />
        </div>
      </div>

      <div className="border-t pt-4">
        <h3 className="font-medium mb-4">Preferences</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="dataSharing" className="flex items-center cursor-pointer">
              <Shield size={16} className="mr-2 text-blue-500" />
              <div>
                <div className="font-medium">Data Sharing</div>
                <div className="text-xs text-muted-foreground">
                  Allow sharing of anonymized data for research
                </div>
              </div>
            </Label>
            <Switch
              id="dataSharing"
              checked={userData.data_sharing}
              onCheckedChange={(checked) => setUserData({ ...userData, data_sharing: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="emailNotifications" className="flex items-center cursor-pointer">
              <Mail size={16} className="mr-2 text-green-500" />
              <div>
                <div className="font-medium">Email Notifications</div>
                <div className="text-xs text-muted-foreground">
                  Receive updates about your analysis
                </div>
              </div>
            </Label>
            <Switch
              id="emailNotifications"
              checked={userData.email_notifications}
              onCheckedChange={(checked) => setUserData({ ...userData, email_notifications: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="marketingEmails" className="flex items-center cursor-pointer">
              <Mail size={16} className="mr-2 text-purple-500" />
              <div>
                <div className="font-medium">Marketing Emails</div>
                <div className="text-xs text-muted-foreground">
                  Receive promotional content and updates
                </div>
              </div>
            </Label>
            <Switch
              id="marketingEmails"
              checked={userData.marketing_emails}
              onCheckedChange={(checked) => setUserData({ ...userData, marketing_emails: checked })}
            />
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <Button onClick={updateProfile} disabled={loading}>
          {loading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            "Save Changes"
          )}
        </Button>
      </div>
    </div>
  );
}