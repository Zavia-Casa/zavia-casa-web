"use server";

import crypto from "crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/server";
import { getAuthenticatedUser } from "@/lib/auth";
import {
  actionError,
  actionSuccess,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { parseWithSchema } from "@/lib/validations/common";
import { checkoutSchema, type CheckoutInput } from "@/lib/validations/checkout";
import { createOrderWithReservations } from "@/lib/orders/operations";
import {
  buildWhatsAppOrderMessage,
  buildWhatsAppOrderUrl,
  formatWhatsAppDisplay,
  type WhatsAppOrderItemSummary,
} from "@/lib/whatsapp";
import { parseWhatsAppConfigRecord } from "@/lib/whatsapp-server";
import type { ActionResult } from "@/types";

export interface CreateOrderResult {
  orderNumber: string;
  subtotalPaise: number;
  shippingPaise: number;
  totalPaise: number;
  isGuest: boolean;
  guestTrackingPath: string | null;
  whatsappUrl: string;
  whatsappNumberDisplay: string;
  whatsappMessage: string;
  items: WhatsAppOrderItemSummary[];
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

function getGuestTrackingSecret(): string {
  const configured = process.env.GUEST_TRACKING_SECRET?.trim();
  if (configured && configured.length >= 32) {
    return configured;
  }
  const fallbackBase =
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || "zavia-casa-guest-tracking";
  return crypto
    .createHmac("sha256", "zavia-casa-guest-secret")
    .update(fallbackBase)
    .digest("hex");
}

function hashGuestToken(rawToken: string): string {
  const secret = getGuestTrackingSecret();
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

async function getSiteOrigin(): Promise<string> {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  }
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") || hdrs.get("host");
  const proto = hdrs.get("x-forwarded-proto") || "https";
  return host ? `${proto}://${host}` : "https://zaviacasa.com";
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

    const { data: whatsappSetting } = await admin
      .from("site_settings")
      .select("value")
      .eq("key", "whatsapp_config")
      .maybeSingle();

    const whatsappConfig = parseWhatsAppConfigRecord(whatsappSetting?.value);
    if (!whatsappConfig || !whatsappConfig.enabled) {
      throw new ValidationError(
        "WhatsApp ordering is currently unavailable. Please ask the store administrator to configure a WhatsApp number."
      );
    }

    const isGuest = user === null;
    const rawGuestToken = isGuest
      ? crypto.randomBytes(32).toString("base64url")
      : null;
    const guestTokenHash = rawGuestToken ? hashGuestToken(rawGuestToken) : null;
    const orderNumber = generateOrderNumber();

    // Reserve inventory (consumed immediately so pending WhatsApp orders do not auto-expire)
    const orderResult = await createOrderWithReservations(admin, {
      idempotencyKey: parsed.idempotencyKey,
      orderNumber,
      userId: user?.id ?? null,
      customerName: parsed.fullName,
      customerEmail: parsed.email,
      customerPhone: parsed.phone,
      addressLine1: parsed.addressLine1,
      landmark: parsed.landmark ?? null,
      city: parsed.city,
      district: parsed.district,
      state: parsed.state,
      postalCode: parsed.pinCode,
      guestTokenHash,
      items: parsed.items.map((i) => ({
        variantId: i.variantId,
        quantity: i.quantity,
      })),
      reservationStatus: "consumed",
      initialHistoryNote: "WhatsApp order placed — awaiting store confirmation",
    });

    if (!orderResult.is_duplicate) {
      await admin.from("payments").insert({
        order_id: orderResult.order_id,
        provider: "whatsapp",
        provider_order_id: orderResult.order_number,
        amount_paise: orderResult.total_paise,
        currency: "INR",
        status: "created",
      });
    }

    const { data: itemRows } = await admin
      .from("order_items")
      .select(
        "product_id, product_name, variant_color, variant_size, quantity, line_total_paise"
      )
      .eq("order_id", orderResult.order_id);

    const productIds = Array.from(
      new Set(
        (itemRows ?? [])
          .map((row) => row.product_id)
          .filter((id): id is string => Boolean(id))
      )
    );

    const { data: productCodeRows } =
      productIds.length > 0
        ? await admin
            .from("products")
            .select("id, product_code")
            .in("id", productIds)
        : { data: [] };

    const productCodeById = new Map(
      (productCodeRows ?? []).map((p) => [p.id, p.product_code ?? null])
    );

    const summaryItems: WhatsAppOrderItemSummary[] = (itemRows ?? []).map(
      (row) => ({
        productName: row.product_name,
        productCode: row.product_id
          ? (productCodeById.get(row.product_id) ?? null)
          : null,
        variantColor: row.variant_color,
        variantSize: row.variant_size,
        quantity: row.quantity,
        lineTotalPaise: row.line_total_paise,
      })
    );

    const guestTrackingPath =
      !orderResult.is_duplicate && rawGuestToken
        ? `/orders/track?token=${encodeURIComponent(rawGuestToken)}`
        : null;

    const origin = await getSiteOrigin();
    const absoluteTrackingUrl = guestTrackingPath
      ? `${origin}${guestTrackingPath}`
      : null;

    const whatsappMessage = buildWhatsAppOrderMessage({
      orderNumber: orderResult.order_number,
      customerName: parsed.fullName,
      customerPhone: parsed.phone,
      customerEmail: parsed.email,
      addressLine1: parsed.addressLine1,
      landmark: parsed.landmark,
      city: parsed.city,
      district: parsed.district,
      state: parsed.state,
      postalCode: parsed.pinCode,
      subtotalPaise: orderResult.subtotal_paise,
      shippingPaise: orderResult.shipping_paise,
      totalPaise: orderResult.total_paise,
      items: summaryItems,
      trackingUrl: absoluteTrackingUrl,
      storeNote: whatsappConfig.storeNote,
    });

    const whatsappUrl = buildWhatsAppOrderUrl(
      whatsappConfig.number,
      whatsappMessage
    );

    return actionSuccess({
      orderNumber: orderResult.order_number,
      subtotalPaise: orderResult.subtotal_paise,
      shippingPaise: orderResult.shipping_paise,
      totalPaise: orderResult.total_paise,
      isGuest,
      guestTrackingPath,
      whatsappUrl,
      whatsappNumberDisplay: formatWhatsAppDisplay(whatsappConfig.number),
      whatsappMessage,
      items: summaryItems,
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
