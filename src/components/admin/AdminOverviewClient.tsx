"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Mail, MessageCircle } from "lucide-react";
import {
  adminFetchers,
  adminQueryKeys,
  type AdminOverviewData,
} from "@/lib/admin/queries";
import { AdminOverviewSkeleton } from "@/components/admin/AdminSkeletons";
import { formatMoney } from "@/lib/utils";

export function AdminOverviewClient({
  initialData,
}: {
  initialData?: AdminOverviewData;
}) {
  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: adminQueryKeys.overview(),
    queryFn: adminFetchers.overview,
    initialData,
  });

  return (
    <div className="space-y-8">
      {isLoading ? (
        <AdminOverviewSkeleton />
      ) : isError || !data ? (
        <div className="rounded-[8px] border border-border bg-cream-light p-6 text-center space-y-3">
          <p className="text-sm text-[#8A2C2C]">
            {error instanceof Error
              ? error.message
              : "Unable to load dashboard overview."}
          </p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {[
              {
                label: "Paid Revenue",
                value: formatMoney(data.paidRevenuePaise, "INR"),
              },
              { label: "Total Orders", value: String(data.totalOrders) },
              {
                label: "WhatsApp Orders",
                value: String(data.whatsappOrders),
              },
              {
                label: "Pending Fulfillment",
                value: String(data.pendingOrders),
              },
              { label: "Shipped Orders", value: String(data.shippedOrders) },
              {
                label: "Out-of-Stock Variants",
                value: String(data.outOfStockCount),
              },
            ].map((card) => (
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            <section className="rounded-[8px] border border-border bg-cream-light p-5">
              <div className="flex items-center justify-between mb-3.5">
                <h2 className="font-serif text-lg text-foreground">
                  Recent Orders
                </h2>
                <Link
                  href="/admin/orders"
                  className="text-[11px] font-medium text-chocolate hover:underline"
                >
                  View all orders
                </Link>
              </div>

              {data.recentOrders.length === 0 ? (
                <p className="text-xs text-muted py-6 text-center">
                  No orders yet.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {data.recentOrders.map((order) => (
                    <Link
                      key={order.id}
                      href={`/admin/orders/${order.id}`}
                      className="flex flex-wrap items-center justify-between gap-2.5 py-2.5 hover:bg-ivory/50 px-2 -mx-2 rounded transition-colors"
                    >
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-medium text-foreground">
                            {order.order_number}
                          </p>
                          {order.payment_provider === "whatsapp" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#25D366]/15 px-1.5 py-0.5 text-[9.5px] font-medium text-[#128C7E]">
                              <MessageCircle className="h-2.5 w-2.5" />
                              <span>WhatsApp</span>
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {order.customer_name} •{" "}
                          {new Date(order.created_at).toLocaleDateString(
                            "en-IN",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            }
                          )}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-medium text-foreground">
                          {formatMoney(order.total_paise, "INR")}
                        </p>
                        <p className="mt-0.5 text-[10px] uppercase tracking-wider text-muted">
                          {order.order_status.replaceAll("_", " ")} •{" "}
                          {order.payment_status}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-[8px] border border-border bg-cream-light p-5">
              <div className="flex items-center justify-between mb-3.5">
                <h2 className="font-serif text-lg text-foreground">
                  New Newsletter
                </h2>
                <Link
                  href="/admin/newsletter"
                  className="text-[11px] font-medium text-chocolate hover:underline"
                >
                  View all subscribers
                </Link>
              </div>

              {(data.recentSubscribers ?? []).length === 0 ? (
                <p className="text-xs text-muted py-6 text-center">
                  No newsletter subscribers yet.
                </p>
              ) : (
                <div className="divide-y divide-border">
                  {data.recentSubscribers.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex flex-wrap items-center justify-between gap-2.5 py-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ivory text-chocolate">
                          <Mail className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p
                            className="text-xs font-medium text-foreground truncate"
                            title={sub.email}
                          >
                            {sub.email}
                          </p>
                          <p className="mt-0.5 text-[11px] text-muted">
                            {new Date(sub.created_at).toLocaleDateString(
                              "en-IN",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              }
                            )}
                          </p>
                        </div>
                      </div>
                      <span
                        className={
                          sub.status === "subscribed"
                            ? "rounded-full bg-[#1B6B46]/12 px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-wider text-[#1B6B46]"
                            : "rounded-full bg-ivory px-2 py-0.5 text-[9.5px] font-medium uppercase tracking-wider text-muted"
                        }
                      >
                        {sub.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}

