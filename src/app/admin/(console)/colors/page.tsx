"use client";

import { useQuery } from "@tanstack/react-query";
import { adminFetchers, adminQueryKeys } from "@/lib/admin/queries";
import { AdminColorsClient } from "@/components/admin/AdminColorsClient";
import { AdminTableSkeleton } from "@/components/admin/AdminSkeletons";

export default function AdminColorsPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: adminQueryKeys.colors(),
    queryFn: adminFetchers.colors,
  });

  return (
    <div className="space-y-6">
      {isLoading ? (
        <AdminTableSkeleton columns={5} rows={6} />
      ) : isError || !data ? (
        <div className="rounded-[8px] border border-border bg-cream-light p-6 text-center space-y-3">
          <p className="text-sm text-[#8A2C2C]">
            {error instanceof Error ? error.message : "Unable to load colors."}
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
        <AdminColorsClient colors={data.colors} />
      )}
    </div>
  );
}

