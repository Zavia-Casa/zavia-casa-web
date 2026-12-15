import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowLeft,
  Clock,
  CreditCard,
  FileText,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Printer,
  Truck,
  User,
} from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import {
  buildAdminWhatsAppUrl,
  type AdminOrderStatus,
} from "@/lib/admin/order-rules";
import { OrderStatusForm } from "@/components/admin/OrderStatusForm";
import { OrderPaymentForm } from "@/components/admin/OrderPaymentForm";
import { formatMoney } from "@/lib/utils";

function statusBadgeClass(status: string): string {
  switch (status) {
    case "paid":
    case "delivered":
    case "captured":
      return "bg-[#1B6B46]/12 text-[#1B6B46] ring-1 ring-[#1B6B46]/25";
    case "shipped":
    case "confirmed":
      return "bg-chocolate/10 text-chocolate ring-1 ring-chocolate/25";
    case "processing":
      return "bg-[#B59963]/15 text-[#7A6132] ring-1 ring-[#B59963]/30";
    case "failed":
    case "cancelled":
      return "bg-[#8A2C2C]/10 text-[#8A2C2C] ring-1 ring-[#8A2C2C]/25";
    default:
      return "bg-ivory text-muted-brown ring-1 ring-taupe/35";
  }
}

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
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="rounded-[10px] border border-border bg-cream-light p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted">
                Order Detail
              </span>
              {isWhatsAppOrder && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#25D366]/12 px-2.5 py-0.5 text-[11px] font-medium text-[#128C7E] ring-1 ring-[#128C7E]/25">
                  <MessageCircle className="h-3 w-3" />
                  <span>WhatsApp Order</span>
                </span>
              )}
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${statusBadgeClass(order.payment_status)}`}
              >
                Payment: {order.payment_status}
              </span>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium capitalize ${statusBadgeClass(order.order_status)}`}
              >
                {order.order_status}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="font-serif text-2xl sm:text-3xl text-foreground">
                #{order.order_number}
              </h1>
              <span className="text-lg font-semibold text-foreground">
                {formatMoney(order.total_paise, "INR")}
              </span>
            </div>

            <p className="text-xs text-muted">
              Placed on{" "}
              {new Date(order.created_at).toLocaleString("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href={`/admin/orders/invoice?ids=${encodeURIComponent(order.id)}`}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-border-strong bg-white px-4 py-2 text-xs font-medium text-foreground hover:border-chocolate transition-colors"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Print Invoice</span>
            </Link>

            <Link
              href={`/admin/orders/print?ids=${encodeURIComponent(order.id)}`}
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-border-strong bg-white px-4 py-2 text-xs font-medium text-foreground hover:border-chocolate transition-colors"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Shipping Label</span>
            </Link>

            {whatsappHref && (
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#1B6B46] px-4 py-2 text-xs font-medium text-white hover:bg-[#145335] transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp Customer</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Items, Customer, Address, Payment Records & Timeline */}
        <div className="lg:col-span-8 space-y-5">
          {/* Order Items */}
          <section className="rounded-[10px] border border-border bg-cream-light overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-border/80 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-chocolate" />
                <h2 className="font-serif text-lg text-foreground">
                  Order Items
                </h2>
              </div>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-muted ring-1 ring-border">
                {(items ?? []).length}{" "}
                {(items ?? []).length === 1 ? "item" : "items"}
              </span>
            </div>

            <div className="p-5">
              <div className="overflow-x-auto rounded-[8px] border border-border/70 bg-white px-4 py-2">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border/80 text-[11px] text-muted uppercase tracking-wider">
                    <tr>
                      <th className="pb-2.5 pr-3 font-medium">Product</th>
                      <th className="pb-2.5 pr-3 font-medium">Variant &amp; SKU</th>
                      <th className="pb-2.5 pr-3 font-medium">Price</th>
                      <th className="pb-2.5 pr-3 font-medium">Qty</th>
                      <th className="pb-2.5 text-right font-medium">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {(items ?? []).map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 pr-3 font-medium text-foreground">
                          {item.product_name}
                        </td>
                        <td className="py-3 pr-3 text-muted">
                          <span className="text-foreground/85">
                            {item.variant_color} / {item.variant_size}
                          </span>
                          <span className="block text-[11px] text-muted mt-0.5">
                            SKU: {item.sku}
                          </span>
                        </td>
                        <td className="py-3 pr-3 text-muted-brown">
                          {formatMoney(item.unit_price_paise, "INR")}
                        </td>
                        <td className="py-3 pr-3">
                          <span className="inline-flex h-6 min-w-[24px] items-center justify-center rounded bg-ivory px-1.5 font-medium text-foreground">
                            {item.quantity}
                          </span>
                        </td>
                        <td className="py-3 text-right font-semibold text-foreground">
                          {formatMoney(item.line_total_paise, "INR")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 pt-1 flex justify-end">
                <div className="w-full sm:w-64 rounded-[8px] border border-border/70 bg-white px-4 py-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-muted">
                    <span>Subtotal</span>
                    <span>{formatMoney(order.subtotal_paise, "INR")}</span>
                  </div>
                  <div className="flex justify-between text-muted">
                    <span>Shipping</span>
                    <span>
                      {order.shipping_paise === 0
                        ? "Free"
                        : formatMoney(order.shipping_paise, "INR")}
                    </span>
                  </div>
                  <div className="h-px w-full bg-border/80 my-1" />
                  <div className="flex justify-between text-sm font-semibold text-foreground">
                    <span>Order Total</span>
                    <span>{formatMoney(order.total_paise, "INR")}</span>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Customer & Delivery Address */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <section className="rounded-[10px] border border-border bg-cream-light p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-chocolate" />
                  <h2 className="font-serif text-lg text-foreground">
                    Customer
                  </h2>
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[10.5px] font-medium text-muted-brown ring-1 ring-border">
                  {order.user_id ? "Registered" : "Guest"}
                </span>
              </div>

              <div className="rounded-[8px] border border-border/70 bg-white p-3.5 space-y-2 text-xs">
                <p className="text-sm font-medium text-foreground">
                  {order.customer_name}
                </p>
                <div className="flex items-center gap-2 text-muted">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-chocolate/70" />
                  <span>{order.customer_phone}</span>
                </div>
                <div className="flex items-center gap-2 text-muted">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-chocolate/70" />
                  <span className="truncate">
                    {order.customer_email || "No email provided"}
                  </span>
                </div>
              </div>
            </section>

            <section className="rounded-[10px] border border-border bg-cream-light p-5 space-y-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-chocolate" />
                <h2 className="font-serif text-lg text-foreground">
                  Delivery Address
                </h2>
              </div>

              <div className="rounded-[8px] border border-border/70 bg-white p-3.5 space-y-1 text-xs leading-relaxed text-foreground/85">
                <p className="font-medium text-foreground">
                  {order.shipping_address_line1}
                </p>
                {order.shipping_landmark && (
                  <p className="text-muted">
                    Landmark: {order.shipping_landmark}
                  </p>
                )}
                <p>
                  {order.shipping_city}
                  {order.shipping_district ? `, ${order.shipping_district}` : ""}
                </p>
                <p className="font-medium text-foreground">
                  {order.shipping_state} — {order.shipping_postal_code}
                </p>
              </div>
            </section>
          </div>

          {/* Payment Records & Order Timeline */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <section className="rounded-[10px] border border-border bg-cream-light p-5 space-y-3">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-chocolate" />
                <h2 className="font-serif text-lg text-foreground">
                  Payment Records
                </h2>
              </div>

              {!payments || payments.length === 0 ? (
                <p className="text-xs text-muted">
                  No payment attempts recorded.
                </p>
              ) : (
                <ul className="space-y-2.5 text-xs">
                  {payments.map((p) => (
                    <li
                      key={p.id}
                      className="rounded-[8px] border border-border/70 bg-white p-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-medium capitalize text-foreground">
                          {p.provider}
                        </p>
                        {p.provider_payment_id && (
                          <p className="text-[11px] text-muted truncate">
                            Ref: {p.provider_payment_id}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0 space-y-0.5">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10.5px] font-medium capitalize ${statusBadgeClass(p.status)}`}
                        >
                          {p.status}
                        </span>
                        <p className="font-semibold text-foreground">
                          {formatMoney(p.amount_paise, "INR")}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-[10px] border border-border bg-cream-light p-5 space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-chocolate" />
                <h2 className="font-serif text-lg text-foreground">
                  Status Timeline
                </h2>
              </div>

              {!history || history.length === 0 ? (
                <p className="text-xs text-muted">No status updates yet.</p>
              ) : (
                <ul className="rounded-[8px] border border-border/70 bg-white p-3.5 space-y-3 text-xs">
                  {history.map((entry, idx) => (
                    <li key={entry.id} className="relative pl-4">
                      <span
                        className={`absolute left-0 top-1.5 h-2 w-2 rounded-full ${
                          idx === 0 ? "bg-chocolate" : "bg-taupe/60"
                        }`}
                      />
                      <p className="font-medium capitalize text-foreground">
                        {entry.from_status ? `${entry.from_status} → ` : ""}
                        {entry.to_status}
                      </p>
                      {entry.note && (
                        <p className="text-muted mt-0.5 leading-snug">
                          {entry.note}
                        </p>
                      )}
                      <p className="text-[10.5px] text-muted/80 mt-0.5">
                        {new Date(entry.created_at).toLocaleString("en-IN", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>

        {/* Right Column: Actions (Payment & Fulfillment) */}
        <div className="lg:col-span-4 space-y-5">
          <section className="rounded-[10px] border border-border bg-cream-light p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <h2 className="font-serif text-lg text-foreground">
                {isWhatsAppOrder ? "WhatsApp Payment" : "Payment Verification"}
              </h2>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-medium capitalize ${statusBadgeClass(order.payment_status)}`}
              >
                {order.payment_status}
              </span>
            </div>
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

          <section className="rounded-[10px] border border-border bg-cream-light p-5">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-chocolate" />
                <h2 className="font-serif text-lg text-foreground">
                  Update Fulfillment
                </h2>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-medium capitalize ${statusBadgeClass(order.order_status)}`}
              >
                {order.order_status}
              </span>
            </div>
            <OrderStatusForm
              orderId={order.id}
              orderNumber={order.order_number}
              customerName={order.customer_name}
              customerPhone={order.customer_phone}
              currentStatus={order.order_status as AdminOrderStatus}
              initialCourier={order.courier_name}
              initialTrackingId={order.tracking_id}
              initialTrackingUrl={order.tracking_url}
            />
          </section>
        </div>
      </div>
    </div>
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
