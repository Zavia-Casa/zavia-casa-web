import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  AlertCircle,
  ArrowRight,
  ExternalLink,
  Package,
  Search,
  Truck,
} from "lucide-react";
import { lookupGuestOrderAction } from "@/actions/checkout";
import { AccountLink } from "@/components/storefront/AuthModalProvider";
import { OrderDetailSkeleton } from "@/components/ui/Skeleton";
import { formatMoney, toSafeExternalHttpUrl } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Track Guest Order",
  description:
    "Securely track your Zavia Casa guest order using your private tracking token.",
  robots: { index: false, follow: false },
};

async function GuestOrderTracker({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const trimmedToken = token?.trim() ?? "";

  if (!trimmedToken) {
    return (
      <div className="mx-auto max-w-md rounded-[12px] bg-ivory p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-chocolate mb-3">
            <Truck className="h-5 w-5" strokeWidth={1.6} />
          </span>
          <h2 className="font-serif text-2xl text-foreground">
            Enter Private Tracking Token
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-muted max-w-xs">
            Use the private tracking token or link provided after your guest
            checkout.
          </p>
        </div>

        <form action="/orders/track" method="GET" className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="guest-track-token"
              className="block text-xs font-medium text-foreground mb-1.5"
            >
              Tracking Token
            </label>
            <input
              id="guest-track-token"
              name="token"
              type="text"
              required
              placeholder="Enter private tracking token"
              className="w-full rounded-[6px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/40 focus:ring-2 focus:ring-chocolate/40 focus:outline-none transition-shadow"
            />
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-[6px] bg-chocolate py-3 text-sm font-medium text-cream-light hover:bg-espresso transition-colors cursor-pointer"
          >
            <Search className="h-4 w-4" />
            <span>Track Order</span>
          </button>
        </form>

        <div className="mt-6 pt-4 text-center">
          <div className="h-px w-full bg-sand mb-4" />
          <p className="text-xs text-muted">
            Ordered with an account?{" "}
            <AccountLink className="font-medium text-foreground underline underline-offset-4 hover:text-chocolate cursor-pointer">
              View orders in My Account
            </AccountLink>
          </p>
        </div>
      </div>
    );
  }

  const result = await lookupGuestOrderAction(trimmedToken);

  if (!result.success) {
    return (
      <div className="mx-auto max-w-md rounded-[12px] bg-ivory p-6 sm:p-8 text-center space-y-3 shadow-sm">
        <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-white text-[#8A2C2C]">
          <AlertCircle className="h-5 w-5" />
        </div>
        <p className="font-serif text-2xl text-foreground">
          Unable to locate order
        </p>
        <p className="rounded-[6px] bg-[#FDF4F4] px-3.5 py-2 text-xs text-[#8A2C2C] ring-1 ring-[#8A2C2C]/25">
          {result.error.message}
        </p>
        <div className="pt-2">
          <Link
            href="/orders/track"
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-chocolate px-5 py-2.5 text-xs font-medium text-cream-light hover:bg-espresso transition-colors"
          >
            <span>Try Another Token</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  const order = result.data;
  const safeTrackingUrl = toSafeExternalHttpUrl(order.trackingUrl);

  return (
    <div className="mx-auto max-w-2xl rounded-[12px] bg-ivory p-6 sm:p-8 space-y-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">
            Order Number
          </p>
          <h2 className="mt-0.5 font-serif text-2xl sm:text-3xl text-foreground">
            {order.orderNumber}
          </h2>
        </div>
        <div className="text-right">
          <span className="inline-block rounded-full bg-white px-3.5 py-1 text-xs font-medium capitalize text-chocolate ring-1 ring-taupe/35">
            {order.orderStatus.replace(/_/g, " ")}
          </span>
          <p className="mt-1.5 text-[11px] text-muted capitalize">
            Payment: {order.paymentStatus}
          </p>
        </div>
      </div>

      <div className="h-px w-full bg-sand" />

      {order.trackingId && (
        <div className="rounded-[8px] bg-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 ring-1 ring-taupe/25">
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ivory text-chocolate mt-0.5">
              <Truck className="h-4 w-4" />
            </span>
            <div className="text-xs space-y-0.5">
              <p className="font-semibold text-foreground">
                Shipment Tracking{" "}
                {order.courierName ? `(${order.courierName})` : ""}
              </p>
              <p className="text-muted">Tracking ID: {order.trackingId}</p>
            </div>
          </div>
          {safeTrackingUrl && (
            <a
              href={safeTrackingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-chocolate px-3.5 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors"
            >
              <span>Open Courier Tracking</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      <div>
        <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted mb-3">
          <Package className="h-3.5 w-3.5 text-chocolate" />
          <span>Items ({order.items.length})</span>
        </h3>
        <ul className="space-y-2.5 text-sm">
          {order.items.map((item, idx) => (
            <li
              key={idx}
              className="rounded-[8px] bg-white p-3.5 sm:p-4 flex items-center justify-between gap-4"
            >
              <div>
                <p className="font-medium text-foreground">{item.productName}</p>
                <p className="text-xs text-muted mt-0.5">
                  {item.variantColor} • Size {item.variantSize} × {item.quantity}
                </p>
              </div>
              <span className="font-semibold text-foreground shrink-0">
                {formatMoney(item.lineTotalPaise, "INR")}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-[8px] bg-white p-4 sm:p-5 space-y-2 text-sm">
        <div className="flex justify-between text-muted">
          <span>Subtotal</span>
          <span className="font-medium text-foreground">
            {formatMoney(order.subtotalPaise, "INR")}
          </span>
        </div>
        <div className="flex justify-between text-muted">
          <span>Shipping</span>
          <span className="font-medium text-foreground">
            {order.shippingPaise === 0
              ? "Free"
              : formatMoney(order.shippingPaise, "INR")}
          </span>
        </div>
        <div className="h-px w-full bg-sand my-1" />
        <div className="flex justify-between text-base font-semibold text-foreground">
          <span>Total</span>
          <span>{formatMoney(order.totalPaise, "INR")}</span>
        </div>
      </div>

      {order.statusHistory.length > 0 && (
        <div className="rounded-[8px] bg-white p-4 sm:p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted mb-3.5">
            Order Timeline
          </h3>
          <ul className="space-y-3.5 text-xs">
            {order.statusHistory.map((entry, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-chocolate" />
                <div>
                  <p className="font-medium capitalize text-foreground">
                    {entry.status.replace(/_/g, " ")}
                  </p>
                  {entry.note && (
                    <p className="text-muted mt-0.5">{entry.note}</p>
                  )}
                  <p className="text-[11px] text-muted/80 mt-0.5">
                    {new Date(entry.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function GuestTrackOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 pt-8 pb-10 sm:py-14">
      <div className="text-center mb-8">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Private Order Lookup
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-normal text-foreground">
          Track Your Order
        </h1>
      </div>

      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl">
            <OrderDetailSkeleton />
          </div>
        }
      >
        <GuestOrderTracker searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
