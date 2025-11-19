"use client";

import { useState, useEffect } from "react";
import {
  UserCircle,
  Mail,
  Calendar,
  Shield,
  MapPin,
  Fingerprint,
  User,
  AtSign,
  Clock,
  Globe,
  Key,
  Lock,
  Tag,
  Bookmark,
  FileText,
  Database,
  Phone,
} from "lucide-react";
import { UserProfileSettings } from "./user-profile-settings";
import { createClient } from "@/lib/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { NextRequest } from "next/server";
import { useRouter } from "next/navigation";
import { User as SupabaseUser } from "@supabase/supabase-js";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

type UserMetadata = {
  full_name?: string;
  avatar_url?: string;
  email?: string;
  phone_number?: string;
};

export default function UserProfileCard() {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [hiddenFields, setHiddenFields] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    function loadUser() {
      supabase.auth
        .getUser()
        .then(({ data: { user } }) => {
          setUser(user);
        })
        .catch((error) => {
          console.error("Error loading user:", error);
        })
        .finally(() => {
          setLoading(false);
        });
    }

    loadUser();
  }, []);

  useEffect(() => {
    fetchUserSettings();
  }, [user]);

  const fetchUserSettings = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", user.id)
        .single();

      if (error && error.code !== "PGRST116") {
        throw error;
      }

      if (data) {
        setHiddenFields(data.hidden_fields || []);
        // Merge database data with auth user data
        setUser((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            user_metadata: {
              ...prev.user_metadata,
              full_name: data.full_name || prev.user_metadata?.full_name,
              avatar_url: data.avatar_url || prev.user_metadata?.avatar_url,
            },
            email: data.email || prev.email,
            // Add custom fields from database
            data_sharing: data.data_sharing,
            email_notifications: data.email_notifications,
            marketing_emails: data.marketing_emails,
            phone_number: data.phone_number,
            address: data.address,
            bio: data.bio,
            date_of_birth: data.date_of_birth,
            country: data.country,
            created_at: data.created_at || prev.created_at,
            updated_at: data.updated_at,
          };
        });
      }
    } catch (error) {
      console.error("Error fetching user settings:", error);
    }
  };

  const refreshUserData = async () => {
    // Refresh auth user data first
    const {
      data: { user: freshUser },
    } = await supabase.auth.getUser();
    if (freshUser) {
      setUser(freshUser);
    }
    // Then fetch user settings
    await fetchUserSettings();
  };

  // Filter out hidden fields from user data for display
  const getFilteredUserData = () => {
    const filteredUser = { ...user } as any;
    hiddenFields.forEach((field) => {
      delete filteredUser[field];
    });
    return filteredUser;
  };

  // Format user data for display
  const formatUserData = () => {
    const data = getFilteredUserData();
    const formattedData = [];
    const metadata = data?.user_metadata || {};

    // Add key user information first
    if (metadata.full_name || data.full_name) {
      formattedData.push({
        key: "Full Name",
        value: metadata.full_name || data.full_name,
        icon: <User size={16} className="text-blue-500" />,
      });
    }

    if (data.email) {
      formattedData.push({
        key: "Email",
        value: data.email,
        icon: <AtSign size={16} className="text-green-500" />,
      });
    }

    // Add preference fields
    if (data.data_sharing !== undefined) {
      formattedData.push({
        key: "Data Sharing",
        value: data.data_sharing ? "Enabled" : "Disabled",
        icon: <Shield size={16} className="text-blue-500" />,
      });
    }

    if (data.email_notifications !== undefined) {
      formattedData.push({
        key: "Email Notifications",
        value: data.email_notifications ? "Enabled" : "Disabled",
        icon: <Mail size={16} className="text-green-500" />,
      });
    }

    if (data.marketing_emails !== undefined) {
      formattedData.push({
        key: "Marketing Emails",
        value: data.marketing_emails ? "Enabled" : "Disabled",
        icon: <Mail size={16} className="text-purple-500" />,
      });
    }

    // Add timestamps
    if (data.created_at) {
      formattedData.push({
        key: "Member Since",
        value: new Date(data.created_at).toLocaleDateString(),
        icon: <Calendar size={16} className="text-amber-500" />,
      });
    }

    if (data.updated_at) {
      formattedData.push({
        key: "Last Updated",
        value: new Date(data.updated_at).toLocaleDateString(),
        icon: <Clock size={16} className="text-amber-500" />,
      });
    }

    return formattedData;
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .toUpperCase();
  };

  if (loading) {
    return <Skeleton className="h-[200px] w-full" />;
  }

  if (!user) {
    return null;
  }

  const metadata = user.user_metadata as UserMetadata;
  const email = user.email || metadata.email;
  const fullName = metadata.full_name;

  return (
    <Card className="w-full shadow-lg border-2 border-gray-200 bg-white">
      <CardHeader className="pb-4 sm:pb-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-6 w-full">
            <Avatar className="h-16 w-16 sm:h-20 sm:w-20 border-2 sm:border-4 border-gray-200 shadow-lg">
              <AvatarImage src={metadata.avatar_url} alt={fullName || "User"} />
              <AvatarFallback className="bg-gray-100 text-gray-700 text-base sm:text-xl font-bold">
                {fullName ? getInitials(fullName) : "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <CardTitle className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-800 truncate">
                {fullName || "User Profile"}
              </CardTitle>
              {email && (
                <CardDescription className="flex items-center gap-2 mt-1 sm:mt-2 text-xs sm:text-sm md:text-base">
                  <AtSign size={14} className="text-green-500 sm:w-4 sm:h-4" />
                  <span className="font-medium truncate">{email}</span>
                </CardDescription>
              )}
              <div className="flex flex-wrap gap-2 sm:gap-3 mt-2 sm:mt-3">
                <Badge
                  variant="outline"
                  className="bg-gray-100 text-gray-700 border-gray-200 px-2 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs"
                >
                  DNA Analysis User
                </Badge>
                {user.created_at && (
                  <Badge
                    variant="outline"
                    className="bg-gray-50 text-gray-600 px-2 py-0.5 sm:px-3 sm:py-1 text-[10px] sm:text-xs"
                  >
                    <span className="hidden xs:inline">Member since </span>
                    {new Date(user.created_at).toLocaleDateString()}
                  </Badge>
                )}
              </div>
            </div>
          </div>
          {user?.id && (
            <UserProfileSettings userId={user.id} onUpdate={refreshUserData} />
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-0">
        <Tabs
          defaultValue="overview"
          className="w-full"
          onValueChange={setActiveTab}
        >
          <TabsList className="grid w-full grid-cols-2 mb-4 sm:mb-6 h-10 sm:h-12 bg-gray-50">
            <TabsTrigger value="overview" className="font-medium text-xs sm:text-sm">
              Overview
            </TabsTrigger>
            <TabsTrigger value="details" className="font-medium text-xs sm:text-sm">
              Details
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4 sm:space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
              {formatUserData()
                .slice(0, 6)
                .map((item, index) => (
                  <div
                    key={index}
                    className="flex items-center gap-2 sm:gap-3 p-3 sm:p-4 rounded-xl bg-white border border-gray-200 hover:shadow-md transition-all duration-200 hover:scale-[1.02]"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] sm:text-xs text-gray-500 font-semibold uppercase tracking-wide">
                        {item.key}
                      </p>
                      <p className="font-semibold text-sm sm:text-base text-gray-800 mt-1 truncate">
                        {item.value}
                      </p>
                    </div>
                  </div>
                ))}
            </div>
            {formatUserData().length > 6 && (
              <div className="text-center pt-3 sm:pt-4">
                <p className="text-xs sm:text-sm text-gray-500">
                  {formatUserData().length - 6} more fields available in Details
                  tab
                </p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="details">
            <div className="bg-gray-50 rounded-xl p-3 sm:p-4 md:p-6 overflow-hidden border border-gray-200">
              <div className="flex items-center gap-2 mb-3 sm:mb-4">
                <Database size={14} className="text-gray-600 sm:w-4 sm:h-4" />
                <h4 className="font-semibold text-sm sm:text-base text-gray-800">
                  Complete Profile Data
                </h4>
              </div>
              <div className="bg-white rounded-lg p-2 sm:p-3 md:p-4 border border-gray-200">
                <pre className="text-[10px] sm:text-xs font-mono max-h-60 sm:max-h-80 overflow-auto text-gray-700">
                  {JSON.stringify(getFilteredUserData(), null, 2)}
                </pre>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
