import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/server";
import {
  fetchRazorpayPayment,
  verifyRazorpayPaymentSignature,
} from "@/lib/razorpay";
import { processEmailOutboxBatch } from "@/lib/brevo";
import { enforceRateLimit } from "@/lib/rate-limit";
import {
  AppError,
  AuthenticationError,
  NotFoundError,
  toSafeErrorPayload,
  ValidationError,
} from "@/lib/errors";
import { sanitizedString } from "@/lib/validations/common";

const verifySchema = z.object({
  razorpay_order_id: sanitizedString(5, 100),
  razorpay_payment_id: sanitizedString(5, 100),
  razorpay_signature: sanitizedString(10, 200),
});

export async function POST(request: NextRequest) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    enforceRateLimit(`verify_payment:${ip}`, 20, 60_000);

    const body = await request.json();
    const parsed = verifySchema.parse(body);

    const isSignatureValid = verifyRazorpayPaymentSignature({
      razorpayOrderId: parsed.razorpay_order_id,
      razorpayPaymentId: parsed.razorpay_payment_id,
      razorpaySignature: parsed.razorpay_signature,
    });

    if (!isSignatureValid) {
      throw new AuthenticationError("Invalid payment signature.");
    }

    const admin = createAdminClient();
    const { data: paymentRow } = await admin
      .from("payments")
      .select("order_id, amount_paise, currency")
      .eq("provider_order_id", parsed.razorpay_order_id)
      .maybeSingle();

    if (!paymentRow) {
      throw new NotFoundError("Payment order record not found.");
    }

    // Fetch authoritative payment state directly from Razorpay API
    const rzpPayment = await fetchRazorpayPayment(parsed.razorpay_payment_id);

    if (
      rzpPayment.order_id !== parsed.razorpay_order_id ||
      rzpPayment.currency !== "INR" ||
      rzpPayment.amount !== paymentRow.amount_paise
    ) {
      throw new ValidationError("Payment details do not match the order.");
    }

    if (rzpPayment.status !== "captured" && rzpPayment.status !== "authorized") {
      throw new AppError(
        "PAYMENT_ERROR",
        "Payment has not been captured by the gateway.",
        402
      );
    }

    const { data: finalizeRaw, error: finalizeError } = await admin.rpc(
      "finalize_order_payment",
      {
        p_order_id: paymentRow.order_id,
        p_provider_order_id: parsed.razorpay_order_id,
        p_provider_payment_id: parsed.razorpay_payment_id,
        p_amount_paise: rzpPayment.amount,
        p_currency: rzpPayment.currency,
      }
    );

    if (finalizeError || !finalizeRaw) {
      throw new AppError("PAYMENT_ERROR", "Unable to finalize order.", 500);
    }

    // Best-effort immediate dispatch of queued order confirmation email via Brevo
    if (process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL) {
      try {
        await processEmailOutboxBatch(5);
      } catch {
        // Outbox remains pending for retry if Brevo is temporarily unavailable
      }
    }

    return NextResponse.json({ success: true, data: finalizeRaw });
  } catch (error) {
    const { status, payload } = toSafeErrorPayload(error);
    return NextResponse.json({ success: false, error: payload }, { status });
  }
}
