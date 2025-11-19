import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { NotificationsDropdown } from "./notifications-dropdown"

export function SiteHeader() {
  return (
    <header className="group-has-data-[collapsible=icon]/sidebar-wrapper:h-10 sm:group-has-data-[collapsible=icon]/sidebar-wrapper:h-12 flex h-10 sm:h-12 shrink-0 items-center gap-1 sm:gap-2 border-b transition-[width,height] ease-linear">
      <div className="flex w-full items-center gap-1 px-2 sm:px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-0.5 sm:-ml-1 flex items-center justify-start" />
        <Separator
          orientation="vertical"
          className="mx-1 sm:mx-2 data-[orientation=vertical]:h-3 sm:data-[orientation=vertical]:h-4"
        />
        <h1 className="text-xs sm:text-sm md:text-base font-medium truncate">DNA Analysis Dashboard</h1>
        <div className="ml-auto flex items-center">
          <NotificationsDropdown />
        </div>
      </div>
    </header>
  )
}
