"use client";

import { useQuery } from "@tanstack/react-query";
import { adminFetchers, adminQueryKeys } from "@/lib/admin/queries";
import { AdminBannersClient } from "@/components/admin/AdminBannersClient";
import { AdminPromoBannersClient } from "@/components/admin/AdminPromoBannersClient";
import { AdminBannersSkeleton } from "@/components/admin/AdminSkeletons";

export default function AdminBannersPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: adminQueryKeys.banners(),
    queryFn: adminFetchers.banners,
  });

  return (
    <div className="space-y-8">
      {isLoading ? (
        <AdminBannersSkeleton />
      ) : isError || !data ? (
        <div className="rounded-[8px] border border-border bg-cream-light p-6 text-center space-y-3">
          <p className="text-sm text-[#8A2C2C]">
            {error instanceof Error ? error.message : "Unable to load banners."}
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
        <>
          <AdminBannersClient initialBanners={data.banners} />
          <AdminPromoBannersClient
            initialPromoBanners={data.promoBanners?.dual ?? []}
          />
        </>
      )}
    </div>
  );
}
