"use client";

import { useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { adminQueryKeys } from "@/lib/admin/queries";
import { updateShippingConfigAction } from "@/actions/admin-settings";
import { retryEmailOutboxAction } from "@/actions/admin-orders";

export function AdminSettingsClient({
  initialThresholdPaise,
  initialShippingPaise,
}: {
  initialThresholdPaise: number;
  initialShippingPaise: number;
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
  const [outboxMsg, setOutboxMsg] = useState<string | null>(null);

  function handleSave(e: React.FormEvent) {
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
      <form
        onSubmit={handleSave}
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
          className="rounded-[5px] bg-chocolate px-5 py-2 text-xs font-medium text-cream-light"
        >
          {isPending ? "Saving..." : "Save Settings"}
        </button>
      </form>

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
