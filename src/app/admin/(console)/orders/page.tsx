import Link from "next/link";
import { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { AdminOrdersTable } from "@/components/admin/AdminOrdersTable";
import type { OrderStatus } from "@/types/database";

const VALID_STATUSES: readonly OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
  "reconciliation_required",
];

function parseOrderStatus(value?: string): OrderStatus | null {
  if (!value) return null;
  return (VALID_STATUSES as readonly string[]).includes(value)
    ? (value as OrderStatus)
    : null;
}

async function AdminOrdersContent({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    from?: string;
    to?: string;
    page?: string;
  }>;
}) {
  await requireAdminPage();
  const params = await searchParams;
  const q = params.q?.trim() || "";
  const statusFilter = parseOrderStatus(params.status?.trim());
  const status = statusFilter ?? "all";
  const fromDate = params.from?.trim() || "";
  const toDate = params.to?.trim() || "";
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const pageSize = 20;

  const admin = createAdminClient();
  let query = admin
    .from("orders")
    .select(
      "id, order_number, customer_name, created_at, total_paise, payment_status, order_status, courier_name, tracking_id",
      { count: "exact" }
    )
    .order("created_at", { ascending: false });

  if (statusFilter) {
    query = query.eq("order_status", statusFilter);
  }
  if (q) {
    const safe = q.replace(/[%_,]/g, " ").slice(0, 60);
    query = query.or(
      `order_number.ilike.%${safe}%,customer_name.ilike.%${safe}%,tracking_id.ilike.%${safe}%`
    );
  }
  if (fromDate) {
    query = query.gte("created_at", `${fromDate}T00:00:00Z`);
  }
  if (toDate) {
    query = query.lte("created_at", `${toDate}T23:59:59Z`);
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data: orders, count } = await query;
  const total = count ?? 0;
  const hasMore = from + (orders?.length ?? 0) < total;

  return (
    <>
      <form
        method="GET"
        action="/admin/orders"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 rounded-[8px] border border-border bg-cream-light p-4"
      >
        <input
          name="q"
          type="search"
          defaultValue={q}
          placeholder="Search order #, customer, tracking..."
          className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground focus:border-chocolate focus:outline-none"
        />
        <select
          name="status"
          defaultValue={status}
          className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground focus:border-chocolate focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
          <option value="reconciliation_required">Reconciliation Required</option>
        </select>
        <input
          name="from"
          type="date"
          defaultValue={fromDate}
          aria-label="From date"
          className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground focus:border-chocolate focus:outline-none"
        />
        <input
          name="to"
          type="date"
          defaultValue={toDate}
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

      <AdminOrdersTable orders={orders ?? []} />

      {(page > 1 || hasMore) && (
        <div className="flex items-center justify-center gap-3 pt-2">
          {page > 1 && (
            <Link
              href={`/admin/orders?page=${page - 1}&status=${status}&q=${encodeURIComponent(q)}&from=${fromDate}&to=${toDate}`}
              className="rounded-[5px] border border-border-strong px-4 py-1.5 text-xs"
            >
              Previous
            </Link>
          )}
          <span className="text-xs text-muted">
            Page {page} of {Math.max(1, Math.ceil(total / pageSize))}
          </span>
          {hasMore && (
            <Link
              href={`/admin/orders?page=${page + 1}&status=${status}&q=${encodeURIComponent(q)}&from=${fromDate}&to=${toDate}`}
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

export default function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    status?: string;
    from?: string;
    to?: string;
    page?: string;
  }>;
}) {
  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Fulfillment
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">Orders</h1>
      </div>

      <Suspense
        fallback={
          <div className="py-12 text-sm text-muted">Loading orders...</div>
        }
      >
        <AdminOrdersContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
