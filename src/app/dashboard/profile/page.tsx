"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import UserProfileCard from "@/components/user-profile-card";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import { ArrowLeft, Settings, Shield, Bell, Download } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const supabase = createClient();
  const router = useRouter();

  const fetchUserData = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      // Fetch additional user data from the users table
      const { data: userData, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", user.id)
        .single();

      if (error) {
        console.error("Error fetching user data:", error);
      } else {
        setUser({ ...user, ...userData });
      }
    } else {
      router.push("/sign-in");
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUserData();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="flex flex-col items-center gap-4">
          <div className="h-24 w-24 rounded-full bg-muted/50 animate-pulse"></div>
          <div className="h-8 w-48 bg-muted/50 animate-pulse rounded-md"></div>
          <div className="h-4 w-64 bg-muted/50 animate-pulse rounded-md"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-4 sm:mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold">My Profile</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Manage your personal information and privacy settings
          </p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push("/dashboard")}
            className="flex-1 sm:flex-none text-xs sm:text-sm"
          >
            <ArrowLeft size={14} className="mr-1 sm:mr-2" /> <span className="hidden xs:inline">Dashboard</span>
          </Button>
          <Button size="sm" onClick={() => router.push("/dashboard/settings")} className="flex-1 sm:flex-none text-xs sm:text-sm">
            <Settings size={14} className="mr-1 sm:mr-2" /> <span className="hidden xs:inline">Settings</span>
          </Button>
        </div>
      </div>

      <div className="space-y-4 sm:space-y-6">
        {user && <UserProfileCard />}
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          <Card>
            <CardHeader className="pb-2 sm:pb-3">
              <CardTitle className="text-base sm:text-lg">Quick Actions</CardTitle>
              <CardDescription className="text-xs sm:text-sm">Manage your account</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start text-xs sm:text-sm"
                size="sm"
                onClick={() => router.push("/dashboard/settings")}
              >
                <Settings size={14} className="mr-2" /> Account Settings
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => router.push("/dashboard/settings")}
              >
                <Shield size={16} className="mr-2" /> Privacy Controls
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => router.push("/dashboard/settings")}
              >
                <Bell size={16} className="mr-2" /> Notification Preferences
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => router.push("/dashboard/settings")}
              >
                <Download size={16} className="mr-2" /> Download My Data
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">DNA Analysis Status</CardTitle>
              <CardDescription>Your genetic data analysis</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="p-4 bg-primary/10 rounded-md text-center">
                <p className="text-sm text-muted-foreground mb-2">
                  Upload your DNA data to get personalized insights
                </p>
                <Button
                  size="sm"
                  onClick={() => router.push("/dashboard/results")}
                >
                  View DNA Results
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
