"use server";

import crypto from "crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getShippingConfig } from "@/lib/catalog";
import { requireServerVar } from "@/lib/env";
import {
  actionError,
  actionSuccess,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { prepareOrderPaymentHook } from "@/lib/checkout/reservation-hook";
import { parseWithSchema } from "@/lib/validations/common";
import { checkoutSchema, type CheckoutInput } from "@/lib/validations/checkout";
import type { ActionResult } from "@/types";

export interface CreateOrderResult {
  orderNumber: string;
  subtotalPaise: number;
  shippingPaise: number;
  totalPaise: number;
  isGuest: boolean;
  guestTrackingPath: string | null;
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

    // 1. Idempotency check: prevent duplicate submissions
    const { data: existingOrder } = await admin
      .from("orders")
      .select(
        "order_number, subtotal_paise, shipping_paise, total_paise, user_id"
      )
      .eq("idempotency_key", parsed.idempotencyKey)
      .maybeSingle();

    if (existingOrder) {
      return actionSuccess({
        orderNumber: existingOrder.order_number,
        subtotalPaise: existingOrder.subtotal_paise,
        shippingPaise: existingOrder.shipping_paise,
        totalPaise: existingOrder.total_paise,
        isGuest: existingOrder.user_id === null,
        guestTrackingPath: null,
      });
    }

    // 2. Consolidate quantities by variantId
    const quantityByVariant = new Map<string, number>();
    for (const item of parsed.items) {
      const next = (quantityByVariant.get(item.variantId) ?? 0) + item.quantity;
      if (next > 20) {
        throw new ValidationError("Maximum quantity per item is 20.");
      }
      quantityByVariant.set(item.variantId, next);
    }

    const variantIds = Array.from(quantityByVariant.keys());

    // 3. Authoritative server-side product, variant, and stock validation
    const { data: variants, error: variantsError } = await admin
      .from("product_variants")
      .select("id, product_id, sku, size, color, stock_quantity, is_active")
      .in("id", variantIds);

    if (variantsError || !variants || variants.length !== variantIds.length) {
      throw new ValidationError("One or more selected items are unavailable.");
    }

    const productIds = Array.from(new Set(variants.map((v) => v.product_id)));
    const { data: products, error: productsError } = await admin
      .from("products")
      .select("id, name, price_paise, is_active")
      .in("id", productIds);

    if (productsError || !products) {
      throw new ValidationError("Unable to verify product catalog.");
    }

    const productMap = new Map(products.map((p) => [p.id, p]));

    let subtotalPaise = 0;
    const snapshotItems: {
      product_id: string;
      variant_id: string;
      product_name: string;
      variant_size: string;
      variant_color: string;
      sku: string;
      unit_price_paise: number;
      quantity: number;
      line_total_paise: number;
    }[] = [];

    for (const variant of variants) {
      const qty = quantityByVariant.get(variant.id) ?? 0;
      const product = productMap.get(variant.product_id);

      if (!variant.is_active || !product || !product.is_active) {
        throw new ValidationError(
          "One or more items in your bag are no longer available."
        );
      }

      if (variant.stock_quantity < qty) {
        throw new ConflictError(
          `Insufficient stock for ${product.name} (${variant.color}, ${variant.size}).`
        );
      }

      if (product.price_paise < 0) {
        throw new ValidationError("Invalid product pricing configuration.");
      }

      const lineTotal = product.price_paise * qty;
      subtotalPaise += lineTotal;

      snapshotItems.push({
        product_id: product.id,
        variant_id: variant.id,
        product_name: product.name,
        variant_size: variant.size,
        variant_color: variant.color,
        sku: variant.sku,
        unit_price_paise: product.price_paise,
        quantity: qty,
        line_total_paise: lineTotal,
      });
    }

    // 4. Configurable server-side shipping calculation
    const shippingConfig = await getShippingConfig();
    const shippingPaise =
      subtotalPaise >= shippingConfig.freeShippingThresholdPaise
        ? 0
        : shippingConfig.standardShippingPaise;
    const discountPaise = 0;
    const totalPaise = subtotalPaise - discountPaise + shippingPaise;

    // 5. Cryptographic guest tracking token (hash stored in DB; raw token returned once)
    const isGuest = user === null;
    const rawGuestToken = isGuest
      ? crypto.randomBytes(32).toString("base64url")
      : null;
    const guestTokenHash = rawGuestToken ? hashGuestToken(rawGuestToken) : null;

    const orderNumber = generateOrderNumber();

    const { data: createdOrder, error: orderError } = await admin
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: user?.id ?? null,
        customer_name: parsed.fullName,
        customer_email: parsed.email,
        customer_phone: parsed.phone,
        shipping_address_line1: parsed.addressLine1,
        shipping_landmark: parsed.landmark,
        shipping_city: parsed.city,
        shipping_district: parsed.district,
        shipping_state: parsed.state,
        shipping_postal_code: parsed.pinCode,
        shipping_country: "IN",
        subtotal_paise: subtotalPaise,
        discount_paise: discountPaise,
        shipping_paise: shippingPaise,
        total_paise: totalPaise,
        payment_status: "pending",
        order_status: "pending",
        guest_tracking_token_hash: guestTokenHash,
        idempotency_key: parsed.idempotencyKey,
      })
      .select("id, order_number")
      .single();

    if (orderError || !createdOrder) {
      throw new ValidationError("Unable to create order. Please try again.");
    }

    await admin.from("order_items").insert(
      snapshotItems.map((item) => ({
        order_id: createdOrder.id,
        ...item,
      }))
    );

    await admin.from("order_status_history").insert({
      order_id: createdOrder.id,
      from_status: null,
      to_status: "pending",
      note: isGuest
        ? "Guest order created (awaiting payment stage)"
        : "Customer order created (awaiting payment stage)",
      changed_by: user?.id ?? null,
    });

    if (user) {
      await admin.from("cart_items").delete().eq("user_id", user.id);
    }

    // Integration hook for Stage 4 reservation & Razorpay workflow
    await prepareOrderPaymentHook({
      orderId: createdOrder.id,
      orderNumber: createdOrder.order_number,
      totalPaise,
      currency: "INR",
    });

    return actionSuccess({
      orderNumber: createdOrder.order_number,
      subtotalPaise,
      shippingPaise,
      totalPaise,
      isGuest,
      guestTrackingPath: rawGuestToken
        ? `/orders/track?token=${encodeURIComponent(rawGuestToken)}`
        : null,
    });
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

    const { data: items } = await admin
      .from("order_items")
      .select(
        "product_name, variant_size, variant_color, quantity, unit_price_paise, line_total_paise"
      )
      .eq("order_id", order.id);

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
    });
  } catch (error) {
    return actionError(error);
  }
}
