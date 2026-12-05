import { CatalogSkeleton } from "@/components/ui/Skeleton";

/** Shown instantly while a storefront route is loading on navigation. */
export default function StorefrontLoading() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <CatalogSkeleton />
    </div>
  );
}

