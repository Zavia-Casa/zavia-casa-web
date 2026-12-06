import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import {
  finalizeOrderPayment,
  markOrderPaymentFailed,
} from "@/lib/orders/operations";
import { verifyRazorpayWebhookSignature } from "@/lib/razorpay";
import {
  AuthenticationError,
  toSafeErrorPayload,
  ValidationError,
} from "@/lib/errors";
import type { Json } from "@/types/database";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
      };
    };
  };
}

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") ?? "";

    if (!signature || !verifyRazorpayWebhookSignature({ rawBody, signature })) {
      throw new AuthenticationError("Invalid webhook signature.");
    }

    let parsed: RazorpayWebhookPayload;
    try {
      parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
    } catch {
      throw new ValidationError("Malformed JSON webhook payload.");
    }
    const eventType = parsed.event ?? "unknown";
    const eventId =
      request.headers.get("x-razorpay-event-id") ||
      crypto.createHash("sha256").update(rawBody).digest("hex");

    const admin = createAdminClient();

    // Idempotent webhook event deduplication via UNIQUE (event_id)
    const { error: insertEventError } = await admin
      .from("payment_webhook_events")
      .insert({
        provider: "razorpay",
        event_id: eventId,
        event_type: eventType,
        payload: parsed as unknown as Json,
      });

    if (insertEventError) {
      if (insertEventError.code === "23505") {
        return NextResponse.json({ received: true, deduplicated: true });
      }
      throw insertEventError;
    }

    const paymentEntity = parsed.payload?.payment?.entity;
    const providerOrderId = paymentEntity?.order_id;
    const providerPaymentId = paymentEntity?.id;

    if (providerOrderId) {
      const { data: paymentRow } = await admin
        .from("payments")
        .select("order_id, amount_paise")
        .eq("provider_order_id", providerOrderId)
        .maybeSingle();

      if (paymentRow) {
        if (
          (eventType === "payment.captured" || eventType === "order.paid") &&
          providerPaymentId &&
          typeof paymentEntity?.amount === "number" &&
          paymentEntity.currency === "INR" &&
          paymentEntity.amount === paymentRow.amount_paise
        ) {
          await finalizeOrderPayment(admin, {
            orderId: paymentRow.order_id,
            providerOrderId,
            providerPaymentId,
            amountPaise: paymentEntity.amount,
            currency: paymentEntity.currency,
          });
        } else if (eventType === "payment.failed") {
          await markOrderPaymentFailed(admin, {
            orderId: paymentRow.order_id,
            providerOrderId,
            reason: "Razorpay webhook reported payment.failed",
          });
        }
      }
    }

    await admin
      .from("payment_webhook_events")
      .update({ processed_at: new Date().toISOString() })
      .eq("event_id", eventId);

    return NextResponse.json({ received: true, deduplicated: false });
  } catch (error) {
    const { status, payload } = toSafeErrorPayload(error);
    return NextResponse.json({ success: false, error: payload }, { status });
  }
}
