"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShoppingBag,
  ArrowRight,
  Check,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MapPin,
  Plus,
  MessageCircle,
  Copy,
  ExternalLink,
} from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { useAuthModal } from "@/components/storefront/AuthModalProvider";
import type { UserAddressRecord } from "@/actions/addresses";
import {
  createOrderAction,
  type CreateOrderResult,
} from "@/actions/checkout";
import { cn, formatMoney } from "@/lib/utils";

interface CheckoutFormProps {
  initialFullName?: string;
  initialEmail?: string;
  initialPhone?: string;
  savedAddresses?: UserAddressRecord[];
  whatsappEnabled?: boolean;
  whatsappNumberDisplay?: string;
  whatsappStoreNote?: string;
}

type CheckoutUiState =
  | { kind: "idle" }
  | { kind: "processing"; message: string }
  | {
      kind: "success";
      order: CreateOrderResult;
    }
  | { kind: "failed"; message: string };

export function CheckoutForm({
  initialFullName = "",
  initialEmail = "",
  initialPhone = "",
  savedAddresses = [],
  whatsappEnabled = false,
  whatsappNumberDisplay = "",
  whatsappStoreNote = "",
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

  const defaultSavedAddress =
    savedAddresses.find((a) => a.is_default) ?? savedAddresses[0] ?? null;

  const [isPending, startTransition] = useTransition();
  const [idempotencyKey, setIdempotencyKey] = useState(() =>
    crypto.randomUUID()
  );
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    defaultSavedAddress?.id ?? "new"
  );

  const [fullName, setFullName] = useState(
    defaultSavedAddress?.full_name ?? initialFullName
  );
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState(
    defaultSavedAddress?.phone ?? initialPhone
  );
  const [addressLine1, setAddressLine1] = useState(
    defaultSavedAddress?.address_line1 ?? ""
  );
  const [landmark, setLandmark] = useState(
    defaultSavedAddress?.landmark ?? ""
  );
  const [city, setCity] = useState(defaultSavedAddress?.city ?? "");
  const [district, setDistrict] = useState(defaultSavedAddress?.district ?? "");
  const [state, setState] = useState(defaultSavedAddress?.state ?? "");
  const [pinCode, setPinCode] = useState(
    defaultSavedAddress?.postal_code ?? ""
  );

  function selectSavedAddress(addr: UserAddressRecord) {
    setSelectedAddressId(addr.id);
    setFullName(addr.full_name);
    setPhone(addr.phone);
    setAddressLine1(addr.address_line1);
    setLandmark(addr.landmark ?? "");
    setCity(addr.city);
    setDistrict(addr.district);
    setState(addr.state);
    setPinCode(addr.postal_code);
    setFieldErrors({});
  }

  function selectNewAddress() {
    setSelectedAddressId("new");
    setFullName(initialFullName);
    setPhone(initialPhone);
    setAddressLine1("");
    setLandmark("");
    setCity("");
    setDistrict("");
    setState("");
    setPinCode("");
    setFieldErrors({});
  }

  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [checkoutState, setCheckoutState] = useState<CheckoutUiState>({
    kind: "idle",
  });

  const shippingPaise = !shippingConfig
    ? 0
    : subtotalPaise >= shippingConfig.freeShippingThresholdPaise
      ? 0
      : shippingConfig.standardShippingPaise;
  const estimatedTotalPaise = subtotalPaise + shippingPaise;

  async function handleCopyMessage(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 2500);
    } catch {
      // Ignore clipboard failures
    }
  }

  if (checkoutState.kind === "success") {
    const { order } = checkoutState;

    return (
      <div className="mx-auto max-w-2xl rounded-[12px] bg-ivory p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-3">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#25D366]/15 text-[#128C7E]">
            <CheckCircle2 className="h-7 w-7" strokeWidth={1.6} />
          </div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#128C7E] font-medium">
            WhatsApp Order Recorded
          </p>
          <h2 className="font-serif text-3xl text-foreground">
            Thank you, {fullName || "Guest"}
          </h2>
          <p className="text-sm text-muted max-w-md mx-auto">
            Order <strong className="text-foreground">#{order.orderNumber}</strong>{" "}
            for{" "}
            <strong className="text-foreground">
              {formatMoney(order.totalPaise, "INR")}
            </strong>{" "}
            has been saved. Send your pre-filled order message on WhatsApp to{" "}
            <span className="font-medium text-foreground">
              {order.whatsappNumberDisplay}
            </span>{" "}
            to complete confirmation.
          </p>
        </div>

        {/* Primary WhatsApp Launch Card */}
        <div className="rounded-[10px] bg-white p-5 space-y-4 ring-1 ring-[#128C7E]/25">
          <div className="flex flex-col sm:flex-row gap-3">
            <a
              href={order.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-2 rounded-[6px] bg-[#1B6B46] px-5 py-3 text-sm font-medium text-white hover:bg-[#145335] transition-colors"
            >
              <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
              <span>Send Order on WhatsApp</span>
              <ExternalLink className="h-3.5 w-3.5 opacity-80" />
            </a>

            <button
              type="button"
              onClick={() => void handleCopyMessage(order.whatsappMessage)}
              className="inline-flex items-center justify-center gap-2 rounded-[6px] bg-ivory px-4 py-3 text-xs font-medium text-foreground hover:bg-beige transition-colors cursor-pointer"
            >
              {copiedMessage ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#128C7E]" />
                  <span>Copied Message</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Details</span>
                </>
              )}
            </button>
          </div>

          {order.items.length > 0 && (
            <div className="pt-2 space-y-2 text-xs">
              <div className="h-px w-full bg-sand" />
              <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted pt-1">
                Order Items
              </p>
              <ul className="space-y-1.5">
                {order.items.map((item, idx) => (
                  <li key={idx} className="flex justify-between gap-3">
                    <span className="text-foreground/90">
                      {item.productName} ({item.variantColor} /{" "}
                      {item.variantSize}) × {item.quantity}
                    </span>
                    <span className="font-medium text-foreground shrink-0">
                      {formatMoney(item.lineTotalPaise, "INR")}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {order.guestTrackingPath && (
          <div className="rounded-[8px] bg-white p-4 text-left text-xs space-y-1.5 ring-1 ring-taupe/30">
            <p className="font-medium text-foreground">
              Private Guest Tracking Link
            </p>
            <p className="text-muted">
              Save this private link to check your order status anytime without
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

        <div className="pt-1 flex flex-wrap justify-center gap-3">
          {!order.isGuest && (
            <Link
              href="/account"
              className="rounded-[5px] bg-chocolate px-6 py-2.5 text-xs font-medium text-cream-light hover:bg-espresso transition-colors"
            >
              View in My Account
            </Link>
          )}
          <Link
            href="/shop"
            className="rounded-[5px] bg-white px-6 py-2.5 text-xs font-medium text-foreground ring-1 ring-taupe/45 hover:ring-chocolate transition-colors"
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
    if (isPending || checkoutState.kind === "processing" || !whatsappEnabled) {
      return;
    }

    setFieldErrors({});
    setCheckoutState({
      kind: "processing",
      message: "Creating your order & preparing WhatsApp message...",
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
        setCheckoutState({ kind: "failed", message: result.error.message });
        return;
      }

      clearCartAfterOrder();
      setIdempotencyKey(crypto.randomUUID());
      setCheckoutState({
        kind: "success",
        order: result.data,
      });

      try {
        window.open(result.data.whatsappUrl, "_blank", "noopener,noreferrer");
      } catch {
        // Fallback button is rendered on the success view
      }
    });
  }

  function renderFieldError(name: string) {
    const msgs = fieldErrors[name];
    if (!msgs || msgs.length === 0) return null;
    return <p className="mt-1 text-[11px] text-[#8A2C2C]">{msgs[0]}</p>;
  }

  const isBusy = isPending || checkoutState.kind === "processing";

  const inputClass =
    "w-full rounded-[6px] bg-white px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted ring-1 ring-taupe/40 focus:ring-2 focus:ring-chocolate/40 focus:outline-none transition-shadow";

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-start"
    >
      {/* Left: Shipping Details */}
      <div className="lg:col-span-7 rounded-[12px] bg-ivory p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-2xl sm:text-[28px] leading-tight text-foreground">
              {isAuthenticated ? "Customer Checkout" : "Guest Checkout"}
            </h2>
            <p className="text-xs text-muted mt-1">
              {isAuthenticated
                ? "Signed in — this order will be saved to your account."
                : "No account required. You will receive a private tracking link."}
            </p>
          </div>
          {!isAuthenticated && (
            <button
              type="button"
              onClick={() => openAuthModal("login", "/checkout")}
              className="rounded-[6px] bg-white px-3.5 py-2 text-xs font-medium text-foreground ring-1 ring-taupe/45 hover:bg-chocolate hover:text-cream-light hover:ring-chocolate transition-colors cursor-pointer"
            >
              Sign in instead
            </button>
          )}
        </div>
        <div className="h-px w-full bg-sand" />

        {savedAddresses.length > 0 && (
          <div className="space-y-3 rounded-[8px] bg-beige/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                <MapPin className="h-3.5 w-3.5 text-chocolate" />
                <span>Select Saved Address</span>
              </span>
              <Link
                href="/account"
                className="text-[11px] font-medium text-chocolate underline underline-offset-4 hover:text-espresso"
              >
                Manage Addresses
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {savedAddresses.map((addr) => {
                const isSelected = selectedAddressId === addr.id;
                return (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => selectSavedAddress(addr)}
                    className={cn(
                      "rounded-[7px] bg-white p-3.5 text-left transition-all cursor-pointer",
                      isSelected
                        ? "ring-2 ring-chocolate shadow-xs"
                        : "ring-1 ring-taupe/35 hover:ring-chocolate/60"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="rounded-full bg-ivory px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-foreground">
                          {addr.label}
                        </span>
                        {addr.is_default && (
                          <span className="text-[10px] font-medium text-chocolate">
                            Default
                          </span>
                        )}
                      </span>
                      {isSelected && (
                        <span className="flex h-4 w-4 items-center justify-center rounded-full bg-chocolate text-cream-light">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-foreground">
                      {addr.full_name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted line-clamp-2 leading-relaxed">
                      {addr.address_line1}
                      {addr.landmark ? `, ${addr.landmark}` : ""}, {addr.city},{" "}
                      {addr.state} — {addr.postal_code}
                    </p>
                    <p className="mt-1 text-[11px] text-foreground/80">
                      {addr.phone}
                    </p>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={selectNewAddress}
                className={cn(
                  "rounded-[7px] bg-white/70 p-3.5 flex flex-col items-center justify-center gap-1.5 text-xs font-medium text-foreground transition-all cursor-pointer min-h-[104px]",
                  selectedAddressId === "new"
                    ? "ring-2 ring-chocolate bg-white"
                    : "ring-1 ring-dashed ring-taupe/50 hover:ring-chocolate/60"
                )}
              >
                <Plus className="h-4 w-4 text-chocolate" />
                <span>Use a Different Address</span>
              </button>
            </div>
          </div>
        )}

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
              placeholder="Enter recipient full name"
              className={inputClass}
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
              placeholder="Enter email address"
              className={inputClass}
            />
            {renderFieldError("email")}
          </div>

          <div>
            <label htmlFor="co-phone" className="block text-xs font-medium text-foreground mb-1.5">
              Mobile Number *
            </label>
            <input
              id="co-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              placeholder="Enter mobile number"
              className={inputClass}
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
              placeholder="Enter house, flat, building, and street"
              className={inputClass}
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
              placeholder="Enter nearby landmark"
              className={inputClass}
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
              placeholder="Enter city"
              className={inputClass}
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
              placeholder="Enter district"
              className={inputClass}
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
              placeholder="Enter state"
              className={inputClass}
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
              onChange={(e) => setPinCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              required
              placeholder="Enter 6-digit PIN code"
              className={inputClass}
            />
            {renderFieldError("pinCode")}
          </div>
        </div>
      </div>

      {/* Right: Order Summary & Payment */}
      <aside className="lg:col-span-5 lg:sticky lg:top-24">
        <div className="rounded-[12px] bg-ivory p-6 sm:p-7 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-2xl text-foreground">
              Order Summary
            </h2>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-chocolate">
              {items.reduce((sum, i) => sum + i.quantity, 0)}{" "}
              {items.reduce((sum, i) => sum + i.quantity, 0) === 1
                ? "item"
                : "items"}
            </span>
          </div>

          <ul className="space-y-2.5 max-h-72 overflow-y-auto pr-0.5">
            {items.map((item) => (
              <li
                key={item.variantId}
                className="rounded-[8px] bg-white p-3 flex items-center gap-3.5"
              >
                <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-[6px] bg-ivory">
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
                  <p className="mt-0.5 text-xs text-muted">
                    {item.color} • {item.size} × {item.quantity}
                  </p>
                </div>
                <span className="text-sm font-semibold text-foreground shrink-0">
                  {formatMoney(item.unitPricePaise * item.quantity, "INR")}
                </span>
              </li>
            ))}
          </ul>

          <div className="rounded-[8px] bg-white p-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Subtotal</span>
              <span className="text-foreground font-medium">
                {formatMoney(subtotalPaise, "INR")}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Shipping</span>
              <span className="text-foreground font-medium">
                {shippingPaise === 0
                  ? "Free"
                  : formatMoney(shippingPaise, "INR")}
              </span>
            </div>
            <div className="h-px w-full bg-sand my-1" />
            <div className="flex justify-between text-base font-semibold">
              <span className="text-foreground">Order Total</span>
              <span className="text-foreground">
                {formatMoney(estimatedTotalPaise, "INR")}
              </span>
            </div>
          </div>

          {/* WhatsApp Order Flow Card */}
          <div className="rounded-[8px] bg-white p-3.5 space-y-1.5 ring-1 ring-[#128C7E]/25">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#128C7E]">
              <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.8} />
              <span>Order via WhatsApp</span>
            </div>
            <p className="text-[11.5px] leading-relaxed text-muted">
              {whatsappEnabled
                ? `Your order is saved with a tracking ID and sent directly to our WhatsApp desk${whatsappNumberDisplay ? ` (${whatsappNumberDisplay})` : ""} for instant confirmation.`
                : "WhatsApp ordering is currently unavailable. Please configure the WhatsApp Business number in Admin Settings."}
            </p>
            {whatsappStoreNote && whatsappEnabled && (
              <p className="text-[11px] font-medium text-foreground/85 pt-0.5">
                {whatsappStoreNote}
              </p>
            )}
          </div>

          {checkoutState.kind === "processing" && (
            <div className="flex items-center gap-2 rounded-[6px] bg-white p-3 text-xs text-foreground ring-1 ring-taupe/35">
              <Loader2 className="h-4 w-4 animate-spin shrink-0 text-[#128C7E]" />
              <span>{checkoutState.message}</span>
            </div>
          )}

          {checkoutState.kind === "failed" && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[6px] bg-[#FDF4F4] p-3 text-xs text-[#8A2C2C] ring-1 ring-[#8A2C2C]/25"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{checkoutState.message}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isBusy || !whatsappEnabled}
            className="w-full inline-flex items-center justify-center gap-2 rounded-[6px] bg-[#1B6B46] py-3.5 text-sm font-medium text-white hover:bg-[#145335] transition-colors disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
          >
            <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
            <span>
              {isBusy
                ? "Creating Order..."
                : `Order on WhatsApp (${formatMoney(estimatedTotalPaise, "INR")})`}
            </span>
          </button>
        </div>
      </aside>
    </form>
  );
}
