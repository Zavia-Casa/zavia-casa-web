import type { Metadata } from "next";
import { Suspense } from "react";
import { lookupGuestOrderAction } from "@/actions/checkout";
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
      <div className="mx-auto max-w-md rounded-[8px] border border-border bg-cream-light p-6 sm:p-8">
        <h2 className="font-serif text-2xl text-foreground">
          Enter Private Tracking Token
        </h2>
        <p className="mt-2 text-xs text-muted">
          Use the private tracking link provided after your guest checkout.
        </p>
        <form action="/orders/track" method="GET" className="mt-5 space-y-3">
          <input
            name="token"
            type="text"
            required
            placeholder="Paste your private tracking token"
            className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-chocolate focus:outline-none"
          />
          <button
            type="submit"
            className="w-full rounded-[5px] bg-chocolate py-2.5 text-sm font-medium text-cream-light hover:bg-espresso"
          >
            Track Order
          </button>
        </form>
      </div>
    );
  }

  const result = await lookupGuestOrderAction(trimmedToken);

  if (!result.success) {
    return (
      <div className="mx-auto max-w-md rounded-[8px] border border-border bg-cream-light p-6 text-center">
        <p className="font-serif text-xl text-foreground">
          Unable to locate order
        </p>
        <p className="mt-2 text-xs text-[#8A2C2C]">{result.error.message}</p>
      </div>
    );
  }

  const order = result.data;

  return (
    <div className="mx-auto max-w-2xl rounded-[8px] border border-border bg-cream-light p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-muted">
            Order Number
          </p>
          <h2 className="font-serif text-2xl text-foreground">
            {order.orderNumber}
          </h2>
        </div>
        <div className="text-right">
          <span className="inline-block rounded-[4px] bg-ivory border border-border-strong px-3 py-1 text-xs font-medium capitalize text-foreground">
            {order.orderStatus}
          </span>
          <p className="mt-1 text-[11px] text-muted capitalize">
            Payment: {order.paymentStatus}
          </p>
        </div>
      </div>

      {order.trackingId && (
        <div className="rounded-[6px] border border-border bg-ivory p-4 text-xs space-y-1">
          <p className="font-medium text-foreground">
            Shipment Tracking {order.courierName ? `(${order.courierName})` : ""}
          </p>
          <p className="text-muted">Tracking ID: {order.trackingId}</p>
          {toSafeExternalHttpUrl(order.trackingUrl) && (
            <a
              href={toSafeExternalHttpUrl(order.trackingUrl)!}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block text-chocolate underline underline-offset-4"
            >
              Open Courier Tracking
            </a>
          )}
        </div>
      )}

      <div>
        <h3 className="text-xs font-medium uppercase tracking-wider text-muted mb-3">
          Items
        </h3>
        <ul className="divide-y divide-border text-sm">
          {order.items.map((item, idx) => (
            <li key={idx} className="py-2.5 flex justify-between gap-4">
              <div>
                <p className="font-medium text-foreground">{item.productName}</p>
                <p className="text-xs text-muted">
                  {item.variantColor} • Size {item.variantSize} × {item.quantity}
                </p>
              </div>
              <span className="font-medium text-foreground">
                {formatMoney(item.lineTotalPaise, "INR")}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-border pt-4 space-y-1.5 text-sm">
        <div className="flex justify-between text-muted">
          <span>Subtotal</span>
          <span>{formatMoney(order.subtotalPaise, "INR")}</span>
        </div>
        <div className="flex justify-between text-muted">
          <span>Shipping</span>
          <span>
            {order.shippingPaise === 0
              ? "Free"
              : formatMoney(order.shippingPaise, "INR")}
          </span>
        </div>
        <div className="flex justify-between font-medium text-foreground pt-1">
          <span>Total</span>
          <span>{formatMoney(order.totalPaise, "INR")}</span>
        </div>
      </div>

      {order.statusHistory.length > 0 && (
        <div className="border-t border-border pt-4">
          <h3 className="text-xs font-medium uppercase tracking-wider text-muted mb-3">
            Order Timeline
          </h3>
          <ul className="space-y-3 text-xs">
            {order.statusHistory.map((entry, idx) => (
              <li
                key={idx}
                className="border-l-2 border-border-strong pl-3"
              >
                <p className="font-medium capitalize text-foreground">
                  {entry.status.replace(/_/g, " ")}
                </p>
                {entry.note && <p className="text-muted mt-0.5">{entry.note}</p>}
                <p className="text-[10px] text-muted mt-0.5">
                  {new Date(entry.createdAt).toLocaleString("en-IN")}
                </p>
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
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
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
          <div className="py-12 text-center text-sm text-muted">
            Verifying tracking token...
          </div>
        }
      >
        <GuestOrderTracker searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
