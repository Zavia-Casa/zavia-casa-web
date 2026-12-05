import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

/** Shimmering placeholder block. Size it with Tailwind classes. */
export function Skeleton({ className }: SkeletonProps) {
  return <div aria-hidden="true" className={cn("zc-skeleton rounded-[6px]", className)} />;
}

/** Placeholder matching ProductCard's layout. */
export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-[8px]">
      <Skeleton className="aspect-[4/4.6] w-full rounded-none" />
      <div className="space-y-2.5 p-3 sm:p-4">
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-2/5" />
      </div>
    </div>
  );
}

/** Grid of product card placeholders matching ProductGrid. */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** Placeholder matching CategorySection's heading and tiles. */
export function CategorySectionSkeleton() {
  return (
    <div className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8">
      <div className="mb-3.5 sm:mb-4">
        <Skeleton className="h-7 sm:h-8 w-44 sm:w-52" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex flex-col overflow-hidden rounded-[8px]">
            <Skeleton className="aspect-[1/1.05] w-full rounded-none" />
            <div className="flex justify-center px-2 py-3">
              <Skeleton className="h-3.5 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Generic page heading placeholder (title + subtitle). */
export function PageHeaderSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-9 w-64 max-w-full" />
      <Skeleton className="h-4 w-96 max-w-full" />
    </div>
  );
}

/** Shop / catalog: header + filter chips + product grid. */
export function CatalogSkeleton({ withHeader = true }: { withHeader?: boolean }) {
  return (
    <div>
      <LoadingLabel label="Loading products" />
      {withHeader && (
        <div className="pb-6">
          <PageHeaderSkeleton />
          <div className="mt-6 flex flex-wrap gap-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-24 rounded-full" />
            ))}
          </div>
        </div>
      )}
      <div className={withHeader ? "pt-8" : "pt-6"}>
        <ProductGridSkeleton />
      </div>
    </div>
  );
}

/** Collections listing: 2-column banner cards. */
export function CollectionsSkeleton() {
  return (
    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
      <LoadingLabel label="Loading collections" />
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex flex-col overflow-hidden rounded-[8px]">
          <Skeleton className="aspect-[16/10] w-full rounded-none" />
          <div className="space-y-2.5 p-5 sm:p-6">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Single collection: hero banner + product grid. */
export function CollectionDetailSkeleton() {
  return (
    <div>
      <LoadingLabel label="Loading collection" />
      <Skeleton className="h-[200px] sm:h-[250px] w-full rounded-[8px] mb-8 sm:mb-10" />
      <ProductGridSkeleton />
    </div>
  );
}

/** Product detail: gallery + info column. */
export function ProductDetailSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-14">
      <LoadingLabel label="Loading product" />
      <div className="space-y-3">
        <Skeleton className="aspect-[4/5] w-full rounded-[8px]" />
        <div className="grid grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="aspect-square w-full" />
          ))}
        </div>
      </div>
      <div className="space-y-5">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-10 w-4/5" />
        <Skeleton className="h-6 w-32" />
        <div className="space-y-2 pt-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-3/4" />
        </div>
        <div className="flex gap-2 pt-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-12" />
          ))}
        </div>
        <Skeleton className="h-12 w-full mt-4" />
      </div>
    </div>
  );
}

/** Generic content page: heading + a few content blocks. */
export function ContentSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div className="space-y-8">
      <LoadingLabel label={label} />
      <PageHeaderSkeleton />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Skeleton className="h-28 w-full rounded-[8px]" />
          <Skeleton className="h-28 w-full rounded-[8px]" />
          <Skeleton className="h-28 w-full rounded-[8px]" />
        </div>
        <Skeleton className="h-64 w-full rounded-[8px]" />
      </div>
    </div>
  );
}

/** Cart page: line items + summary. */
export function CartSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 py-8">
      <LoadingLabel label="Loading your shopping bag" />
      <div className="lg:col-span-2 space-y-5">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="h-28 w-24 shrink-0" />
            <div className="flex-1 space-y-2.5 py-1">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-3.5 w-1/3" />
              <Skeleton className="h-8 w-28 mt-3" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-[8px]" />
    </div>
  );
}

/** Screen-reader announcement for loading states. */
export function LoadingLabel({ label = "Loading" }: { label?: string }) {
  return (
    <span role="status" className="sr-only">
      {label}…
    </span>
  );
}
