"use client";

import { useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { MapPin, MessageCircle, Truck } from "lucide-react";
import { adminQueryKeys } from "@/lib/admin/queries";
import {
  updateFooterBusinessDetailsAction,
  updateShippingConfigAction,
  updateWhatsAppConfigAction,
} from "@/actions/admin-settings";
import {
  formatWhatsAppDisplay,
  tryNormalizeWhatsAppNumber,
} from "@/lib/whatsapp";

export function AdminSettingsClient({
  initialThresholdPaise,
  initialShippingPaise,
  initialWhatsappNumber,
  initialWhatsappEnabled,
  initialWhatsappStoreNote,
  initialBusinessDetails,
}: {
  initialThresholdPaise: number;
  initialShippingPaise: number;
  initialWhatsappNumber: string;
  initialWhatsappEnabled: boolean;
  initialWhatsappStoreNote: string;
  initialBusinessDetails: {
    address: string;
    phone: string;
    email: string;
    hours: string;
    mapUrl: string;
  };
}) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const [thresholdInr, setThresholdInr] = useState(
    String(Math.round(initialThresholdPaise / 100))
  );
  const [shippingInr, setShippingInr] = useState(
    String(Math.round(initialShippingPaise / 100))
  );
  const [shippingMessage, setShippingMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [whatsappNumber, setWhatsappNumber] = useState(
    initialWhatsappNumber ? formatWhatsAppDisplay(initialWhatsappNumber) : ""
  );
  const [whatsappEnabled, setWhatsappEnabled] = useState(
    initialWhatsappEnabled
  );
  const [whatsappStoreNote, setWhatsappStoreNote] = useState(
    initialWhatsappStoreNote
  );
  const [waMessage, setWaMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const [bizAddress, setBizAddress] = useState(initialBusinessDetails.address);
  const [bizPhone, setBizPhone] = useState(initialBusinessDetails.phone);
  const [bizEmail, setBizEmail] = useState(initialBusinessDetails.email);
  const [bizHours, setBizHours] = useState(initialBusinessDetails.hours);
  const [bizMapUrl, setBizMapUrl] = useState(initialBusinessDetails.mapUrl);
  const [bizMessage, setBizMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const previewDigits = tryNormalizeWhatsAppNumber(whatsappNumber);

  function handleSaveShipping(e: React.FormEvent) {
    e.preventDefault();
    setShippingMessage(null);
    startTransition(async () => {
      const res = await updateShippingConfigAction({
        freeShippingThresholdPaise: Math.round(
          (Number.parseFloat(thresholdInr) || 0) * 100
        ),
        standardShippingPaise: Math.round(
          (Number.parseFloat(shippingInr) || 0) * 100
        ),
      });
      if (!res.success) {
        setShippingMessage({ type: "err", text: res.error.message });
        return;
      }
      setShippingMessage({ type: "ok", text: "Shipping settings saved." });
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.settings(),
      });
    });
  }

  function handleSaveWhatsApp(e: React.FormEvent) {
    e.preventDefault();
    setWaMessage(null);
    startTransition(async () => {
      const res = await updateWhatsAppConfigAction({
        whatsappNumber,
        enabled: whatsappEnabled,
        storeNote: whatsappStoreNote,
      });
      if (!res.success) {
        setWaMessage({ type: "err", text: res.error.message });
        return;
      }

      if (res.data.whatsappNumber) {
        setWhatsappNumber(formatWhatsAppDisplay(res.data.whatsappNumber));
      }
      setWhatsappEnabled(res.data.enabled);
      setWaMessage({
        type: "ok",
        text: res.data.enabled
          ? `WhatsApp orders active on ${formatWhatsAppDisplay(res.data.whatsappNumber)}.`
          : "WhatsApp order settings saved (currently disabled).",
      });
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.settings(),
      });
    });
  }

  function handleSaveBusinessDetails(e: React.FormEvent) {
    e.preventDefault();
    setBizMessage(null);
    startTransition(async () => {
      const res = await updateFooterBusinessDetailsAction({
        address: bizAddress,
        phone: bizPhone,
        email: bizEmail,
        hours: bizHours,
        mapUrl: bizMapUrl,
      });
      if (!res.success) {
        setBizMessage({ type: "err", text: res.error.message });
        return;
      }
      setBizMessage({
        type: "ok",
        text: "Store contact & location details saved. Footer and Contact page updated.",
      });
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.settings(),
      });
    });
  }

  return (
    <div className="max-w-5xl space-y-6">
      {/* WhatsApp Order Configuration */}
      <form
        onSubmit={handleSaveWhatsApp}
        className="rounded-[10px] border border-border bg-cream-light p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#25D366]/15 text-[#128C7E]">
              <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <div>
              <h2 className="font-serif text-xl text-foreground leading-none">
                WhatsApp Order Settings
              </h2>
              <p className="mt-1 text-xs text-muted">
                Storefront orders and direct WhatsApp help links route to this WhatsApp Business number.
              </p>
            </div>
          </div>

          <span
            className={
              whatsappEnabled && previewDigits
                ? "rounded-full bg-[#25D366]/15 px-3 py-1 text-[11px] font-medium text-[#128C7E]"
                : "rounded-full bg-ivory px-3 py-1 text-[11px] font-medium text-muted"
            }
          >
            {whatsappEnabled && previewDigits
              ? "Active"
              : previewDigits
                ? "Disabled"
                : "Not Configured"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="st-whatsapp-number"
              className="block text-xs font-medium text-foreground mb-1.5"
            >
              Store WhatsApp Number (with country code)
            </label>
            <input
              id="st-whatsapp-number"
              type="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full rounded-[6px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
            />
            <p className="mt-1.5 text-[11px] text-muted">
              {previewDigits
                ? `Orders will open: https://wa.me/${previewDigits}`
                : "10-digit Indian numbers default to +91 automatically."}
            </p>
          </div>

          <div>
            <label
              htmlFor="st-whatsapp-note"
              className="block text-xs font-medium text-foreground mb-1.5"
            >
              Checkout Note (optional)
            </label>
            <input
              id="st-whatsapp-note"
              type="text"
              maxLength={240}
              value={whatsappStoreNote}
              onChange={(e) => setWhatsappStoreNote(e.target.value)}
              placeholder="e.g. Pay via UPI / Bank Transfer after confirmation on WhatsApp"
              className="w-full rounded-[6px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
            />
            <p className="mt-1.5 text-[11px] text-muted">
              Shown to customers at checkout and appended to the WhatsApp order message.
            </p>
          </div>
        </div>

        <label className="inline-flex items-center gap-2.5 text-xs text-foreground cursor-pointer select-none">
          <input
            type="checkbox"
            checked={whatsappEnabled}
            onChange={(e) => setWhatsappEnabled(e.target.checked)}
            className="h-4 w-4 accent-chocolate rounded"
          />
          <span>Enable WhatsApp Order Checkout on storefront</span>
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
          <div className="min-h-[16px]">
            {waMessage && (
              <p
                role={waMessage.type === "err" ? "alert" : "status"}
                className={
                  waMessage.type === "err"
                    ? "text-xs text-[#8A2C2C]"
                    : "text-xs text-[#128C7E] font-medium"
                }
              >
                {waMessage.text}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-[6px] bg-chocolate px-5 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
          >
            {isPending ? "Saving..." : "Save WhatsApp Settings"}
          </button>
        </div>
      </form>

      {/* Shipping Configuration */}
      <form
        onSubmit={handleSaveShipping}
        className="rounded-[10px] border border-border bg-cream-light p-6 space-y-5"
      >
        <div className="flex items-center gap-3 border-b border-border/70 pb-4">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-chocolate/10 text-chocolate">
            <Truck className="h-4 w-4" strokeWidth={1.8} />
          </span>
          <div>
            <h2 className="font-serif text-xl text-foreground leading-none">
              Shipping Configuration
            </h2>
            <p className="mt-1 text-xs text-muted">
              Set the free shipping threshold and standard shipping fee shown at checkout and Contact Us.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="st-threshold"
              className="block text-xs font-medium text-foreground mb-1.5"
            >
              Free Shipping Threshold (INR)
            </label>
            <input
              id="st-threshold"
              type="number"
              min="0"
              value={thresholdInr}
              onChange={(e) => setThresholdInr(e.target.value)}
              className="w-full rounded-[6px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
            />
          </div>
          <div>
            <label
              htmlFor="st-fee"
              className="block text-xs font-medium text-foreground mb-1.5"
            >
              Standard Shipping Fee (INR)
            </label>
            <input
              id="st-fee"
              type="number"
              min="0"
              value={shippingInr}
              onChange={(e) => setShippingInr(e.target.value)}
              className="w-full rounded-[6px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
          <div className="min-h-[16px]">
            {shippingMessage && (
              <p
                role={shippingMessage.type === "err" ? "alert" : "status"}
                className={
                  shippingMessage.type === "err"
                    ? "text-xs text-[#8A2C2C]"
                    : "text-xs text-[#128C7E] font-medium"
                }
              >
                {shippingMessage.text}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-[6px] bg-chocolate px-5 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
          >
            {isPending ? "Saving..." : "Save Shipping Settings"}
          </button>
        </div>
      </form>

      {/* Store Contact & Location (Footer & Contact Page) */}
      <form
        onSubmit={handleSaveBusinessDetails}
        className="rounded-[10px] border border-border bg-cream-light p-6 space-y-5"
      >
        <div className="flex items-center gap-3 border-b border-border/70 pb-4">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-chocolate/10 text-chocolate">
            <MapPin className="h-4 w-4" strokeWidth={1.8} />
          </span>
          <div>
            <h2 className="font-serif text-xl text-foreground leading-none">
              Store Contact &amp; Location
            </h2>
            <p className="mt-1 text-xs text-muted">
              Displayed in the storefront footer and on the Contact Us page. Leave any field blank to hide it.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label
              htmlFor="st-biz-address"
              className="block text-xs font-medium text-foreground mb-1.5"
            >
              Store Address / Location
            </label>
            <textarea
              id="st-biz-address"
              rows={2}
              maxLength={300}
              value={bizAddress}
              onChange={(e) => setBizAddress(e.target.value)}
              placeholder="e.g. 142 Heritage Lane, Calicut, Kerala 673001"
              className="w-full rounded-[6px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
            />
          </div>

          <div>
            <label
              htmlFor="st-biz-phone"
              className="block text-xs font-medium text-foreground mb-1.5"
            >
              Phone Number
            </label>
            <input
              id="st-biz-phone"
              type="tel"
              maxLength={40}
              value={bizPhone}
              onChange={(e) => setBizPhone(e.target.value)}
              placeholder="e.g. +91 98765 43210"
              className="w-full rounded-[6px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
            />
          </div>

          <div>
            <label
              htmlFor="st-biz-email"
              className="block text-xs font-medium text-foreground mb-1.5"
            >
              Support Email
            </label>
            <input
              id="st-biz-email"
              type="email"
              maxLength={120}
              value={bizEmail}
              onChange={(e) => setBizEmail(e.target.value)}
              placeholder="e.g. care@zaviacasa.com"
              className="w-full rounded-[6px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
            />
          </div>

          <div>
            <label
              htmlFor="st-biz-hours"
              className="block text-xs font-medium text-foreground mb-1.5"
            >
              Business Hours
            </label>
            <input
              id="st-biz-hours"
              type="text"
              maxLength={120}
              value={bizHours}
              onChange={(e) => setBizHours(e.target.value)}
              placeholder="e.g. Mon – Sat, 10:00 AM – 7:00 PM"
              className="w-full rounded-[6px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
            />
          </div>

          <div>
            <label
              htmlFor="st-biz-map"
              className="block text-xs font-medium text-foreground mb-1.5"
            >
              Google Maps Link (optional)
            </label>
            <input
              id="st-biz-map"
              type="url"
              maxLength={500}
              value={bizMapUrl}
              onChange={(e) => setBizMapUrl(e.target.value)}
              placeholder="https://maps.google.com/..."
              className="w-full rounded-[6px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
          <div className="min-h-[16px]">
            {bizMessage && (
              <p
                role={bizMessage.type === "err" ? "alert" : "status"}
                className={
                  bizMessage.type === "err"
                    ? "text-xs text-[#8A2C2C]"
                    : "text-xs text-[#128C7E] font-medium"
                }
              >
                {bizMessage.text}
              </p>
            )}
          </div>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-[6px] bg-chocolate px-5 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
          >
            {isPending ? "Saving..." : "Save Contact & Location"}
          </button>
        </div>
      </form>
    </div>
  );
}
