"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminFetchers, adminQueryKeys } from "@/lib/admin/queries";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";
import { AdminProductsSkeleton } from "@/components/admin/AdminSkeletons";

export type AdminProductSort =
  | "newest"
  | "oldest"
  | "price_asc"
  | "price_desc"
  | "name_asc";

function AdminProductsContent() {
  const searchParams = useSearchParams();

  const filters = {
    q: searchParams.get("q")?.trim() || "",
    category: searchParams.get("category")?.trim() || "all",
    status: searchParams.get("status")?.trim() || "all",
    stock: searchParams.get("stock")?.trim() || "all",
    sort: searchParams.get("sort")?.trim() || "newest",
    page: Math.max(
      1,
      Number.parseInt(searchParams.get("page") ?? "1", 10) || 1
    ),
  };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: adminQueryKeys.products(filters),
    queryFn: () => adminFetchers.products(filters),
    placeholderData: keepPreviousData,
  });

  if (isLoading && !data) {
    return <AdminProductsSkeleton />;
  }

  if (isError || !data) {
    return (
      <div className="rounded-[8px] border border-border bg-cream-light p-6 text-center space-y-3">
        <p className="text-sm text-[#8A2C2C]">
          {error instanceof Error ? error.message : "Unable to load products."}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <AdminProductsClient
      products={data.products}
      categories={data.categories}
      sizes={data.sizes}
      colors={data.colors}
      defaultSizeChart={data.defaultSizeChart}
      summary={data.summary}
      pagination={data.pagination}
      filters={data.filters}
    />
  );
}

export default function AdminProductsPage() {
  return (
    <Suspense fallback={<AdminProductsSkeleton />}>
      <AdminProductsContent />
    </Suspense>
  );
}
