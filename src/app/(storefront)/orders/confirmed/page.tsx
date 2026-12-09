import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { getAuthenticatedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { lookupGuestOrderAction } from "@/actions/checkout";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Order Confirmation",
  robots: { index: false, follow: false },
};

async function ConfirmationContent({
  searchParams,
}: {
  searchParams: Promise<{ orderNumber?: string; token?: string }>;
}) {
  const { orderNumber, token } = await searchParams;

  if (token) {
    const guestResult = await lookupGuestOrderAction(token);
    if (!guestResult.success) {
      return (
        <div className="mx-auto max-w-md rounded-[8px] border border-border bg-cream-light p-6 text-center">
          <AlertCircle className="mx-auto h-8 w-8 text-[#8A2C2C] mb-2" />
          <p className="font-serif text-xl text-foreground">
            Order could not be verified
          </p>
          <p className="mt-2 text-xs text-muted">{guestResult.error.message}</p>
        </div>
      );
    }

    const order = guestResult.data;
    const isPaid = order.paymentStatus === "paid";

    return (
      <div className="mx-auto max-w-xl rounded-[8px] border border-border bg-cream-light p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-2">
          {isPaid ? (
            <CheckCircle2 className="mx-auto h-10 w-10 text-chocolate" strokeWidth={1.5} />
          ) : (
            <AlertCircle className="mx-auto h-10 w-10 text-muted" strokeWidth={1.5} />
          )}
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
            {isPaid ? "Order Confirmed & Paid" : `Order ${order.orderStatus} • Payment ${order.paymentStatus}`}
          </p>
          <h1 className="font-serif text-3xl text-foreground">
            Order #{order.orderNumber}
          </h1>
          <p className="text-xs text-muted">
            Total: <strong className="text-foreground">{formatMoney(order.totalPaise, "INR")}</strong>
          </p>
        </div>

        <ul className="divide-y divide-border text-sm border-t border-border pt-3">
          {order.items.map((item, idx) => (
            <li key={idx} className="py-2.5 flex justify-between gap-4">
              <span>
                {item.productName} ({item.variantColor}, {item.variantSize}) × {item.quantity}
              </span>
              <span className="font-medium">
                {formatMoney(item.lineTotalPaise, "INR")}
              </span>
            </li>
          ))}
        </ul>

        <div className="pt-2 flex flex-wrap justify-center gap-3">
          <Link
            href={`/orders/track?token=${encodeURIComponent(token)}`}
            className="rounded-[5px] bg-chocolate px-6 py-2.5 text-xs font-medium text-cream-light hover:bg-espresso"
          >
            Track Order
          </Link>
          <Link
            href="/shop"
            className="rounded-[5px] border border-border-strong px-6 py-2.5 text-xs font-medium text-foreground"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  const user = await getAuthenticatedUser();
  if (user && orderNumber) {
    const supabase = await createClient();
    const { data: order } = await supabase
      .from("orders")
      .select("id, order_number, total_paise, payment_status, order_status")
      .eq("order_number", orderNumber)
      .eq("user_id", user.id)
      .maybeSingle();

    if (order) {
      const { data: items } = await supabase
        .from("order_items")
        .select("id, product_name, variant_color, variant_size, quantity, line_total_paise")
        .eq("order_id", order.id);

      const isPaid = order.payment_status === "paid";
      return (
        <div className="mx-auto max-w-xl rounded-[8px] border border-border bg-cream-light p-6 sm:p-8 space-y-5">
          <div className="text-center space-y-2">
            {isPaid ? (
              <CheckCircle2 className="mx-auto h-10 w-10 text-chocolate" strokeWidth={1.5} />
            ) : (
              <AlertCircle className="mx-auto h-10 w-10 text-muted" strokeWidth={1.5} />
            )}
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
              {isPaid ? "Order Confirmed & Paid" : `Order ${order.order_status} • Payment ${order.payment_status}`}
            </p>
            <h1 className="font-serif text-3xl text-foreground">
              Order #{order.order_number}
            </h1>
            <p className="text-xs text-muted">
              Total: <strong className="text-foreground">{formatMoney(order.total_paise, "INR")}</strong>
            </p>
          </div>

          <ul className="divide-y divide-border text-sm border-t border-border pt-3">
            {(items ?? []).map((item) => (
              <li key={item.id} className="py-2.5 flex justify-between gap-4">
                <span>
                  {item.product_name} ({item.variant_color}, {item.variant_size}) × {item.quantity}
                </span>
                <span className="font-medium">
                  {formatMoney(item.line_total_paise, "INR")}
                </span>
              </li>
            ))}
          </ul>

          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              href={`/account/orders/${order.id}`}
              className="rounded-[5px] bg-chocolate px-6 py-2.5 text-xs font-medium text-cream-light hover:bg-espresso"
            >
              View Order Details
            </Link>
            <Link
              href="/shop"
              className="rounded-[5px] border border-border-strong px-6 py-2.5 text-xs font-medium text-foreground"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      );
    }
  }

  return (
    <div className="mx-auto max-w-md rounded-[8px] border border-border bg-cream-light p-6 text-center">
      <p className="font-serif text-xl text-foreground">Order Verification Required</p>
      <p className="mt-2 text-xs text-muted">
        Please use your private tracking link or sign in to view your confirmed order.
      </p>
    </div>
  );
}

export default function OrderConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<{ orderNumber?: string; token?: string }>;
}) {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <Suspense
        fallback={
          <div className="py-12 text-center text-sm text-muted">
            Verifying order status...
          </div>
        }
      >
        <ConfirmationContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
