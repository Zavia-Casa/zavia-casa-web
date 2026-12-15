"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, MessageCircle } from "lucide-react";
import { adminQueryKeys } from "@/lib/admin/queries";
import { updateOrderStatusAction } from "@/actions/admin-orders";
import {
  buildAdminWhatsAppUrl,
  FIXED_COURIER_PARTNER,
  FIXED_TRACKING_URL,
  type AdminOrderStatus,
} from "@/lib/admin/order-rules";

interface OrderStatusFormProps {
  orderId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  currentStatus: AdminOrderStatus;
  initialCourier?: string | null;
  initialTrackingId?: string | null;
  initialTrackingUrl?: string | null;
}

export function OrderStatusForm({
  orderId,
  orderNumber,
  customerName,
  customerPhone,
  currentStatus,
  initialTrackingId,
}: OrderStatusFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [toStatus, setToStatus] = useState<AdminOrderStatus>(currentStatus);
  const [trackingId, setTrackingId] = useState(initialTrackingId || "");
  const [note, setNote] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const whatsappTrackingHref = useMemo(() => {
    if (!trackingId.trim()) return null;
    try {
      return buildAdminWhatsAppUrl({
        customerName,
        customerPhone,
        orderNumber,
        orderStatus: "shipped",
        courierName: FIXED_COURIER_PARTNER,
        trackingId: trackingId.trim(),
        trackingUrl: FIXED_TRACKING_URL,
      });
    } catch {
      return null;
    }
  }, [customerName, customerPhone, orderNumber, trackingId]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);

    startTransition(async () => {
      const result = await updateOrderStatusAction({
        orderId,
        toStatus,
        courierName: toStatus === "shipped" ? FIXED_COURIER_PARTNER : undefined,
        trackingId: toStatus === "shipped" ? trackingId.trim() : undefined,
        trackingUrl: toStatus === "shipped" ? FIXED_TRACKING_URL : undefined,
        note,
      });

      if (!result.success) {
        setFeedback({ type: "err", text: result.error.message });
        return;
      }

      setFeedback({
        type: "ok",
        text:
          result.data.orderStatus === "shipped"
            ? `Order #${orderNumber} updated to Shipped. Click "Send Tracking on WhatsApp" below to notify ${customerName}.`
            : `Order status updated to "${result.data.orderStatus}".`,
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
          className="w-full rounded-[5px] border border-border-strong/70 bg-white px-3 py-2 text-xs text-foreground"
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
            Courier &amp; Tracking Details
          </p>
          <div>
            <label htmlFor="os-courier" className="block text-xs mb-1">
              Courier Partner
            </label>
            <input
              id="os-courier"
              type="text"
              readOnly
              value={FIXED_COURIER_PARTNER}
              className="w-full rounded-[5px] border border-border-strong/50 bg-ivory px-3 py-2 text-xs font-medium text-foreground cursor-default"
            />
          </div>
          <div>
            <label htmlFor="os-tracking-id" className="block text-xs mb-1">
              Tracking ID *
            </label>
            <input
              id="os-tracking-id"
              type="text"
              required
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              placeholder="Enter India Post tracking ID"
              className="w-full rounded-[5px] border border-border-strong/70 bg-white px-3 py-2 text-xs text-foreground"
            />
          </div>
          <div>
            <label htmlFor="os-tracking-url" className="block text-xs mb-1">
              Tracking URL
            </label>
            <input
              id="os-tracking-url"
              type="url"
              readOnly
              value={FIXED_TRACKING_URL}
              className="w-full rounded-[5px] border border-border-strong/50 bg-ivory px-3 py-2 text-xs text-muted cursor-default"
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
          className="w-full rounded-[5px] border border-border-strong/70 bg-white px-3 py-2 text-xs text-foreground"
        />
      </div>

      {feedback && (
        <div
          role={feedback.type === "err" ? "alert" : "status"}
          className={
            feedback.type === "err"
              ? "rounded-[5px] bg-[#FDF4F4] px-3 py-2 text-xs text-[#8A2C2C] ring-1 ring-[#8A2C2C]/25"
              : "rounded-[5px] bg-[#25D366]/10 px-3 py-2 text-xs text-[#128C7E] ring-1 ring-[#128C7E]/25"
          }
        >
          {feedback.text}
        </div>
      )}

      <div className="space-y-2.5">
        <button
          type="submit"
          disabled={isPending}
          className="w-full rounded-[5px] bg-chocolate py-2.5 text-xs font-medium text-cream-light hover:bg-espresso disabled:opacity-60 cursor-pointer transition-colors"
        >
          {isPending ? "Updating..." : "Update Order Status"}
        </button>

        {toStatus === "shipped" && whatsappTrackingHref && (
          <a
            href={whatsappTrackingHref}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 rounded-[5px] bg-[#1B6B46] py-2.5 px-4 text-xs font-medium text-white hover:bg-[#145335] transition-colors"
          >
            <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span>Send Tracking on WhatsApp</span>
            <ExternalLink className="h-3 w-3 opacity-80" />
          </a>
        )}
      </div>
    </form>
  );
}
