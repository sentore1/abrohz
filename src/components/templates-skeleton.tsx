import { Skeleton } from "@/components/ui/skeleton"

export function TemplatesSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <Skeleton className="h-8 w-40" />
        <div className="flex gap-2">
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-9 w-32" />
        </div>
      </div>
      {[...Array(3)].map((_, i) => (
        <div key={i} className="space-y-3">
          <Skeleton className="h-8 w-48" />
          <div className="space-y-1">
            {[...Array(4)].map((_, j) => (
              <Skeleton key={j} className="h-16" />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
