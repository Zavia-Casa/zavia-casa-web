"use server";

import crypto from "crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { requireServerVar } from "@/lib/env";
import {
  actionError,
  actionSuccess,
  AppError,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { createRazorpayOrder } from "@/lib/razorpay";
import { parseWithSchema, sanitizedString } from "@/lib/validations/common";
import { checkoutSchema, type CheckoutInput } from "@/lib/validations/checkout";
import type { ActionResult } from "@/types";

export interface CreateOrderResult {
  orderNumber: string;
  subtotalPaise: number;
  shippingPaise: number;
  totalPaise: number;
  isGuest: boolean;
  guestTrackingPath: string | null;
  razorpayOrderId: string;
  razorpayKeyId: string;
}

export interface GuestOrderDetails {
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  subtotalPaise: number;
  shippingPaise: number;
  discountPaise: number;
  totalPaise: number;
  trackingId: string | null;
  courierName: string | null;
  trackingUrl: string | null;
  createdAt: string;
  items: {
    productName: string;
    variantSize: string;
    variantColor: string;
    quantity: number;
    unitPricePaise: number;
    lineTotalPaise: number;
  }[];
  statusHistory: {
    status: string;
    note: string | null;
    createdAt: string;
  }[];
}

function hashGuestToken(rawToken: string): string {
  const secret = requireServerVar("GUEST_TRACKING_SECRET");
  return crypto.createHmac("sha256", secret).update(rawToken).digest("hex");
}

function generateOrderNumber(): string {
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `ZC-${datePart}-${randPart}`;
}

async function getClientIp(): Promise<string> {
  const hdrs = await headers();
  const forwarded = hdrs.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  return hdrs.get("x-real-ip") || "unknown";
}

export async function createOrderAction(
  input: CheckoutInput
): Promise<ActionResult<CreateOrderResult>> {
  try {
    const ip = await getClientIp();
    enforceRateLimit(`checkout:${ip}`, 10, 60_000);

    const parsed = parseWithSchema(checkoutSchema, input);
    const user = await getAuthenticatedUser();
    const admin = createAdminClient();

    const razorpayKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
    if (!razorpayKeyId) {
      throw new AppError(
        "PAYMENT_ERROR",
        "Payment gateway is not configured.",
        500
      );
    }

    const isGuest = user === null;
    const rawGuestToken = isGuest
      ? crypto.randomBytes(32).toString("base64url")
      : null;
    const guestTokenHash = rawGuestToken ? hashGuestToken(rawGuestToken) : null;
    const orderNumber = generateOrderNumber();

    // 1. Atomic transactional reservation + pending order creation
    const { data: rpcRaw, error: rpcError } = await admin.rpc(
      "create_order_with_reservations",
      {
        p_idempotency_key: parsed.idempotencyKey,
        p_order_number: orderNumber,
        p_user_id: user?.id ?? null,
        p_customer_name: parsed.fullName,
        p_customer_email: parsed.email,
        p_customer_phone: parsed.phone,
        p_address_line1: parsed.addressLine1,
        p_landmark: parsed.landmark,
        p_city: parsed.city,
        p_district: parsed.district,
        p_state: parsed.state,
        p_postal_code: parsed.pinCode,
        p_guest_token_hash: guestTokenHash,
        p_items: parsed.items.map((i) => ({
          variant_id: i.variantId,
          quantity: i.quantity,
        })),
        p_reservation_minutes: 15,
      }
    );

    if (rpcError || !rpcRaw) {
      if (rpcError?.code === "P0002") {
        throw new ConflictError(
          rpcError.message || "Insufficient stock for one or more items."
        );
      }
      throw new ValidationError(
        rpcError?.message || "Unable to reserve inventory for checkout."
      );
    }

    const rpcResult = rpcRaw as {
      is_duplicate: boolean;
      order_id: string;
      order_number: string;
      subtotal_paise: number;
      shipping_paise: number;
      total_paise: number;
    };

    // 2. If duplicate checkout submission, reuse existing Razorpay order if present
    if (rpcResult.is_duplicate) {
      const { data: existingPayment } = await admin
        .from("payments")
        .select("provider_order_id")
        .eq("order_id", rpcResult.order_id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (existingPayment?.provider_order_id) {
        return actionSuccess({
          orderNumber: rpcResult.order_number,
          subtotalPaise: rpcResult.subtotal_paise,
          shippingPaise: rpcResult.shipping_paise,
          totalPaise: rpcResult.total_paise,
          isGuest,
          guestTrackingPath: null,
          razorpayOrderId: existingPayment.provider_order_id,
          razorpayKeyId,
        });
      }
    }

    // 3. Create Razorpay order strictly on the server
    let razorpayOrderId: string;
    try {
      const rzpOrder = await createRazorpayOrder({
        amountPaise: rpcResult.total_paise,
        currency: "INR",
        receipt: rpcResult.order_number,
        notes: {
          order_id: rpcResult.order_id,
          order_number: rpcResult.order_number,
        },
      });
      razorpayOrderId = rzpOrder.id;
    } catch (gatewayError) {
      // Release reserved stock immediately if Razorpay order initialization fails
      await admin.rpc("mark_order_payment_failed", {
        p_order_id: rpcResult.order_id,
        p_provider_order_id: null,
        p_reason: "Razorpay order initialization failed",
      });
      throw gatewayError;
    }

    await admin.from("payments").insert({
      order_id: rpcResult.order_id,
      provider: "razorpay",
      provider_order_id: razorpayOrderId,
      amount_paise: rpcResult.total_paise,
      currency: "INR",
      status: "created",
    });

    return actionSuccess({
      orderNumber: rpcResult.order_number,
      subtotalPaise: rpcResult.subtotal_paise,
      shippingPaise: rpcResult.shipping_paise,
      totalPaise: rpcResult.total_paise,
      isGuest,
      guestTrackingPath: rawGuestToken
        ? `/orders/track?token=${encodeURIComponent(rawGuestToken)}`
        : null,
      razorpayOrderId,
      razorpayKeyId,
    });
  } catch (error) {
    return actionError(error);
  }
}

export async function cancelPendingOrderPaymentAction(
  razorpayOrderId: string
): Promise<ActionResult<void>> {
  try {
    const ip = await getClientIp();
    enforceRateLimit(`cancel_payment:${ip}`, 15, 60_000);

    const cleanOrderId = parseWithSchema(sanitizedString(5, 100), razorpayOrderId);
    const admin = createAdminClient();

    const { data: payment } = await admin
      .from("payments")
      .select("order_id")
      .eq("provider_order_id", cleanOrderId)
      .maybeSingle();

    if (payment?.order_id) {
      await admin.rpc("mark_order_payment_failed", {
        p_order_id: payment.order_id,
        p_provider_order_id: cleanOrderId,
        p_reason: "Customer dismissed or failed Razorpay checkout",
      });
    }

    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}

export async function lookupGuestOrderAction(
  rawToken: string
): Promise<ActionResult<GuestOrderDetails>> {
  try {
    const ip = await getClientIp();
    enforceRateLimit(`guest_track:${ip}`, 12, 60_000);

    const token = rawToken.trim();
    if (token.length < 20 || token.length > 200) {
      throw new ValidationError("Invalid tracking token.");
    }

    const tokenHash = hashGuestToken(token);
    const admin = createAdminClient();

    const { data: order } = await admin
      .from("orders")
      .select(
        "id, order_number, order_status, payment_status, subtotal_paise, shipping_paise, discount_paise, total_paise, tracking_id, courier_name, tracking_url, created_at"
      )
      .eq("guest_tracking_token_hash", tokenHash)
      .is("user_id", null)
      .maybeSingle();

    if (!order) {
      throw new NotFoundError("No guest order matched that tracking link.");
    }

    const [{ data: items }, { data: history }] = await Promise.all([
      admin
        .from("order_items")
        .select(
          "product_name, variant_size, variant_color, quantity, unit_price_paise, line_total_paise"
        )
        .eq("order_id", order.id),
      admin
        .from("order_status_history")
        .select("to_status, note, created_at")
        .eq("order_id", order.id)
        .order("created_at", { ascending: true }),
    ]);

    return actionSuccess({
      orderNumber: order.order_number,
      orderStatus: order.order_status,
      paymentStatus: order.payment_status,
      subtotalPaise: order.subtotal_paise,
      shippingPaise: order.shipping_paise,
      discountPaise: order.discount_paise,
      totalPaise: order.total_paise,
      trackingId: order.tracking_id,
      courierName: order.courier_name,
      trackingUrl: order.tracking_url,
      createdAt: order.created_at,
      items: (items ?? []).map((i) => ({
        productName: i.product_name,
        variantSize: i.variant_size,
        variantColor: i.variant_color,
        quantity: i.quantity,
        unitPricePaise: i.unit_price_paise,
        lineTotalPaise: i.line_total_paise,
      })),
      statusHistory: (history ?? []).map((h) => ({
        status: h.to_status,
        note: h.note,
        createdAt: h.created_at,
      })),
    });
  } catch (error) {
    return actionError(error);
  }
}
