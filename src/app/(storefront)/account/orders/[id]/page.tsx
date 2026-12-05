import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { ContentSkeleton } from "@/components/ui/Skeleton";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { getAuthenticatedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatMoney, toSafeExternalHttpUrl } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Order Details",
  robots: { index: false, follow: false },
};

async function CustomerOrderDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const { id } = await params;
  const supabase = await createClient();

  const { data: order } = await supabase
    .from("orders")
    .select(
      "id, order_number, order_status, payment_status, subtotal_paise, discount_paise, shipping_paise, total_paise, shipping_address_line1, shipping_landmark, shipping_city, shipping_district, shipping_state, shipping_postal_code, courier_name, tracking_id, tracking_url, created_at"
    )
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!order) {
    notFound();
  }

  const [{ data: items }, { data: history }] = await Promise.all([
    supabase
      .from("order_items")
      .select(
        "id, product_name, variant_color, variant_size, sku, unit_price_paise, quantity, line_total_paise"
      )
      .eq("order_id", order.id),
    supabase
      .from("order_status_history")
      .select("id, to_status, note, created_at")
      .eq("order_id", order.id)
      .order("created_at", { ascending: true }),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
            Order Details
          </p>
          <h1 className="mt-1 font-serif text-3xl text-foreground">
            Order #{order.order_number}
          </h1>
          <p className="mt-1 text-xs text-muted">
            Placed on{" "}
            {new Date(order.created_at).toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>

        <div className="text-right">
          <span className="inline-block rounded-[4px] border border-border-strong bg-ivory px-3 py-1 text-xs font-medium capitalize text-foreground">
            {order.order_status.replace(/_/g, " ")}
          </span>
          <p className="mt-1 text-[11px] text-muted capitalize">
            Payment: {order.payment_status}
          </p>
        </div>
      </div>

      {/* Courier & Tracking */}
      {(order.courier_name || order.tracking_id) && (
        <section className="rounded-[8px] border border-border bg-ivory/70 p-5 text-xs space-y-1.5">
          <h2 className="font-serif text-lg text-foreground">
            Shipment Tracking
          </h2>
          {order.courier_name && (
            <p className="text-foreground">
              Courier Partner: <strong>{order.courier_name}</strong>
            </p>
          )}
          {order.tracking_id && (
            <p className="text-muted">Tracking ID: {order.tracking_id}</p>
          )}
          {toSafeExternalHttpUrl(order.tracking_url) && (
            <a
              href={toSafeExternalHttpUrl(order.tracking_url)!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-chocolate font-medium underline underline-offset-4 pt-1"
            >
              <span>Track Shipment</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Purchased Items */}
        <section className="lg:col-span-7 rounded-[8px] border border-border bg-cream-light p-6 space-y-4">
          <h2 className="font-serif text-2xl text-foreground">Items</h2>
          <ul className="divide-y divide-border text-sm">
            {(items ?? []).map((item) => (
              <li key={item.id} className="py-3 flex justify-between gap-4">
                <div>
                  <p className="font-medium text-foreground">
                    {item.product_name}
                  </p>
                  <p className="text-xs text-muted">
                    {item.variant_color} • Size {item.variant_size} ×{" "}
                    {item.quantity}
                  </p>
                </div>
                <span className="font-medium text-foreground">
                  {formatMoney(item.line_total_paise, "INR")}
                </span>
              </li>
            ))}
          </ul>

          <div className="border-t border-border pt-4 space-y-1.5 text-sm">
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
            <div className="flex justify-between font-medium text-foreground pt-1">
              <span>Total</span>
              <span>{formatMoney(order.total_paise, "INR")}</span>
            </div>
          </div>
        </section>

        {/* Shipping Address & Timeline */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-[8px] border border-border bg-cream-light p-6 text-xs space-y-1">
            <h2 className="font-serif text-xl text-foreground mb-2">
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

          <section className="rounded-[8px] border border-border bg-cream-light p-6">
            <h2 className="font-serif text-xl text-foreground mb-3">
              Order Timeline
            </h2>
            <ul className="space-y-3 text-xs">
              {(history ?? []).map((entry) => (
                <li
                  key={entry.id}
                  className="border-l-2 border-border-strong pl-3"
                >
                  <p className="font-medium capitalize text-foreground">
                    {entry.to_status.replace(/_/g, " ")}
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
    </div>
  );
}

export default function CustomerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <Link
        href="/account"
        className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-chocolate mb-6"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to My Account</span>
      </Link>

      <Suspense
        fallback={
          <ContentSkeleton label="Loading order details" />
        }
      >
        <CustomerOrderDetailContent params={params} />
      </Suspense>
    </div>
  );
}
