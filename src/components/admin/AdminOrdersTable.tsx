"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, MessageCircle, Printer } from "lucide-react";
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
  items?: { name: string; quantity: number }[];
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case "paid":
    case "delivered":
      return "bg-[#1B6B46]/12 text-[#1B6B46] ring-1 ring-[#1B6B46]/25";
    case "shipped":
    case "confirmed":
      return "bg-chocolate/10 text-chocolate ring-1 ring-chocolate/25";
    case "processing":
      return "bg-[#B59963]/15 text-[#7A6132] ring-1 ring-[#B59963]/30";
    case "failed":
    case "cancelled":
    case "reconciliation_required":
      return "bg-[#8A2C2C]/10 text-[#8A2C2C] ring-1 ring-[#8A2C2C]/25";
    default:
      return "bg-white text-muted-brown ring-1 ring-taupe/35";
  }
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

  function handleBulkInvoices() {
    if (selectedIds.length === 0) return;
    router.push(`/admin/orders/invoice?ids=${encodeURIComponent(selectedIds.join(","))}`);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          {selectedIds.length > 0
            ? `${selectedIds.length} order${selectedIds.length === 1 ? "" : "s"} selected`
            : "Select orders to print invoices or shipping labels in bulk."}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleBulkInvoices}
            className="inline-flex items-center gap-1.5 rounded-[5px] border border-border-strong bg-white px-4 py-2 text-xs font-medium text-foreground hover:border-chocolate transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Print Invoices ({selectedIds.length})</span>
          </button>

          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={handleBulkPrint}
            className="inline-flex items-center gap-1.5 rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Shipping Labels ({selectedIds.length})</span>
          </button>
        </div>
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
              <th className="p-3">Items</th>
              <th className="p-3">Date</th>
              <th className="p-3">Total</th>
              <th className="p-3">Payment</th>
              <th className="p-3">Status</th>
              <th className="p-3">Shipping</th>
              <th className="p-3 text-right">Invoice</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={10} className="p-8 text-center text-muted">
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
                  <td className="p-3 max-w-[220px]">
                    {order.items && order.items.length > 0 ? (
                      <>
                        <p className="truncate text-foreground">
                          {order.items[0].name} × {order.items[0].quantity}
                        </p>
                        {order.items.length > 1 && (
                          <p className="text-[11px] text-muted">
                            +{order.items.length - 1} more item
                            {order.items.length - 1 === 1 ? "" : "s"}
                          </p>
                        )}
                      </>
                    ) : (
                      <span className="text-muted">—</span>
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
                      className={`inline-block rounded-full px-2 py-0.5 text-[10.5px] font-medium capitalize ${statusBadgeClass(order.payment_status)}`}
                    >
                      {order.payment_status}
                    </span>
                  </td>
                  <td className="p-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10.5px] font-medium capitalize ${statusBadgeClass(order.order_status)}`}
                    >
                      {order.order_status.replaceAll("_", " ")}
                    </span>
                  </td>
                  <td className="p-3">
                    {order.courier_name || order.tracking_id ? (
                      <>
                        <p className="text-foreground">{order.courier_name || "—"}</p>
                        <p className="text-[11px] text-muted">
                          {order.tracking_id || "—"}
                        </p>
                      </>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">
                    <Link
                      href={`/admin/orders/invoice?ids=${encodeURIComponent(order.id)}`}
                      className="inline-flex items-center gap-1 rounded-[5px] border border-border-strong/70 bg-white px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-chocolate hover:text-chocolate transition-colors"
                    >
                      <FileText className="h-3 w-3" />
                      <span>Invoice</span>
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
