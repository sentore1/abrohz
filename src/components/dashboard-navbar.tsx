"use client";

import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import { Button } from "./ui/button";
import { UserCircle, Home, Dna, BarChart, Settings } from "lucide-react";
import { NotificationsDropdown } from "./notifications-dropdown";
import { CommandPalette } from "./command-palette";
import { useRouter, usePathname } from "next/navigation";

export default function DashboardNavbar() {
  const supabase = createClient();
  const router = useRouter();
  const pathname = usePathname();

  return (
    <nav className="w-full border-b border-gray-200 bg-white py-4">
      <div className="container mx-auto px-4 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Link href="/" prefetch className="flex items-center gap-2">
            <Dna className="h-6 w-6 text-blue-600" />
            <span className="text-xl font-bold">GenomeInsights</span>
          </Link>
        </div>

        <div className="hidden md:flex items-center space-x-6">
          <Link
            href="/dashboard"
            className={`flex items-center gap-1.5 px-3 py-2 rounded-md transition-colors ${pathname === "/dashboard" ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:text-blue-600"}`}
          >
            <Home className="h-4 w-4" />
            <span>Dashboard</span>
          </Link>
          <Link
            href="/dashboard/results"
            className={`flex items-center gap-1.5 px-3 py-2 rounded-md transition-colors ${pathname === "/dashboard/results" ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:text-blue-600"}`}
          >
            <BarChart className="h-4 w-4" />
            <span>Results</span>
          </Link>
          <Link
            href="/dashboard/map"
            className={`flex items-center gap-1.5 px-3 py-2 rounded-md transition-colors ${pathname === "/dashboard/map" ? "bg-blue-50 text-blue-700" : "text-gray-600 hover:text-blue-600"}`}
          >
            <Dna className="h-4 w-4" />
            <span>Map</span>
          </Link>
        </div>

        <div className="flex gap-4 items-center">
          <CommandPalette />
          <NotificationsDropdown />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon">
                <UserCircle className="h-6 w-6" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href="/dashboard">Dashboard</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/results">DNA Results</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/map">DNA Map</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings">Account Settings</Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  supabase.auth
                    .signOut()
                    .then(() => {
                      router.push("/");
                    })
                    .catch((error) => {
                      console.error("Error signing out:", error);
                    });
                }}
              >
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </nav>
  );
}
