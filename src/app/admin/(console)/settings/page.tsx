"use client";

import { useQuery } from "@tanstack/react-query";
import { adminFetchers, adminQueryKeys } from "@/lib/admin/queries";
import { AdminSettingsClient } from "@/components/admin/AdminSettingsClient";
import { AdminSettingsSkeleton } from "@/components/admin/AdminSkeletons";

export default function AdminSettingsPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: adminQueryKeys.settings(),
    queryFn: adminFetchers.settings,
  });

  return (
    <div className="space-y-6">
      {isLoading ? (
        <AdminSettingsSkeleton />
      ) : isError || !data ? (
        <div className="rounded-[8px] border border-border bg-cream-light p-6 text-center space-y-3">
          <p className="text-sm text-[#8A2C2C]">
            {error instanceof Error
              ? error.message
              : "Unable to load settings."}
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
        <AdminSettingsClient
          initialThresholdPaise={data.freeShippingThresholdPaise}
          initialShippingPaise={data.standardShippingPaise}
          initialWhatsappNumber={data.whatsappNumber}
          initialWhatsappEnabled={data.whatsappEnabled}
          initialWhatsappStoreNote={data.whatsappStoreNote}
          initialBusinessDetails={data.businessDetails}
        />
      )}
    </div>
  );
}
