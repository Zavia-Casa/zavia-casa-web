"use client";

import { useQuery } from "@tanstack/react-query";
import { adminFetchers, adminQueryKeys } from "@/lib/admin/queries";
import { AdminSizesClient } from "@/components/admin/AdminSizesClient";
import { AdminTableSkeleton } from "@/components/admin/AdminSkeletons";

export default function AdminSizesPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: adminQueryKeys.sizes(),
    queryFn: adminFetchers.sizes,
  });

  return (
    <div className="space-y-6">
      {isLoading ? (
        <AdminTableSkeleton columns={4} rows={6} />
      ) : isError || !data ? (
        <div className="rounded-[8px] border border-border bg-cream-light p-6 text-center space-y-3">
          <p className="text-sm text-[#8A2C2C]">
            {error instanceof Error ? error.message : "Unable to load sizes."}
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light"
          >
            Retry
          </button>
        </div>
      ) : (
        <AdminSizesClient
          sizes={data.sizes}
          initialDefaultSizeChart={data.defaultSizeChart}
        />
      )}
    </div>
  );
}

