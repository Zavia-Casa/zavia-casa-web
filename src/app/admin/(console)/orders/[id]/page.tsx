import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Printer, MessageCircle } from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import {
  buildAdminWhatsAppUrl,
  type AdminOrderStatus,
} from "@/lib/admin/order-rules";
import { OrderStatusForm } from "@/components/admin/OrderStatusForm";
import { OrderPaymentForm } from "@/components/admin/OrderPaymentForm";
import { formatMoney } from "@/lib/utils";

async function AdminOrderDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminPage();
  const { id } = await params;
  const admin = createAdminClient();

  const { data: order } = await admin
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!order) {
    notFound();
  }

  const [{ data: items }, { data: payments }, { data: history }] =
    await Promise.all([
      admin.from("order_items").select("*").eq("order_id", order.id),
      admin
        .from("payments")
        .select("*")
        .eq("order_id", order.id)
        .order("created_at", { ascending: false }),
      admin
        .from("order_status_history")
        .select("*")
        .eq("order_id", order.id)
        .order("created_at", { ascending: false }),
    ]);

  let whatsappHref: string | null = null;
  try {
    whatsappHref = buildAdminWhatsAppUrl({
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      orderNumber: order.order_number,
      orderStatus: order.order_status,
      courierName: order.courier_name,
      trackingId: order.tracking_id,
      trackingUrl: order.tracking_url,
    });
  } catch {
    whatsappHref = null;
  }

  const isWhatsAppOrder = (payments ?? []).some(
    (p) => p.provider === "whatsapp"
  );
  const latestPaymentRef =
    (payments ?? []).find((p) => p.provider_payment_id)
      ?.provider_payment_id ?? null;

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
              Order Detail
            </p>
            {isWhatsAppOrder && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#25D366]/15 px-2.5 py-0.5 text-[10.5px] font-medium text-[#128C7E]">
                <MessageCircle className="h-3 w-3" />
                <span>WhatsApp Order</span>
              </span>
            )}
          </div>
          <h1 className="mt-1 font-serif text-3xl text-foreground">
            {order.order_number}
          </h1>
          <p className="mt-1 text-xs text-muted">
            Placed{" "}
            {new Date(order.created_at).toLocaleString("en-IN", {
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            • Payment:{" "}
            <strong className="capitalize text-foreground">
              {order.payment_status}
            </strong>{" "}
            • Fulfillment:{" "}
            <strong className="capitalize text-foreground">
              {order.order_status}
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            href={`/admin/orders/print?ids=${encodeURIComponent(order.id)}`}
            className="inline-flex items-center gap-1.5 rounded-[5px] border border-border-strong bg-cream-light px-4 py-2 text-xs font-medium text-foreground hover:border-chocolate"
          >
            <Printer className="h-3.5 w-3.5" />
            <span>Print Address Slip</span>
          </Link>

          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[5px] bg-[#25D366]/15 border border-[#128C7E]/40 px-4 py-2 text-xs font-medium text-[#128C7E] hover:bg-[#25D366]/25"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>WhatsApp Customer</span>
            </a>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          <section className="rounded-[8px] border border-border bg-cream-light p-5">
            <h2 className="font-serif text-xl text-foreground mb-3">
              Purchased Items Snapshot
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border text-muted uppercase">
                  <tr>
                    <th className="py-2 pr-3">Product</th>
                    <th className="py-2 pr-3">Variant / SKU</th>
                    <th className="py-2 pr-3">Unit</th>
                    <th className="py-2 pr-3">Qty</th>
                    <th className="py-2 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(items ?? []).map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 pr-3 font-medium">
                        {item.product_name}
                      </td>
                      <td className="py-2.5 pr-3 text-muted">
                        {item.variant_color} / {item.variant_size} ({item.sku})
                      </td>
                      <td className="py-2.5 pr-3">
                        {formatMoney(item.unit_price_paise, "INR")}
                      </td>
                      <td className="py-2.5 pr-3">{item.quantity}</td>
                      <td className="py-2.5 text-right font-medium">
                        {formatMoney(item.line_total_paise, "INR")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 border-t border-border pt-3 space-y-1 text-xs">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span>{formatMoney(order.subtotal_paise, "INR")}</span>
              </div>
              <div className="flex justify-between text-muted">
                <span>Shipping</span>
                <span>{formatMoney(order.shipping_paise, "INR")}</span>
              </div>
              <div className="flex justify-between text-sm font-medium text-foreground pt-1">
                <span>Total</span>
                <span>{formatMoney(order.total_paise, "INR")}</span>
              </div>
            </div>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <section className="rounded-[8px] border border-border bg-cream-light p-5 text-xs space-y-1.5">
              <h2 className="font-serif text-lg text-foreground mb-2">
                Customer Details
              </h2>
              <p className="font-medium text-foreground">{order.customer_name}</p>
              <p className="text-muted">
                {order.customer_email || "No email provided"}
              </p>
              <p className="text-muted">{order.customer_phone}</p>
              <p className="text-muted">
                Type: {order.user_id ? "Registered Customer" : "Guest Order"}
              </p>
            </section>

            <section className="rounded-[8px] border border-border bg-cream-light p-5 text-xs space-y-1">
              <h2 className="font-serif text-lg text-foreground mb-2">
                Delivery Address
              </h2>
              <p>{order.shipping_address_line1}</p>
              {order.shipping_landmark && (
                <p className="text-muted">Landmark: {order.shipping_landmark}</p>
              )}
              <p>
                {order.shipping_city}
                {order.shipping_district ? `, ${order.shipping_district}` : ""}
              </p>
              <p>
                {order.shipping_state} — {order.shipping_postal_code}
              </p>
            </section>
          </div>

          <section className="rounded-[8px] border border-border bg-cream-light p-5">
            <h2 className="font-serif text-lg text-foreground mb-3">
              Payment Records
            </h2>
            {!payments || payments.length === 0 ? (
              <p className="text-xs text-muted">No payment attempts recorded.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {payments.map((p) => (
                  <li
                    key={p.id}
                    className="flex flex-wrap justify-between gap-2 border-b border-border/60 pb-2"
                  >
                    <span>
                      {p.provider} • Order: {p.provider_order_id || "—"} • Pay:{" "}
                      {p.provider_payment_id || "—"}
                    </span>
                    <span className="font-medium capitalize">
                      {p.status} ({formatMoney(p.amount_paise, "INR")})
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="lg:col-span-4 space-y-6">
          <section className="rounded-[8px] border border-border bg-cream-light p-5">
            <h2 className="font-serif text-xl text-foreground mb-4">
              {isWhatsAppOrder ? "WhatsApp Payment" : "Payment Verification"}
            </h2>
            <OrderPaymentForm
              orderId={order.id}
              currentPaymentStatus={
                order.payment_status as
                  | "pending"
                  | "paid"
                  | "failed"
                  | "refunded"
              }
              currentOrderStatus={order.order_status}
              initialReference={latestPaymentRef}
              isWhatsAppOrder={isWhatsAppOrder}
            />
          </section>

          <section className="rounded-[8px] border border-border bg-cream-light p-5">
            <h2 className="font-serif text-xl text-foreground mb-4">
              Update Fulfillment
            </h2>
            <OrderStatusForm
              orderId={order.id}
              currentStatus={order.order_status as AdminOrderStatus}
              initialCourier={order.courier_name}
              initialTrackingId={order.tracking_id}
              initialTrackingUrl={order.tracking_url}
            />
          </section>

          <section className="rounded-[8px] border border-border bg-cream-light p-5">
            <h2 className="font-serif text-lg text-foreground mb-3">
              Status History
            </h2>
            <ul className="space-y-3 text-xs">
              {(history ?? []).map((entry) => (
                <li key={entry.id} className="border-l-2 border-border-strong pl-3">
                  <p className="font-medium capitalize text-foreground">
                    {entry.from_status ? `${entry.from_status} → ` : ""}
                    {entry.to_status}
                  </p>
                  {entry.note && <p className="text-muted mt-0.5">{entry.note}</p>}
                  <p className="text-[10px] text-muted mt-0.5">
                    {new Date(entry.created_at).toLocaleString("en-IN")}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </>
  );
}

export default function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="space-y-6">
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-chocolate"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Orders</span>
      </Link>

      <Suspense
        fallback={
          <div className="py-12 text-sm text-muted">Loading order details...</div>
        }
      >
        <AdminOrderDetailContent params={params} />
      </Suspense>
    </div>
  );
}
