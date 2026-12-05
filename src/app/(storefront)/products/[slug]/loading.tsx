import { ProductDetailSkeleton } from "@/components/ui/Skeleton";

export default function ProductLoading() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="mb-6 h-4" />
      <ProductDetailSkeleton />
    </div>
  );
}

