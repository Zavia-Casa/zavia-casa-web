import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { ConflictError, NotFoundError, ValidationError } from "@/lib/errors";
import { isValidOrderStatusTransition, type AdminOrderStatus } from "@/lib/admin/order-rules";

type AdminSupabase = SupabaseClient<Database>;

export interface CreateOrderWithReservationsInput {
  idempotencyKey: string;
  orderNumber: string;
  userId: string | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addressLine1: string;
  landmark: string | null;
  city: string;
  district: string | null;
  state: string;
  postalCode: string;
  guestTokenHash: string | null;
  items: { variantId: string; quantity: number }[];
  reservationMinutes?: number;
  reservationStatus?: "active" | "consumed";
  initialHistoryNote?: string;
}

export interface CreateOrderWithReservationsResult {
  is_duplicate: boolean;
  order_id: string;
  order_number: string;
  subtotal_paise: number;
  shipping_paise: number;
  total_paise: number;
}

/**
 * Normal-query replacement for create_order_with_reservations RPC.
 * Validates stock, reserves inventory, and creates pending order + items + reservations.
 */
export async function createOrderWithReservations(
  admin: AdminSupabase,
  input: CreateOrderWithReservationsInput
): Promise<CreateOrderWithReservationsResult> {
  // 1. Idempotency check
  const { data: existingOrder } = await admin
    .from("orders")
    .select("id, order_number, subtotal_paise, shipping_paise, total_paise")
    .eq("idempotency_key", input.idempotencyKey)
    .maybeSingle();

  if (existingOrder) {
    return {
      is_duplicate: true,
      order_id: existingOrder.id,
      order_number: existingOrder.order_number,
      subtotal_paise: existingOrder.subtotal_paise,
      shipping_paise: existingOrder.shipping_paise,
      total_paise: existingOrder.total_paise,
    };
  }

  if (input.items.length === 0) {
    throw new ValidationError("Your bag is empty.");
  }

  // Merge duplicate variant IDs
  const qtyByVariant = new Map<string, number>();
  for (const item of input.items) {
    qtyByVariant.set(
      item.variantId,
      (qtyByVariant.get(item.variantId) ?? 0) + item.quantity
    );
  }
  const variantIds = Array.from(qtyByVariant.keys());

  // 2. Load shipping config + variants in parallel
  const [{ data: shippingSetting }, { data: variants, error: varErr }] =
    await Promise.all([
      admin
        .from("site_settings")
        .select("value")
        .eq("key", "shipping_config")
        .maybeSingle(),
      admin
        .from("product_variants")
        .select(
          "id, product_id, sku, size, color, stock_quantity, price_paise, is_active"
        )
        .in("id", variantIds),
    ]);

  if (varErr || !variants || variants.length !== variantIds.length) {
    throw new ValidationError("One or more items in your bag are no longer available.");
  }

  const productIds = Array.from(new Set(variants.map((v) => v.product_id)));
  const { data: products, error: prodErr } = await admin
    .from("products")
    .select("id, name, price_paise, is_active")
    .in("id", productIds);

  if (prodErr || !products) {
    throw new ValidationError("Unable to load product details for checkout.");
  }

  const productMap = new Map(products.map((p) => [p.id, p]));
  const variantMap = new Map(variants.map((v) => [v.id, v]));

  // 3. Validate stock and calculate totals
  let subtotalPaise = 0;
  const lineItems: {
    variantId: string;
    productId: string;
    productName: string;
    sku: string;
    size: string;
    color: string;
    unitPricePaise: number;
    quantity: number;
    lineTotalPaise: number;
    currentStock: number;
  }[] = [];

  for (const [variantId, quantity] of qtyByVariant.entries()) {
    const v = variantMap.get(variantId);
    if (!v || !v.is_active) {
      throw new ValidationError("One or more selected variants are unavailable.");
    }
    const p = productMap.get(v.product_id);
    if (!p || !p.is_active) {
      throw new ValidationError("One or more selected products are unavailable.");
    }
    if (v.stock_quantity < quantity) {
      throw new ConflictError(
        `Insufficient stock for ${p.name} (${v.color} / ${v.size}). Only ${v.stock_quantity} left.`
      );
    }

    const unitPricePaise =
      v.price_paise && v.price_paise > 0 ? v.price_paise : p.price_paise;
    const lineTotalPaise = unitPricePaise * quantity;
    subtotalPaise += lineTotalPaise;

    lineItems.push({
      variantId: v.id,
      productId: p.id,
      productName: p.name,
      sku: v.sku,
      size: v.size,
      color: v.color,
      unitPricePaise,
      quantity,
      lineTotalPaise,
      currentStock: v.stock_quantity,
    });
  }

  const shippingVal = (shippingSetting?.value ?? {}) as Record<string, unknown>;
  const freeThreshold =
    typeof shippingVal.free_shipping_threshold_paise === "number"
      ? shippingVal.free_shipping_threshold_paise
      : 99_900;
  const standardShipping =
    typeof shippingVal.standard_shipping_paise === "number"
      ? shippingVal.standard_shipping_paise
      : 9_900;
  const shippingPaise = subtotalPaise >= freeThreshold ? 0 : standardShipping;
  const totalPaise = subtotalPaise + shippingPaise;

  // 4. Deduct stock with rollback safety
  const deducted: { variantId: string; quantity: number }[] = [];
  try {
    for (const item of lineItems) {
      const { data: updated, error: stockErr } = await admin
        .from("product_variants")
        .update({ stock_quantity: item.currentStock - item.quantity })
        .eq("id", item.variantId)
        .gte("stock_quantity", item.quantity)
        .select("id")
        .maybeSingle();

      if (stockErr || !updated) {
        throw new ConflictError(
          `Insufficient stock for ${item.productName} (${item.color} / ${item.size}).`
        );
      }
      deducted.push({ variantId: item.variantId, quantity: item.quantity });
    }

    // 5. Insert order
    const { data: createdOrder, error: orderErr } = await admin
      .from("orders")
      .insert({
        order_number: input.orderNumber,
        user_id: input.userId,
        idempotency_key: input.idempotencyKey,
        customer_name: input.customerName,
        customer_email: input.customerEmail,
        customer_phone: input.customerPhone,
        shipping_address_line1: input.addressLine1,
        shipping_landmark: input.landmark,
        shipping_city: input.city,
        shipping_district: input.district,
        shipping_state: input.state,
        shipping_postal_code: input.postalCode,
        shipping_country: "IN",
        subtotal_paise: subtotalPaise,
        shipping_paise: shippingPaise,
        total_paise: totalPaise,
        payment_status: "pending",
        order_status: "pending",
        guest_tracking_token_hash: input.guestTokenHash,
      })
      .select("id, order_number")
      .single();

    if (orderErr || !createdOrder) {
      throw new ValidationError("Unable to create order. Please try again.");
    }

    const expiresAt = new Date(
      Date.now() + (input.reservationMinutes ?? 15) * 60_000
    ).toISOString();

    await Promise.all([
      admin.from("order_items").insert(
        lineItems.map((item) => ({
          order_id: createdOrder.id,
          product_id: item.productId,
          variant_id: item.variantId,
          product_name: item.productName,
          sku: item.sku,
          variant_size: item.size,
          variant_color: item.color,
          unit_price_paise: item.unitPricePaise,
          quantity: item.quantity,
          line_total_paise: item.lineTotalPaise,
        }))
      ),
      admin.from("inventory_reservations").insert(
        lineItems.map((item) => ({
          order_id: createdOrder.id,
          variant_id: item.variantId,
          quantity: item.quantity,
          status: input.reservationStatus ?? "active",
          expires_at: expiresAt,
        }))
      ),
      admin.from("order_status_history").insert({
        order_id: createdOrder.id,
        from_status: null,
        to_status: "pending",
        note:
          input.initialHistoryNote ?? "Order created with inventory reservation",
      }),
    ]);

    return {
      is_duplicate: false,
      order_id: createdOrder.id,
      order_number: createdOrder.order_number,
      subtotal_paise: subtotalPaise,
      shipping_paise: shippingPaise,
      total_paise: totalPaise,
    };
  } catch (err) {
    // Restore any already-deducted stock
    for (const d of deducted) {
      const { data: current } = await admin
        .from("product_variants")
        .select("stock_quantity")
        .eq("id", d.variantId)
        .maybeSingle();
      if (current) {
        await admin
          .from("product_variants")
          .update({ stock_quantity: current.stock_quantity + d.quantity })
          .eq("id", d.variantId);
      }
    }
    throw err;
  }
}

/**
 * Normal-query replacement for finalize_order_payment RPC.
 */
export async function finalizeOrderPayment(
  admin: AdminSupabase,
  input: {
    orderId: string;
    providerOrderId: string;
    providerPaymentId: string;
    amountPaise: number;
    currency: string;
  }
): Promise<{ order_id: string; order_number: string; already_paid: boolean }> {
  const { data: order, error: orderErr } = await admin
    .from("orders")
    .select(
      "id, order_number, customer_name, customer_email, total_paise, payment_status, order_status"
    )
    .eq("id", input.orderId)
    .maybeSingle();

  if (orderErr || !order) {
    throw new NotFoundError("Order not found.");
  }

  if (order.payment_status === "paid") {
    return {
      order_id: order.id,
      order_number: order.order_number,
      already_paid: true,
    };
  }

  const nowIso = new Date().toISOString();

  await Promise.all([
    admin
      .from("payments")
      .update({
        provider_payment_id: input.providerPaymentId,
        amount_paise: input.amountPaise,
        currency: input.currency,
        status: "captured",
      })
      .eq("order_id", order.id)
      .eq("provider_order_id", input.providerOrderId),
    admin
      .from("orders")
      .update({
        payment_status: "paid",
        order_status:
          order.order_status === "pending" ? "confirmed" : order.order_status,
      })
      .eq("id", order.id),
    admin
      .from("inventory_reservations")
      .update({ status: "consumed" })
      .eq("order_id", order.id)
      .eq("status", "active"),
    admin.from("order_status_history").insert({
      order_id: order.id,
      from_status: order.order_status,
      to_status: "confirmed",
      note: `Payment captured (${input.providerPaymentId}) at ${nowIso}`,
    }),
  ]);

  // Queue confirmation email (idempotent via unique dedup_key)
  await admin.from("email_outbox").insert({
    recipient_email: order.customer_email,
    template_key: "order_confirmation",
    subject: `Order Confirmed — ${order.order_number}`,
    dedup_key: `order_confirmation:${order.id}`,
    payload: {
      order_id: order.id,
      customer_name: order.customer_name,
      order_number: order.order_number,
      total_paise: order.total_paise,
    },
    status: "pending",
  });

  return {
    order_id: order.id,
    order_number: order.order_number,
    already_paid: false,
  };
}

/**
 * Normal-query replacement for mark_order_payment_failed RPC.
 */
export async function markOrderPaymentFailed(
  admin: AdminSupabase,
  input: {
    orderId: string;
    providerOrderId: string | null;
    reason: string;
  }
): Promise<void> {
  const { data: order } = await admin
    .from("orders")
    .select("id, payment_status, order_status")
    .eq("id", input.orderId)
    .maybeSingle();

  if (!order || order.payment_status === "paid") {
    return;
  }

  const { data: activeReservations } = await admin
    .from("inventory_reservations")
    .select("id, variant_id, quantity")
    .eq("order_id", order.id)
    .eq("status", "active");

  if (activeReservations && activeReservations.length > 0) {
    for (const res of activeReservations) {
      const { data: variant } = await admin
        .from("product_variants")
        .select("stock_quantity")
        .eq("id", res.variant_id)
        .maybeSingle();
      if (variant) {
        await admin
          .from("product_variants")
          .update({ stock_quantity: variant.stock_quantity + res.quantity })
          .eq("id", res.variant_id);
      }
    }

    await admin
      .from("inventory_reservations")
      .update({ status: "released" })
      .in(
        "id",
        activeReservations.map((r) => r.id)
      );
  }

  const updates: PromiseLike<unknown>[] = [
    admin
      .from("orders")
      .update({
        payment_status: "failed",
        order_status: "cancelled",
      })
      .eq("id", order.id),
    admin.from("order_status_history").insert({
      order_id: order.id,
      from_status: order.order_status,
      to_status: "cancelled",
      note: input.reason,
    }),
  ];

  if (input.providerOrderId) {
    updates.push(
      admin
        .from("payments")
        .update({ status: "failed" })
        .eq("order_id", order.id)
        .eq("provider_order_id", input.providerOrderId)
    );
  }

  await Promise.all(updates);
}

/**
 * Normal-query replacement for cancel_order_and_restore_inventory RPC.
 */
export async function cancelOrderAndRestoreInventory(
  admin: AdminSupabase,
  input: {
    orderId: string;
    changedBy: string;
    note: string | null;
  }
): Promise<{
  order_number: string;
  customer_name: string;
  customer_email: string;
  total_paise: number;
  courier_name: string | null;
  tracking_id: string | null;
  tracking_url: string | null;
}> {
  const { data: order } = await admin
    .from("orders")
    .select(
      "id, order_number, customer_name, customer_email, total_paise, order_status, courier_name, tracking_id, tracking_url"
    )
    .eq("id", input.orderId)
    .maybeSingle();

  if (!order) {
    throw new NotFoundError("Order not found.");
  }

  const fromStatus = order.order_status as AdminOrderStatus;
  if (!isValidOrderStatusTransition(fromStatus, "cancelled")) {
    throw new ValidationError(
      `Invalid status transition from "${fromStatus}" to "cancelled".`
    );
  }

  const { data: reservations } = await admin
    .from("inventory_reservations")
    .select("id, variant_id, quantity, status")
    .eq("order_id", order.id)
    .in("status", ["active", "consumed"]);

  if (reservations && reservations.length > 0) {
    for (const res of reservations) {
      const { data: variant } = await admin
        .from("product_variants")
        .select("stock_quantity")
        .eq("id", res.variant_id)
        .maybeSingle();
      if (variant) {
        await admin
          .from("product_variants")
          .update({ stock_quantity: variant.stock_quantity + res.quantity })
          .eq("id", res.variant_id);
      }
    }

    await admin
      .from("inventory_reservations")
      .update({ status: "released" })
      .in(
        "id",
        reservations.map((r) => r.id)
      );
  }

  await Promise.all([
    admin
      .from("orders")
      .update({ order_status: "cancelled" })
      .eq("id", order.id),
    admin.from("order_status_history").insert({
      order_id: order.id,
      from_status: order.order_status,
      to_status: "cancelled",
      changed_by: input.changedBy,
      note: input.note || "Order cancelled by admin and inventory restored",
    }),
  ]);

  return {
    order_number: order.order_number,
    customer_name: order.customer_name,
    customer_email: order.customer_email,
    total_paise: order.total_paise,
    courier_name: order.courier_name,
    tracking_id: order.tracking_id,
    tracking_url: order.tracking_url,
  };
}

/**
 * Normal-query replacement for release_expired_reservations RPC.
 */
export async function releaseExpiredReservations(
  admin: AdminSupabase
): Promise<{ released_count: number }> {
  const nowIso = new Date().toISOString();
  const { data: expired } = await admin
    .from("inventory_reservations")
    .select("id, order_id, variant_id, quantity")
    .eq("status", "active")
    .lt("expires_at", nowIso);

  if (!expired || expired.length === 0) {
    return { released_count: 0 };
  }

  const orderIds = new Set<string>();
  for (const res of expired) {
    orderIds.add(res.order_id);
    const { data: variant } = await admin
      .from("product_variants")
      .select("stock_quantity")
      .eq("id", res.variant_id)
      .maybeSingle();
    if (variant) {
      await admin
        .from("product_variants")
        .update({ stock_quantity: variant.stock_quantity + res.quantity })
        .eq("id", res.variant_id);
    }
  }

  await Promise.all([
    admin
      .from("inventory_reservations")
      .update({ status: "expired" })
      .in(
        "id",
        expired.map((r) => r.id)
      ),
    admin
      .from("orders")
      .update({ payment_status: "failed", order_status: "cancelled" })
      .in("id", Array.from(orderIds))
      .eq("payment_status", "pending"),
  ]);

  return { released_count: expired.length };
}
