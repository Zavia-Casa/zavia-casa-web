import Link from "next/link";
import { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/utils";

async function AdminOverviewContent() {
  await requireAdminPage();
  const admin = createAdminClient();

  const [
    { count: totalOrders },
    { count: pendingOrders },
    { count: shippedOrders },
    { count: lowStockCount },
    { count: pendingEmails },
    { data: paidOrders },
    { data: recentOrders },
  ] = await Promise.all([
    admin.from("orders").select("id", { count: "exact", head: true }),
    admin
      .from("orders")
      .select("id", { count: "exact", head: true })
      .in("order_status", ["pending", "confirmed", "processing"]),
    admin
      .from("orders")
      .select("id", { count: "exact", head: true })
      .eq("order_status", "shipped"),
    admin
      .from("product_variants")
      .select("id", { count: "exact", head: true })
      .lte("stock_quantity", 5)
      .eq("is_active", true),
    admin
      .from("email_outbox")
      .select("id", { count: "exact", head: true })
      .in("status", ["pending", "failed"]),
    admin
      .from("orders")
      .select("total_paise")
      .eq("payment_status", "paid")
      .limit(1000),
    admin
      .from("orders")
      .select(
        "id, order_number, customer_name, total_paise, order_status, payment_status, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  const paidRevenuePaise = (paidOrders ?? []).reduce(
    (sum, o) => sum + o.total_paise,
    0
  );

  const cards = [
    { label: "Paid Revenue", value: formatMoney(paidRevenuePaise, "INR") },
    { label: "Total Orders", value: String(totalOrders ?? 0) },
    { label: "Pending Fulfillment", value: String(pendingOrders ?? 0) },
    { label: "Shipped Orders", value: String(shippedOrders ?? 0) },
    { label: "Low-Stock Variants (≤5)", value: String(lowStockCount ?? 0) },
    { label: "Pending Outbox Emails", value: String(pendingEmails ?? 0) },
  ];

  return (
    <div className="space-y-8">
      <div className="border-b border-border pb-5">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Operations
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">
          Dashboard Overview
        </h1>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-[8px] border border-border bg-cream-light p-5"
          >
            <p className="text-xs text-muted">{card.label}</p>
            <p className="mt-2 font-serif text-2xl sm:text-3xl text-foreground">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <section className="rounded-[8px] border border-border bg-cream-light p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-serif text-xl text-foreground">Recent Orders</h2>
          <Link
            href="/admin/orders"
            className="text-xs font-medium text-chocolate underline underline-offset-4"
          >
            View All Orders
          </Link>
        </div>

        {!recentOrders || recentOrders.length === 0 ? (
          <p className="text-xs text-muted py-6 text-center">
            No orders recorded yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted uppercase">
                <tr>
                  <th className="py-2 pr-4">Order</th>
                  <th className="py-2 pr-4">Customer</th>
                  <th className="py-2 pr-4">Payment</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-2.5 pr-4 font-medium">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="text-chocolate underline underline-offset-2"
                      >
                        {order.order_number}
                      </Link>
                    </td>
                    <td className="py-2.5 pr-4">{order.customer_name}</td>
                    <td className="py-2.5 pr-4 capitalize">
                      {order.payment_status}
                    </td>
                    <td className="py-2.5 pr-4 capitalize">
                      {order.order_status}
                    </td>
                    <td className="py-2.5 text-right font-medium">
                      {formatMoney(order.total_paise, "INR")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

export default function AdminOverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-muted">Loading overview...</div>
      }
    >
      <AdminOverviewContent />
    </Suspense>
  );
}
