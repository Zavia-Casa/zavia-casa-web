"use client";

import { useQuery } from "@tanstack/react-query";
import { adminFetchers, adminQueryKeys } from "@/lib/admin/queries";
import { AdminTableSkeleton } from "@/components/admin/AdminSkeletons";

export default function AdminCustomersPage() {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: adminQueryKeys.customers(),
    queryFn: adminFetchers.customers,
  });

  return (
    <div className="space-y-6">
      {isLoading ? (
        <AdminTableSkeleton columns={4} rows={8} />
      ) : isError || !data ? (
        <div className="rounded-[8px] border border-border bg-cream-light p-6 text-center space-y-3">
          <p className="text-sm text-[#8A2C2C]">
            {error instanceof Error
              ? error.message
              : "Unable to load customers."}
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
        <div className="overflow-x-auto rounded-[8px] border border-border bg-cream-light">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-ivory/70 text-muted uppercase">
              <tr>
                <th className="p-3">Customer</th>
                <th className="p-3">Phone</th>
                <th className="p-3">Orders</th>
                <th className="p-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {data.customers.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-muted">
                    No registered customers yet.
                  </td>
                </tr>
              ) : (
                data.customers.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3 font-medium">
                      {p.full_name || "Customer"}
                    </td>
                    <td className="p-3 text-muted">{p.phone || "—"}</td>
                    <td className="p-3">{p.orderCount}</td>
                    <td className="p-3 text-muted">
                      {new Date(p.created_at).toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
