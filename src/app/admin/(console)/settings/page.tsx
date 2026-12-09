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
        <>
          <AdminSettingsClient
            initialThresholdPaise={data.freeShippingThresholdPaise}
            initialShippingPaise={data.standardShippingPaise}
            initialWhatsappNumber={data.whatsappNumber}
            initialWhatsappEnabled={data.whatsappEnabled}
            initialWhatsappStoreNote={data.whatsappStoreNote}
          />

          <section className="rounded-[8px] border border-border bg-cream-light p-5">
            <h2 className="font-serif text-xl text-foreground mb-3">
              Recent Email Outbox Activity
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border text-muted uppercase">
                  <tr>
                    <th className="py-2 pr-3">Recipient</th>
                    <th className="py-2 pr-3">Template</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2 pr-3">Attempts</th>
                    <th className="py-2">Last Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.outboxRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-muted">
                        No email outbox records yet.
                      </td>
                    </tr>
                  ) : (
                    data.outboxRows.map((row) => (
                      <tr key={row.id}>
                        <td className="py-2 pr-3">{row.recipient_email}</td>
                        <td className="py-2 pr-3">{row.template_key}</td>
                        <td className="py-2 pr-3 capitalize">{row.status}</td>
                        <td className="py-2 pr-3">{row.attempts}</td>
                        <td className="py-2 text-muted truncate max-w-xs">
                          {row.last_error || "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
