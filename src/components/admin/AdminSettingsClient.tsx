"use client";

import { useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";
import { adminQueryKeys } from "@/lib/admin/queries";
import {
  updateShippingConfigAction,
  updateWhatsAppConfigAction,
} from "@/actions/admin-settings";
import { retryEmailOutboxAction } from "@/actions/admin-orders";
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
}: {
  initialThresholdPaise: number;
  initialShippingPaise: number;
  initialWhatsappNumber: string;
  initialWhatsappEnabled: boolean;
  initialWhatsappStoreNote: string;
}) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const [thresholdInr, setThresholdInr] = useState(
    String(Math.round(initialThresholdPaise / 100))
  );
  const [shippingInr, setShippingInr] = useState(
    String(Math.round(initialShippingPaise / 100))
  );
  const [message, setMessage] = useState<string | null>(null);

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

  const [outboxMsg, setOutboxMsg] = useState<string | null>(null);

  const previewDigits = tryNormalizeWhatsAppNumber(whatsappNumber);

  function handleSaveShipping(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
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
        setMessage(res.error.message);
        return;
      }
      setMessage("Shipping settings saved.");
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

  function handleRetryOutbox() {
    setOutboxMsg(null);
    startTransition(async () => {
      const res = await retryEmailOutboxAction();
      if (!res.success) {
        setOutboxMsg(res.error.message);
        return;
      }
      setOutboxMsg(
        `Processed outbox: ${res.data.sent} sent, ${res.data.failed} failed.`
      );
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.settings(),
      });
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.overview(),
      });
    });
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* WhatsApp Order Configuration */}
      <form
        onSubmit={handleSaveWhatsApp}
        className="rounded-[8px] border border-border bg-cream-light p-5 space-y-4 lg:col-span-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#25D366]/15 text-[#128C7E]">
              <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <div>
              <h2 className="font-serif text-xl text-foreground leading-none">
                WhatsApp Order Settings
              </h2>
              <p className="mt-1 text-[11px] text-muted">
                All storefront product orders are recorded in Admin Orders and sent to this WhatsApp Business number.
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
              className="block text-xs font-medium mb-1"
            >
              Store WhatsApp Number (with country code)
            </label>
            <input
              id="st-whatsapp-number"
              type="tel"
              value={whatsappNumber}
              onChange={(e) => setWhatsappNumber(e.target.value)}
              placeholder="+91 98765 43210"
              className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
            />
            <p className="mt-1 text-[11px] text-muted">
              {previewDigits
                ? `Orders will open: https://wa.me/${previewDigits}`
                : "10-digit Indian numbers default to +91 automatically."}
            </p>
          </div>

          <div>
            <label
              htmlFor="st-whatsapp-note"
              className="block text-xs font-medium mb-1"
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
              className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
            />
            <p className="mt-1 text-[11px] text-muted">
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

        <div>
          <button
            type="submit"
            disabled={isPending}
            className="rounded-[5px] bg-chocolate px-5 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
          >
            {isPending ? "Saving..." : "Save WhatsApp Settings"}
          </button>
        </div>
      </form>

      {/* Shipping Configuration */}
      <form
        onSubmit={handleSaveShipping}
        className="rounded-[8px] border border-border bg-cream-light p-5 space-y-4"
      >
        <h2 className="font-serif text-xl text-foreground">
          Shipping Configuration
        </h2>
        <div>
          <label
            htmlFor="st-threshold"
            className="block text-xs font-medium mb-1"
          >
            Free Shipping Threshold (INR)
          </label>
          <input
            id="st-threshold"
            type="number"
            min="0"
            value={thresholdInr}
            onChange={(e) => setThresholdInr(e.target.value)}
            className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label htmlFor="st-fee" className="block text-xs font-medium mb-1">
            Standard Shipping Fee (INR)
          </label>
          <input
            id="st-fee"
            type="number"
            min="0"
            value={shippingInr}
            onChange={(e) => setShippingInr(e.target.value)}
            className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
          />
        </div>
        {message && <p className="text-xs text-foreground">{message}</p>}
        <button
          type="submit"
          disabled={isPending}
          className="rounded-[5px] bg-chocolate px-5 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
        >
          {isPending ? "Saving..." : "Save Settings"}
        </button>
      </form>

      {/* Brevo Email Outbox */}
      <div className="rounded-[8px] border border-border bg-cream-light p-5 space-y-4">
        <h2 className="font-serif text-xl text-foreground">
          Brevo Email Outbox
        </h2>
        <p className="text-xs text-muted">
          Pending or retryable failed transactional emails are queued in{" "}
          <code>email_outbox</code> and deduplicated per order status.
        </p>
        {outboxMsg && <p className="text-xs text-foreground">{outboxMsg}</p>}
        <button
          type="button"
          disabled={isPending}
          onClick={handleRetryOutbox}
          className="rounded-[5px] border border-border-strong px-4 py-2 text-xs font-medium text-foreground hover:border-chocolate"
        >
          Process Pending Outbox
        </button>
      </div>
    </div>
  );
}
