"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Printer, MessageCircle } from "lucide-react";
import { formatMoney } from "@/lib/utils";

export interface AdminOrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone?: string;
  created_at: string;
  total_paise: number;
  payment_status: string;
  payment_provider?: string | null;
  order_status: string;
  courier_name: string | null;
  tracking_id: string | null;
}

export function AdminOrdersTable({ orders }: { orders: AdminOrderRow[] }) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const allSelected =
    orders.length > 0 && selectedIds.length === orders.length;

  function toggleAll() {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(orders.map((o) => o.id));
    }
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleBulkPrint() {
    if (selectedIds.length === 0) return;
    router.push(`/admin/orders/print?ids=${encodeURIComponent(selectedIds.join(","))}`);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          {selectedIds.length > 0
            ? `${selectedIds.length} order${selectedIds.length === 1 ? "" : "s"} selected`
            : "Select orders to print A4 address slips in bulk (8 slips per page)."}
        </p>

        <button
          type="button"
          disabled={selectedIds.length === 0}
          onClick={handleBulkPrint}
          className="inline-flex items-center gap-1.5 rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Printer className="h-3.5 w-3.5" />
          <span>Print Address Slips ({selectedIds.length})</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-[8px] border border-border bg-cream-light">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border bg-ivory/70 text-muted uppercase">
            <tr>
              <th className="p-3 w-10">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Select all orders on page"
                />
              </th>
              <th className="p-3">Order #</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Date</th>
              <th className="p-3">Total</th>
              <th className="p-3">Payment</th>
              <th className="p-3">Fulfillment</th>
              <th className="p-3">Courier</th>
              <th className="p-3">Tracking ID</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-muted">
                  No orders matched your filters.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id} className="hover:bg-ivory/40">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(order.id)}
                      onChange={() => toggleOne(order.id)}
                      aria-label={`Select order ${order.order_number}`}
                    />
                  </td>
                  <td className="p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-medium text-chocolate underline underline-offset-2"
                      >
                        {order.order_number}
                      </Link>
                      {order.payment_provider === "whatsapp" && (
                        <span
                          title="WhatsApp Order"
                          className="inline-flex items-center gap-1 rounded-full bg-[#25D366]/15 px-2 py-0.5 text-[10px] font-medium text-[#128C7E]"
                        >
                          <MessageCircle className="h-2.5 w-2.5" />
                          <span>WhatsApp</span>
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-3">
                    <p className="font-medium text-foreground">
                      {order.customer_name}
                    </p>
                    {order.customer_phone && (
                      <p className="text-[11px] text-muted">
                        {order.customer_phone}
                      </p>
                    )}
                  </td>
                  <td className="p-3 whitespace-nowrap text-muted">
                    {new Date(order.created_at).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })}
                  </td>
                  <td className="p-3 font-medium">
                    {formatMoney(order.total_paise, "INR")}
                  </td>
                  <td className="p-3">
                    <span
                      className={
                        order.payment_status === "paid"
                          ? "inline-block rounded-full bg-[#25D366]/15 px-2 py-0.5 text-[10.5px] font-medium capitalize text-[#128C7E]"
                          : order.payment_status === "failed"
                            ? "inline-block rounded-full bg-[#FDF4F4] px-2 py-0.5 text-[10.5px] font-medium capitalize text-[#8A2C2C]"
                            : "inline-block rounded-full bg-ivory px-2 py-0.5 text-[10.5px] font-medium capitalize text-foreground"
                      }
                    >
                      {order.payment_status}
                    </span>
                  </td>
                  <td className="p-3 capitalize">
                    {order.order_status.replaceAll("_", " ")}
                  </td>
                  <td className="p-3 text-muted">{order.courier_name || "—"}</td>
                  <td className="p-3 text-muted">{order.tracking_id || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
