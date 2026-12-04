import { requireServerVar } from "@/lib/env";
import { AppError } from "@/lib/errors";
import {
  safeCompareHexDigest,
  verifyRazorpayPaymentSignatureWithSecret,
  verifyRazorpayWebhookSignatureWithSecret,
} from "@/lib/razorpay/signatures";

export { safeCompareHexDigest };

export interface RazorpayOrderResponse {
  id: string;
  entity: "order";
  amount: number;
  amount_paid: number;
  amount_due: number;
  currency: string;
  receipt: string;
  status: string;
}

export interface RazorpayPaymentResponse {
  id: string;
  entity: "payment";
  amount: number;
  currency: string;
  status: string;
  order_id: string;
}

function getRazorpayAuthHeader(): string {
  const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
  if (!keyId) {
    throw new AppError(
      "PAYMENT_ERROR",
      "Razorpay key ID is not configured.",
      500
    );
  }
  const keySecret = requireServerVar("RAZORPAY_KEY_SECRET");
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  secret?: string;
}): boolean {
  return verifyRazorpayPaymentSignatureWithSecret({
    razorpayOrderId: params.razorpayOrderId,
    razorpayPaymentId: params.razorpayPaymentId,
    razorpaySignature: params.razorpaySignature,
    secret: params.secret ?? requireServerVar("RAZORPAY_KEY_SECRET"),
  });
}

export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  secret?: string;
}): boolean {
  return verifyRazorpayWebhookSignatureWithSecret({
    rawBody: params.rawBody,
    signature: params.signature,
    secret: params.secret ?? requireServerVar("RAZORPAY_WEBHOOK_SECRET"),
  });
}

export async function createRazorpayOrder(params: {
  amountPaise: number;
  currency?: "INR";
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrderResponse> {
  if (!Number.isInteger(params.amountPaise) || params.amountPaise <= 0) {
    throw new AppError(
      "PAYMENT_ERROR",
      "Invalid payment amount for Razorpay order.",
      400
    );
  }

  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: getRazorpayAuthHeader(),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: params.currency ?? "INR",
      receipt: params.receipt,
      notes: params.notes ?? {},
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new AppError(
      "PAYMENT_ERROR",
      "Unable to initialize payment gateway order.",
      502
    );
  }

  return (await response.json()) as RazorpayOrderResponse;
}

export async function fetchRazorpayPayment(
  paymentId: string
): Promise<RazorpayPaymentResponse> {
  const response = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
    {
      method: "GET",
      headers: {
        Authorization: getRazorpayAuthHeader(),
      },
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new AppError(
      "PAYMENT_ERROR",
      "Unable to verify payment status with gateway.",
      502
    );
  }

  return (await response.json()) as RazorpayPaymentResponse;
}
