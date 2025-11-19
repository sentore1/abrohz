import { Skeleton } from "@/components/ui/skeleton"

export function MapSkeleton() {
  return (
    <div className="space-y-8">
      {/* Stats Bar */}
      <div className="border rounded-lg p-4">
        <Skeleton className="h-5 w-40 mb-3" />
        <div className="flex gap-3">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-16 w-32" />
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-9 w-28" />
        ))}
      </div>

      {/* Main Content */}
      <div className="space-y-6">
        <Skeleton className="h-[400px] w-full rounded-lg" />
        <Skeleton className="h-32 w-full" />
      </div>
    </div>
  )
}
