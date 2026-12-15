"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2 } from "lucide-react";
import { adminQueryKeys } from "@/lib/admin/queries";
import { updateOrderPaymentStatusAction } from "@/actions/admin-orders";

interface OrderPaymentFormProps {
  orderId: string;
  currentPaymentStatus: "pending" | "paid" | "failed" | "refunded";
  currentOrderStatus: string;
  initialReference?: string | null;
  isWhatsAppOrder?: boolean;
}

export function OrderPaymentForm({
  orderId,
  currentPaymentStatus,
  currentOrderStatus,
  initialReference,
  isWhatsAppOrder = false,
}: OrderPaymentFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [paymentStatus, setPaymentStatus] = useState<
    "pending" | "paid" | "failed" | "refunded"
  >(currentPaymentStatus);
  const [paymentReference, setPaymentReference] = useState(
    initialReference || ""
  );
  const [confirmPendingOrder, setConfirmPendingOrder] = useState(
    currentOrderStatus === "pending"
  );
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  function submitUpdate(
    nextStatus: "pending" | "paid" | "failed" | "refunded",
    autoConfirm: boolean
  ) {
    setFeedback(null);
    startTransition(async () => {
      const result = await updateOrderPaymentStatusAction({
        orderId,
        paymentStatus: nextStatus,
        paymentReference,
        confirmPendingOrder: autoConfirm,
      });

      if (!result.success) {
        setFeedback({ type: "err", text: result.error.message });
        return;
      }

      setPaymentStatus(
        result.data.paymentStatus as "pending" | "paid" | "failed" | "refunded"
      );
      setFeedback({
        type: "ok",
        text: `Payment marked ${result.data.paymentStatus} (order: ${result.data.orderStatus}).`,
      });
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
    <div className="space-y-4">
      {isWhatsAppOrder && currentPaymentStatus === "pending" && (
        <button
          type="button"
          disabled={isPending}
          onClick={() => submitUpdate("paid", true)}
          className="w-full inline-flex items-center justify-center gap-2 rounded-[5px] bg-[#1B6B46] py-2.5 text-xs font-medium text-white hover:bg-[#145335] transition-colors disabled:opacity-60"
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          <span>
            {isPending ? "Updating..." : "Mark Paid & Confirm Order"}
          </span>
        </button>
      )}

      <div>
        <label
          htmlFor="op-status"
          className="block text-xs font-medium mb-1"
        >
          Payment Status
        </label>
        <select
          id="op-status"
          value={paymentStatus}
          onChange={(e) =>
            setPaymentStatus(
              e.target.value as "pending" | "paid" | "failed" | "refunded"
            )
          }
          className="w-full rounded-[5px] border border-border-strong/70 bg-white px-3 py-2 text-xs text-foreground"
        >
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      <div>
        <label htmlFor="op-ref" className="block text-xs font-medium mb-1">
          Payment / UPI Ref (optional)
        </label>
        <input
          id="op-ref"
          type="text"
          maxLength={120}
          value={paymentReference}
          onChange={(e) => setPaymentReference(e.target.value)}
          placeholder="e.g. UPI UTR / GPay Ref / COD"
          className="w-full rounded-[5px] border border-border-strong/70 bg-white px-3 py-2 text-xs text-foreground"
        />
      </div>

      {currentOrderStatus === "pending" && paymentStatus === "paid" && (
        <label className="inline-flex items-center gap-2 text-xs text-foreground cursor-pointer select-none">
          <input
            type="checkbox"
            checked={confirmPendingOrder}
            onChange={(e) => setConfirmPendingOrder(e.target.checked)}
            className="h-3.5 w-3.5 accent-chocolate rounded"
          />
          <span>Also confirm pending order</span>
        </label>
      )}

      {feedback && (
        <p
          role={feedback.type === "err" ? "alert" : "status"}
          className={
            feedback.type === "err"
              ? "text-xs text-[#8A2C2C]"
              : "text-xs text-[#128C7E] font-medium"
          }
        >
          {feedback.text}
        </p>
      )}

      <button
        type="button"
        disabled={isPending}
        onClick={() => submitUpdate(paymentStatus, confirmPendingOrder)}
        className="w-full rounded-[5px] border border-border-strong bg-white py-2.5 text-xs font-medium text-foreground hover:border-chocolate hover:bg-ivory transition-colors disabled:opacity-60 cursor-pointer"
      >
        {isPending ? "Saving..." : "Update Payment Status"}
      </button>
    </div>
  );
}
