import { Skeleton } from "@/components/ui/Skeleton";

export function AdminShellSkeleton() {
  return (
    <div className="zc-admin min-h-screen flex flex-col lg:flex-row bg-background text-foreground">
      <aside className="hidden lg:block w-60 shrink-0 border-r border-border bg-cream-light min-h-screen">
        <div className="h-20 border-b border-border flex items-center justify-center">
          <Skeleton className="h-10 w-28" />
        </div>
        <div className="p-4 space-y-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton className="h-8 w-full rounded-[5px]" />
              <Skeleton className="h-8 w-full rounded-[5px]" />
            </div>
          ))}
        </div>
      </aside>
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="h-20 border-b border-border bg-cream-light px-6 flex items-center justify-between">
          <div className="space-y-2">
            <Skeleton className="h-2.5 w-16" />
            <Skeleton className="h-6 w-36" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-8 w-24 rounded-[5px]" />
            <Skeleton className="h-8 w-40 rounded-full" />
          </div>
        </div>
        <div className="p-6 lg:p-8 space-y-6">
          <AdminOverviewSkeleton />
        </div>
      </div>
    </div>
  );
}

export function AdminOverviewSkeleton() {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="rounded-[8px] border border-border bg-cream-light p-5 space-y-3"
          >
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-8 w-24" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {Array.from({ length: 2 }).map((_, colIdx) => (
          <div
            key={colIdx}
            className="rounded-[8px] border border-border bg-cream-light p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <Skeleton className="h-6 w-36" />
              <Skeleton className="h-4 w-20" />
            </div>
            <div className="divide-y divide-border">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="py-3 flex items-center justify-between gap-4"
                >
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-44" />
                  </div>
                  <div className="space-y-2 text-right">
                    <Skeleton className="h-4 w-20 ml-auto" />
                    <Skeleton className="h-3 w-24 ml-auto" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminTableSkeleton({
  columns = 5,
  rows = 6,
  showFilterBar = false,
}: {
  columns?: number;
  rows?: number;
  showFilterBar?: boolean;
}) {
  return (
    <div className="space-y-4">
      {showFilterBar && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 rounded-[8px] border border-border bg-cream-light p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-full rounded-[5px]" />
          ))}
        </div>
      )}

      <div className="overflow-hidden rounded-[8px] border border-border bg-cream-light">
        <div className="border-b border-border bg-ivory/70 px-4 py-3 flex items-center gap-4">
          {Array.from({ length: columns }).map((_, i) => (
            <Skeleton key={i} className="h-3 flex-1 max-w-[140px]" />
          ))}
        </div>
        <div className="divide-y divide-border">
          {Array.from({ length: rows }).map((_, rowIdx) => (
            <div
              key={rowIdx}
              className="px-4 py-3.5 flex items-center justify-between gap-4"
            >
              {Array.from({ length: columns }).map((_, colIdx) => (
                <Skeleton
                  key={colIdx}
                  className={
                    colIdx === 0 ? "h-4 flex-[1.5]" : "h-4 flex-1"
                  }
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminProductsSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="rounded-[8px] border border-border bg-cream-light p-4 space-y-2.5"
          >
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-16" />
          </div>
        ))}
      </div>
      <AdminTableSkeleton columns={6} rows={6} showFilterBar />
    </div>
  );
}

export function AdminBannersSkeleton() {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between rounded-[8px] border border-border bg-cream-light p-4">
        <div className="space-y-2">
          <Skeleton className="h-5 w-52" />
          <Skeleton className="h-3 w-72" />
        </div>
        <Skeleton className="h-9 w-28 rounded-[5px]" />
      </div>
      <div className="divide-y divide-border rounded-[8px] border border-border bg-cream-light">
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <Skeleton className="h-14 w-24 rounded-[6px]" />
              <div className="space-y-2">
                <Skeleton className="h-3 w-14" />
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-3 w-64" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-8 w-16 rounded-[5px]" />
              <Skeleton className="h-8 w-8 rounded-[5px]" />
              <Skeleton className="h-8 w-8 rounded-[5px]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminSettingsSkeleton() {
  return (
    <div className="space-y-6">
      {Array.from({ length: 2 }).map((_, i) => (
        <div
          key={i}
          className="rounded-[8px] border border-border bg-cream-light p-5 space-y-4"
        >
          <Skeleton className="h-6 w-48" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-9 w-full rounded-[5px]" />
            <Skeleton className="h-9 w-full rounded-[5px]" />
          </div>
          <Skeleton className="h-9 w-36 rounded-[5px]" />
        </div>
      ))}
    </div>
  );
}

