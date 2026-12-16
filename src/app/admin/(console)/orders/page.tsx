"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { adminFetchers, adminQueryKeys } from "@/lib/admin/queries";
import { AdminOrdersTable } from "@/components/admin/AdminOrdersTable";
import { AdminTableSkeleton } from "@/components/admin/AdminSkeletons";

const STATUS_TABS = [
  { value: "all", label: "All Orders" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "processing", label: "Processing" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
] as const;

function AdminOrdersContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = searchParams.get("q")?.trim() || "";
  const status = searchParams.get("status")?.trim() || "all";
  const channel = searchParams.get("channel")?.trim() || "all";
  const fromDate = searchParams.get("from")?.trim() || "";
  const toDate = searchParams.get("to")?.trim() || "";
  const page = Math.max(
    1,
    Number.parseInt(searchParams.get("page") ?? "1", 10) || 1
  );

  const [qInput, setQInput] = useState(q);
  const [statusInput, setStatusInput] = useState(status);
  const [channelInput, setChannelInput] = useState(channel);
  const [fromInput, setFromInput] = useState(fromDate);
  const [toInput, setToInput] = useState(toDate);

  const filters = { q, status, channel, from: fromDate, to: toDate, page };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: adminQueryKeys.orders(filters),
    queryFn: () => adminFetchers.orders(filters),
    placeholderData: keepPreviousData,
  });

  function handleApplyFilters(e: React.FormEvent) {
    e.preventDefault();
    const sp = new URLSearchParams();
    if (qInput.trim()) sp.set("q", qInput.trim());
    if (statusInput && statusInput !== "all") sp.set("status", statusInput);
    if (channelInput && channelInput !== "all") sp.set("channel", channelInput);
    if (fromInput) sp.set("from", fromInput);
    if (toInput) sp.set("to", toInput);
    const qs = sp.toString();
    router.push(qs ? `/admin/orders?${qs}` : "/admin/orders");
  }

  function handleTabClick(value: string) {
    const sp = new URLSearchParams();
    if (qInput.trim()) sp.set("q", qInput.trim());
    if (value !== "all") sp.set("status", value);
    if (channelInput !== "all") sp.set("channel", channelInput);
    if (fromInput) sp.set("from", fromInput);
    if (toInput) sp.set("to", toInput);
    setStatusInput(value);
    const qs = sp.toString();
    router.push(qs ? `/admin/orders?${qs}` : "/admin/orders");
  }

  if (isLoading && !data) {
    return <AdminTableSkeleton columns={7} rows={8} showFilterBar />;
  }

  if (isError || !data) {
    return (
      <div className="rounded-[8px] border border-border bg-cream-light p-6 text-center space-y-3">
        <p className="text-sm text-[#8A2C2C]">
          {error instanceof Error ? error.message : "Unable to load orders."}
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
    <>
      <div className="rounded-[10px] border border-border bg-cream-light p-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {STATUS_TABS.map((tab) => {
            const count = data.statusCounts?.[tab.value] ?? 0;
            const active = status === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => handleTabClick(tab.value)}
                className={`shrink-0 inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-chocolate text-cream-light"
                    : "bg-white text-foreground ring-1 ring-border hover:ring-chocolate"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10.5px] ${
                    active ? "bg-white/20" : "bg-ivory text-muted-brown"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <form
        onSubmit={handleApplyFilters}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 rounded-[8px] border border-border bg-cream-light p-4"
      >
        <input
          name="q"
          type="search"
          value={qInput}
          onChange={(e) => setQInput(e.target.value)}
          placeholder="Search order #, customer, phone, tracking..."
          className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground focus:border-chocolate focus:outline-none"
        />
        <select
          name="channel"
          value={channelInput}
          onChange={(e) => setChannelInput(e.target.value)}
          aria-label="Filter by channel"
          className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground focus:border-chocolate focus:outline-none"
        >
          <option value="all">All Channels</option>
          <option value="whatsapp">WhatsApp Orders</option>
        </select>
        <select
          name="status"
          value={statusInput}
          onChange={(e) => setStatusInput(e.target.value)}
          aria-label="Filter by order status"
          className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground focus:border-chocolate focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
          <option value="reconciliation_required">
            Reconciliation Required
          </option>
        </select>
        <input
          name="from"
          type="date"
          value={fromInput}
          onChange={(e) => setFromInput(e.target.value)}
          aria-label="From date"
          className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground focus:border-chocolate focus:outline-none"
        />
        <input
          name="to"
          type="date"
          value={toInput}
          onChange={(e) => setToInput(e.target.value)}
          aria-label="To date"
          className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground focus:border-chocolate focus:outline-none"
        />
        <button
          type="submit"
          className="rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso"
        >
          Apply Filters
        </button>
      </form>

      <AdminOrdersTable orders={data.orders} />

      {(data.page > 1 || data.hasMore) && (
        <div className="flex items-center justify-center gap-3 pt-2">
          {data.page > 1 && (
            <Link
              href={`/admin/orders?page=${data.page - 1}&status=${status}&channel=${channel}&q=${encodeURIComponent(q)}&from=${fromDate}&to=${toDate}`}
              className="rounded-[5px] border border-border-strong px-4 py-1.5 text-xs"
            >
              Previous
            </Link>
          )}
          <span className="text-xs text-muted">
            Page {data.page} of{" "}
            {Math.max(1, Math.ceil(data.total / data.pageSize))}
          </span>
          {data.hasMore && (
            <Link
              href={`/admin/orders?page=${data.page + 1}&status=${status}&channel=${channel}&q=${encodeURIComponent(q)}&from=${fromDate}&to=${toDate}`}
              className="rounded-[5px] border border-border-strong px-4 py-1.5 text-xs"
            >
              Next
            </Link>
          )}
        </div>
      )}
    </>
  );
}

export default function AdminOrdersPage() {
  return (
    <div className="space-y-6">
      <Suspense
        fallback={<AdminTableSkeleton columns={7} rows={8} showFilterBar />}
      >
        <AdminOrdersContent />
      </Suspense>
    </div>
  );
}
