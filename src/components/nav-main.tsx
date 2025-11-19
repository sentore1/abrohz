"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { DnaIcon, PlusCircleIcon, MoreHorizontalIcon, ChevronDownIcon, ChevronRightIcon, Lock, type LucideIcon } from "lucide-react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { hasFeatureAccess } from "@/utils/feature-access"

const FEATURE_MAP: Record<string, string> = {
  '/dashboard': 'dashboard',
  '/dashboard/results': 'dna_results',
  '/dashboard/map': 'genetic_map',
  '/dashboard/analytics': 'analytics',
  '/dashboard/dna-playground': 'playground',
  '/dashboard/settings': 'settings',
  '/dashboard/experiments': 'experiments',
  '/dashboard/comparison': 'comparison',
  '/dashboard/templates': 'templates',
};

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"
import DnaUpload from "@/components/dna-upload"

export function NavMain({
  items,
  moreItems,
}: {
  items: {
    title: string
    url: string
    icon?: LucideIcon
  }[]
  moreItems?: {
    title: string
    url: string
    icon?: LucideIcon
  }[]
}) {
  const [isMoreOpen, setIsMoreOpen] = useState(false)
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false)
  const [planName, setPlanName] = useState<string>('')
  const router = useRouter()
  const supabase = createClient()
  
  useEffect(() => {
    const fetchPlan = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      
      const { data: subscription } = await supabase
        .from('subscriptions')
        .select('plan_name')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .single();
      
      setPlanName(subscription?.plan_name || '');
    };
    fetchPlan();
  }, [supabase]);
  
  const handleUploadSuccess = () => {
    setUploadDialogOpen(false)
  }
  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2">
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center gap-2">
            <SidebarMenuButton
              tooltip="New Analysis"
              className="min-w-8 bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
              onClick={() => setUploadDialogOpen(true)}
            >
              <PlusCircleIcon />
              <span>New Analysis</span>
            </SidebarMenuButton>
            <Button
              size="icon"
              className="h-9 w-9 shrink-0 group-data-[collapsible=icon]:opacity-0"
              variant="outline"
              onClick={() => router.push('/dashboard/map')}
            >
              <DnaIcon />
              <span className="sr-only">DNA Map</span>
            </Button>
          </SidebarMenuItem>
        </SidebarMenu>
        
        {uploadDialogOpen && (
          <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <DnaIcon className="h-5 w-5" />
                  New DNA Analysis
                </DialogTitle>
              </DialogHeader>
              <DnaUpload onUploadSuccess={handleUploadSuccess} />
            </DialogContent>
          </Dialog>
        )}
        <SidebarMenu>
          {items.map((item) => {
            const requiredFeature = FEATURE_MAP[item.url];
            const hasAccess = !requiredFeature || hasFeatureAccess(planName, requiredFeature as any);
            
            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton 
                  tooltip={hasAccess ? item.title : `${item.title} (Upgrade)`} 
                  asChild={hasAccess}
                  onClick={!hasAccess ? () => router.push('/pricing') : undefined}
                  className={!hasAccess ? 'opacity-60 cursor-pointer' : ''}
                >
                  {hasAccess ? (
                    <Link href={item.url}>
                      {item.icon && <item.icon />}
                      <span>{item.title}</span>
                    </Link>
                  ) : (
                    <>
                      {item.icon && <item.icon />}
                      <span>{item.title}</span>
                      <Lock className="ml-auto h-3 w-3" />
                    </>
                  )}
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
          {moreItems && moreItems.length > 0 && (
            <>
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={() => setIsMoreOpen(!isMoreOpen)}
                  className="cursor-pointer"
                >
                  <MoreHorizontalIcon />
                  <span>More</span>
                  {isMoreOpen ? <ChevronDownIcon className="ml-auto h-4 w-4" /> : <ChevronRightIcon className="ml-auto h-4 w-4" />}
                </SidebarMenuButton>
              </SidebarMenuItem>
              {isMoreOpen && moreItems.map((item) => {
                const requiredFeature = FEATURE_MAP[item.url];
                const hasAccess = !requiredFeature || hasFeatureAccess(planName, requiredFeature as any);
                
                return (
                  <SidebarMenuItem key={item.title} className="ml-4">
                    <SidebarMenuButton 
                      tooltip={hasAccess ? item.title : `${item.title} (Enterprise)`} 
                      asChild={hasAccess}
                      onClick={!hasAccess ? () => router.push('/pricing') : undefined}
                      className={!hasAccess ? 'opacity-60 cursor-pointer' : ''}
                    >
                      {hasAccess ? (
                        <Link href={item.url}>
                          {item.icon && <item.icon />}
                          <span>{item.title}</span>
                        </Link>
                      ) : (
                        <>
                          {item.icon && <item.icon />}
                          <span>{item.title}</span>
                          <Lock className="ml-auto h-3 w-3" />
                        </>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </>
          )}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  )
}
