"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowUpCircleIcon,
  BarChartIcon,
  CameraIcon,
  ClipboardListIcon,
  DatabaseIcon,
  FileCodeIcon,
  FileIcon,
  FileTextIcon,
  FolderIcon,
  HelpCircleIcon,
  LayoutDashboardIcon,
  ListIcon,
  MessageCircleIcon,
  PlayIcon,
  SearchIcon,
  SettingsIcon,
  UsersIcon,
  FlaskConicalIcon,
  GitCompareIcon,
  BookOpenIcon,
  MoreHorizontalIcon,
  Dna,
  Pill,
} from "lucide-react"

import { NavDocuments } from "@/components/nav-documents"
import { NavMain } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const data = {
  user: {
    name: "User",
    email: "user@example.com",
    avatar: "/avatars/default.jpg",
  },
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: LayoutDashboardIcon,
    },
    {
      title: "DNA Results",
      url: "/dashboard/results",
      icon: FileTextIcon,
    },
    {
      title: "Chat with DNA",
      url: "/dashboard/chat",
      icon: MessageCircleIcon,
    },
    {
      title: "Genetic Map",
      url: "/dashboard/map",
      icon: DatabaseIcon,
    },
    {
      title: "RNA Analysis",
      url: "/dashboard/rna",
      icon: Dna,
    },
    {
      title: "Pharmacogenomics",
      url: "/dashboard/pharmacogenomics",
      icon: Pill,
    },
    {
      title: "Analytics",
      url: "/dashboard/analytics",
      icon: BarChartIcon,
    },
    {
      title: "Playground",
      url: "/dashboard/dna-playground",
      icon: FlaskConicalIcon,
    },
    {
      title: "Settings",
      url: "/dashboard/settings",
      icon: SettingsIcon,
    },
  ],
  moreItems: [
    {
      title: "Experiments",
      url: "/dashboard/experiments",
      icon: FlaskConicalIcon,
    },
    {
      title: "Comparison",
      url: "/dashboard/comparison",
      icon: GitCompareIcon,
    },
    {
      title: "Templates",
      url: "/dashboard/templates",
      icon: BookOpenIcon,
    },
  ],
  navClouds: [
    {
      title: "Health Insights",
      icon: FileTextIcon,
      isActive: true,
      url: "/dashboard/results",
      items: [
        {
          title: "Health Analysis",
          url: "/dashboard/results#health",
        },
        {
          title: "Fitness Recommendations",
          url: "/dashboard/results#fitness",
        },
        {
          title: "Nutrition Advice",
          url: "/dashboard/results#nutrition",
        },
      ],
    },
    {
      title: "Genetic Analysis",
      icon: DatabaseIcon,
      url: "/dashboard/map",
      items: [
        {
          title: "Chromosome View",
          url: "/dashboard/map#chromosome-view",
        },
        {
          title: "Animated DNA",
          url: "/dashboard/map#animated-view",
        },
      ],
    },
  ],
  navSecondary: [
    {
      title: "Settings",
      url: "#",
      icon: SettingsIcon,
    },
    {
      title: "Get Help",
      url: "#",
      icon: HelpCircleIcon,
    },
    {
      title: "Search",
      url: "#",
      icon: SearchIcon,
    },
  ],
  documents: [
    {
      name: "Profile",
      url: "/dashboard/profile",
      icon: UsersIcon,
    },
    {
      name: "Reports",
      url: "/dashboard/results",
      icon: ClipboardListIcon,
    },
    {
      name: "Help",
      url: "/help",
      icon: HelpCircleIcon,
    },
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1 sm:data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <Link href="/dashboard">
                <ArrowUpCircleIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                <span className="text-sm sm:text-base font-semibold">4-DNA</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} moreItems={data.moreItems} />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  )
}
