"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShieldCheck,
  ShoppingBag,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { useAuthModal } from "@/components/storefront/AuthModalProvider";
import {
  cancelPendingOrderPaymentAction,
  createOrderAction,
  type CreateOrderResult,
} from "@/actions/checkout";
import { formatMoney } from "@/lib/utils";

interface RazorpayHandlerResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (
    event: "payment.failed",
    handler: (resp: { error?: { description?: string } }) => void
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayCheckoutInstance;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

interface CheckoutFormProps {
  initialFullName?: string;
  initialEmail?: string;
  initialPhone?: string;
}

type PaymentUiState =
  | { kind: "idle" }
  | { kind: "processing"; message: string }
  | {
      kind: "success";
      order: CreateOrderResult;
      finalOrderStatus: string;
    }
  | { kind: "failed"; message: string };

export function CheckoutForm({
  initialFullName = "",
  initialEmail = "",
  initialPhone = "",
}: CheckoutFormProps) {
  const {
    items,
    subtotalPaise,
    shippingConfig,
    isAuthenticated,
    isLoading,
    clearCartAfterOrder,
  } = useCart();
  const { openAuthModal } = useAuthModal();

  const [isPending, startTransition] = useTransition();
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    crypto.randomUUID()
  );

  const [fullName, setFullName] = useState(initialFullName);
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState(initialPhone);
  const [addressLine1, setAddressLine1] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [state, setState] = useState("");
  const [pinCode, setPinCode] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [paymentState, setPaymentState] = useState<PaymentUiState>({
    kind: "idle",
  });

  const shippingPaise = !shippingConfig
    ? 0
    : subtotalPaise >= shippingConfig.freeShippingThresholdPaise
      ? 0
      : shippingConfig.standardShippingPaise;
  const estimatedTotalPaise = subtotalPaise + shippingPaise;

  if (paymentState.kind === "success") {
    const { order, finalOrderStatus } = paymentState;
    const isReconciliation = finalOrderStatus === "reconciliation_required";

    return (
      <div className="mx-auto max-w-xl rounded-[8px] border border-border bg-cream-light p-6 sm:p-8 text-center space-y-4">
        <CheckCircle2
          className="mx-auto h-10 w-10 text-chocolate"
          strokeWidth={1.5}
        />
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          {isReconciliation ? "Payment Received — Under Review" : "Order Confirmed"}
        </p>
        <h2 className="font-serif text-3xl text-foreground">
          Thank you, {fullName || "Guest"}
        </h2>
        <p className="text-sm text-muted">
          Order <strong className="text-foreground">{order.orderNumber}</strong>{" "}
          for{" "}
          <strong className="text-foreground">
            {formatMoney(order.totalPaise, "INR")}
          </strong>{" "}
          {isReconciliation
            ? "was captured after the reservation window expired. Our team will verify stock or issue a prompt refund."
            : "has been verified and confirmed."}
        </p>

        {order.guestTrackingPath && (
          <div className="rounded-[6px] border border-border-strong bg-ivory p-4 text-left text-xs space-y-2">
            <p className="font-medium text-foreground">
              Private Guest Tracking Link
            </p>
            <p className="text-muted">
              Save this private link to check your order status securely without
              signing in:
            </p>
            <Link
              href={order.guestTrackingPath}
              className="block break-all font-medium text-chocolate underline underline-offset-4"
            >
              {order.guestTrackingPath}
            </Link>
          </div>
        )}

        <div className="pt-2 flex flex-wrap justify-center gap-3">
          {!order.isGuest && (
            <Link
              href="/account"
              className="rounded-[5px] bg-chocolate px-6 py-2.5 text-xs font-medium text-cream-light hover:bg-espresso"
            >
              View in My Account
            </Link>
          )}
          <Link
            href="/shop"
            className="rounded-[5px] border border-border-strong px-6 py-2.5 text-xs font-medium text-foreground hover:border-chocolate"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="py-16 text-center text-sm text-muted">
        Preparing checkout...
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-[8px] border border-border bg-cream-light px-6 py-16 text-center">
        <ShoppingBag
          className="mx-auto h-10 w-10 text-muted/60 mb-3"
          strokeWidth={1.3}
        />
        <h2 className="font-serif text-2xl text-foreground">
          Your shopping bag is empty
        </h2>
        <p className="mt-2 text-sm text-muted">
          Add pieces to your bag before proceeding to checkout.
        </p>
        <Link
          href="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-6 py-2.5 text-sm font-medium text-cream-light hover:bg-espresso"
        >
          <span>Browse Catalog</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isPending || paymentState.kind === "processing") return;

    setFieldErrors({});
    setPaymentState({
      kind: "processing",
      message: "Reserving inventory & initializing payment...",
    });

    startTransition(async () => {
      const result = await createOrderAction({
        idempotencyKey,
        fullName,
        email,
        phone,
        addressLine1,
        landmark,
        city,
        district,
        state,
        pinCode,
        items: items.map((i) => ({
          variantId: i.variantId,
          quantity: i.quantity,
        })),
      });

      if (!result.success) {
        setFieldErrors(result.error.fieldErrors ?? {});
        setPaymentState({ kind: "failed", message: result.error.message });
        return;
      }

      const orderData = result.data;
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        await cancelPendingOrderPaymentAction(orderData.razorpayOrderId);
        setIdempotencyKey(crypto.randomUUID());
        setPaymentState({
          kind: "failed",
          message:
            "Unable to load Razorpay Checkout. Your reserved items have been released.",
        });
        return;
      }

      const rzp = new window.Razorpay({
        key: orderData.razorpayKeyId,
        amount: orderData.totalPaise,
        currency: "INR",
        name: "ZAVIA CASA",
        description: `Order ${orderData.orderNumber}`,
        order_id: orderData.razorpayOrderId,
        prefill: {
          name: fullName,
          email,
          contact: phone,
        },
        theme: {
          color: "#2e2018",
        },
        modal: {
          ondismiss: async () => {
            await cancelPendingOrderPaymentAction(orderData.razorpayOrderId);
            setIdempotencyKey(crypto.randomUUID());
            setPaymentState({
              kind: "failed",
              message:
                "Payment window was closed before completion. You can retry when ready.",
            });
          },
        },
        handler: async (response: RazorpayHandlerResponse) => {
          setPaymentState({
            kind: "processing",
            message: "Verifying payment signature with server...",
          });

          try {
            const verifyRes = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(response),
            });
            const verifyJson = (await verifyRes.json()) as {
              success: boolean;
              data?: { order_status?: string };
              error?: { message?: string };
            };

            if (!verifyRes.ok || !verifyJson.success) {
              setPaymentState({
                kind: "failed",
                message:
                  verifyJson.error?.message ||
                  "Payment verification failed. Please contact support.",
              });
              return;
            }

            clearCartAfterOrder();
            setPaymentState({
              kind: "success",
              order: orderData,
              finalOrderStatus: verifyJson.data?.order_status ?? "confirmed",
            });
          } catch {
            setPaymentState({
              kind: "failed",
              message:
                "Network error while verifying payment. Please check your order status or retry.",
            });
          }
        },
      });

      rzp.on("payment.failed", async (resp) => {
        await cancelPendingOrderPaymentAction(orderData.razorpayOrderId);
        setIdempotencyKey(crypto.randomUUID());
        setPaymentState({
          kind: "failed",
          message:
            resp.error?.description ||
            "Payment failed. Your reserved stock has been released.",
        });
      });

      rzp.open();
    });
  }

  function renderFieldError(name: string) {
    const msgs = fieldErrors[name];
    if (!msgs || msgs.length === 0) return null;
    return <p className="mt-1 text-[11px] text-[#8A2C2C]">{msgs[0]}</p>;
  }

  const isBusy = isPending || paymentState.kind === "processing";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10"
    >
      {/* Left: Shipping Details */}
      <div className="lg:col-span-7 rounded-[8px] border border-border bg-cream-light p-5 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div>
            <h2 className="font-serif text-2xl text-foreground">
              {isAuthenticated ? "Customer Checkout" : "Guest Checkout"}
            </h2>
            <p className="text-xs text-muted mt-0.5">
              {isAuthenticated
                ? "Signed in — this order will be saved to your account."
                : "No account required. You will receive a private tracking link."}
            </p>
          </div>
          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => openAuthModal("login", "/checkout")}
              className="text-xs font-medium text-chocolate underline underline-offset-4 hover:text-espresso transition-colors"
            >
              Sign in instead
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label htmlFor="co-name" className="block text-xs font-medium text-foreground mb-1.5">
              Full Name *
            </label>
            <input
              id="co-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
              placeholder="Recipient full name"
              className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-chocolate focus:outline-none"
            />
            {renderFieldError("fullName")}
          </div>

          <div>
            <label htmlFor="co-email" className="block text-xs font-medium text-foreground mb-1.5">
              Email Address *
            </label>
            <input
              id="co-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="you@example.com"
              className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-chocolate focus:outline-none"
            />
            {renderFieldError("email")}
          </div>

          <div>
            <label htmlFor="co-phone" className="block text-xs font-medium text-foreground mb-1.5">
              Indian Mobile Number *
            </label>
            <input
              id="co-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              placeholder="+919876543210"
              className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-chocolate focus:outline-none"
            />
            {renderFieldError("phone")}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="co-address" className="block text-xs font-medium text-foreground mb-1.5">
              Street Address / House / Flat *
            </label>
            <input
              id="co-address"
              type="text"
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              required
              placeholder="House/Flat No., Building, Street"
              className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-chocolate focus:outline-none"
            />
            {renderFieldError("addressLine1")}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="co-landmark" className="block text-xs font-medium text-foreground mb-1.5">
              Landmark (optional)
            </label>
            <input
              id="co-landmark"
              type="text"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
              placeholder="Near park, school, or main road"
              className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-chocolate focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="co-city" className="block text-xs font-medium text-foreground mb-1.5">
              City *
            </label>
            <input
              id="co-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              required
              placeholder="City"
              className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-chocolate focus:outline-none"
            />
            {renderFieldError("city")}
          </div>

          <div>
            <label htmlFor="co-district" className="block text-xs font-medium text-foreground mb-1.5">
              District (optional)
            </label>
            <input
              id="co-district"
              type="text"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              placeholder="District"
              className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-chocolate focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="co-state" className="block text-xs font-medium text-foreground mb-1.5">
              State *
            </label>
            <input
              id="co-state"
              type="text"
              value={state}
              onChange={(e) => setState(e.target.value)}
              required
              placeholder="State"
              className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-chocolate focus:outline-none"
            />
            {renderFieldError("state")}
          </div>

          <div>
            <label htmlFor="co-pin" className="block text-xs font-medium text-foreground mb-1.5">
              PIN Code *
            </label>
            <input
              id="co-pin"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value)}
              required
              placeholder="6-digit PIN"
              className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-chocolate focus:outline-none"
            />
            {renderFieldError("pinCode")}
          </div>
        </div>
      </div>

      {/* Right: Order Summary & Payment */}
      <aside className="lg:col-span-5">
        <div className="rounded-[8px] border border-border bg-cream-light p-6 space-y-5">
          <h2 className="font-serif text-2xl text-foreground">
            Order Summary
          </h2>

          <ul className="divide-y divide-border max-h-72 overflow-y-auto pr-1">
            {items.map((item) => (
              <li key={item.variantId} className="py-3 flex gap-3">
                <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-[5px] border border-border bg-ivory">
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      fill
                      sizes="56px"
                      className="object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[9px] text-muted">
                      No image
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground line-clamp-1">
                    {item.productName}
                  </p>
                  <p className="text-xs text-muted">
                    {item.color} • {item.size} × {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-medium text-foreground shrink-0">
                  {formatMoney(item.unitPricePaise * item.quantity, "INR")}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-2 text-sm border-t border-border pt-4">
            <div className="flex justify-between">
              <span className="text-muted">Subtotal</span>
              <span className="text-foreground font-medium">
                {formatMoney(subtotalPaise, "INR")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Shipping</span>
              <span className="text-foreground">
                {shippingPaise === 0
                  ? "Free"
                  : formatMoney(shippingPaise, "INR")}
              </span>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-base font-medium">
              <span className="text-foreground">Payable Total</span>
              <span className="text-foreground">
                {formatMoney(estimatedTotalPaise, "INR")}
              </span>
            </div>
          </div>

          {paymentState.kind === "processing" && (
            <div className="flex items-center gap-2 rounded-[5px] border border-border-strong bg-ivory p-3 text-xs text-foreground">
              <Loader2 className="h-4 w-4 animate-spin shrink-0" />
              <span>{paymentState.message}</span>
            </div>
          )}

          {paymentState.kind === "failed" && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[5px] border border-[#8A2C2C]/30 bg-[#FDF4F4] p-3 text-xs text-[#8A2C2C]"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{paymentState.message}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isBusy}
            className="w-full rounded-[5px] bg-chocolate py-3 text-sm font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isBusy
              ? "Processing Payment..."
              : `Pay ${formatMoney(estimatedTotalPaise, "INR")}`}
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Secured by Razorpay • Verified on server</span>
          </p>
        </div>
      </aside>
    </form>
  );
}
