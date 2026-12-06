"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { adminQueryKeys } from "@/lib/admin/queries";
import { updateOrderStatusAction } from "@/actions/admin-orders";
import {
  COURIER_PARTNERS,
  type AdminOrderStatus,
} from "@/lib/admin/order-rules";

interface OrderStatusFormProps {
  orderId: string;
  currentStatus: AdminOrderStatus;
  initialCourier?: string | null;
  initialTrackingId?: string | null;
  initialTrackingUrl?: string | null;
}

export function OrderStatusForm({
  orderId,
  currentStatus,
  initialCourier,
  initialTrackingId,
  initialTrackingUrl,
}: OrderStatusFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [toStatus, setToStatus] = useState<AdminOrderStatus>(currentStatus);
  const [courierName, setCourierName] = useState(
    initialCourier || COURIER_PARTNERS[0]
  );
  const [trackingId, setTrackingId] = useState(initialTrackingId || "");
  const [trackingUrl, setTrackingUrl] = useState(initialTrackingUrl || "");
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const result = await updateOrderStatusAction({
        orderId,
        toStatus,
        courierName: toStatus === "shipped" ? courierName : undefined,
        trackingId: toStatus === "shipped" ? trackingId : undefined,
        trackingUrl: toStatus === "shipped" ? trackingUrl : undefined,
        note,
      });

      if (!result.success) {
        setFeedback({ type: "err", text: result.error.message });
        return;
      }

      setFeedback({
        type: "ok",
        text: `Status updated to "${result.data.orderStatus}". Outbox queued (sent: ${result.data.emailSent}).`,
      });
      setNote("");
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.ordersAll(),
      });
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.overview(),
      });
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="os-status" className="block text-xs font-medium mb-1">
          Order Status
        </label>
        <select
          id="os-status"
          value={toStatus}
          onChange={(e) => setToStatus(e.target.value as AdminOrderStatus)}
          className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
        >
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {toStatus === "shipped" && (
        <div className="space-y-3 rounded-[6px] border border-border bg-ivory/70 p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
            Courier &amp; Tracking Details (Required)
          </p>
          <div>
            <label htmlFor="os-courier" className="block text-xs mb-1">
              Courier Partner
            </label>
            <select
              id="os-courier"
              value={courierName}
              onChange={(e) => setCourierName(e.target.value)}
              className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
            >
              {COURIER_PARTNERS.map((partner) => (
                <option key={partner} value={partner}>
                  {partner}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="os-tracking-id" className="block text-xs mb-1">
              Tracking ID
            </label>
            <input
              id="os-tracking-id"
              type="text"
              required
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              placeholder="Enter tracking ID"
              className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
            />
          </div>
          <div>
            <label htmlFor="os-tracking-url" className="block text-xs mb-1">
              Tracking URL
            </label>
            <input
              id="os-tracking-url"
              type="url"
              required
              value={trackingUrl}
              onChange={(e) => setTrackingUrl(e.target.value)}
              placeholder="Enter tracking URL"
              className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
            />
          </div>
        </div>
      )}

      <div>
        <label htmlFor="os-note" className="block text-xs font-medium mb-1">
          Internal Note (optional)
        </label>
        <input
          id="os-note"
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Enter note"
          className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
        />
      </div>

      {feedback && (
        <p
          role={feedback.type === "err" ? "alert" : "status"}
          className={
            feedback.type === "err"
              ? "text-xs text-[#8A2C2C]"
              : "text-xs text-foreground"
          }
        >
          {feedback.text}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="w-full rounded-[5px] bg-chocolate py-2.5 text-xs font-medium text-cream-light hover:bg-espresso disabled:opacity-60"
      >
        {isPending ? "Updating..." : "Update Order Status"}
      </button>
    </form>
  );
}
