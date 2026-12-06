"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getAuthenticatedUser, requireAuthenticatedUser } from "@/lib/auth";
import { getShippingConfig, type ShippingConfig } from "@/lib/catalog";
import { actionError, actionSuccess, ValidationError } from "@/lib/errors";
import { parseWithSchema, uuidSchema } from "@/lib/validations/common";
import type { ActionResult } from "@/types";

export interface CartLineItem {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  size: string;
  color: string;
  sku: string;
  unitPricePaise: number;
  compareAtPricePaise: number | null;
  imageUrl: string | null;
  stockQuantity: number;
  quantity: number;
}

export interface ResolvedCartPayload {
  items: CartLineItem[];
  subtotalPaise: number;
  shippingConfig: ShippingConfig | null;
  isAuthenticated: boolean;
}

const cartItemInputSchema = z.object({
  variantId: uuidSchema,
  quantity: z.number().int().min(1).max(20),
});

const cartListInputSchema = z.array(cartItemInputSchema).max(50);

async function resolveVariantsFromDb(
  rawItems: { variantId: string; quantity: number }[]
): Promise<CartLineItem[]> {
  if (
    rawItems.length === 0 ||
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return [];
  }

  const supabase = await createClient();
  const variantIds = Array.from(new Set(rawItems.map((i) => i.variantId)));

  const { data: variants } = await supabase
    .from("product_variants")
    .select("id, product_id, sku, size, color, stock_quantity, is_active")
    .in("id", variantIds)
    .eq("is_active", true);

  if (!variants || variants.length === 0) {
    return [];
  }

  const productIds = Array.from(new Set(variants.map((v) => v.product_id)));

  const [{ data: products }, { data: images }] = await Promise.all([
    supabase
      .from("products")
      .select("id, name, slug, price_paise, compare_at_price_paise, is_active")
      .in("id", productIds)
      .eq("is_active", true),
    supabase
      .from("product_images")
      .select("product_id, cloudinary_url, display_order")
      .in("product_id", productIds)
      .order("display_order", { ascending: true }),
  ]);

  const productMap = new Map((products ?? []).map((p) => [p.id, p]));
  const imageMap = new Map<string, string>();
  for (const img of images ?? []) {
    if (!imageMap.has(img.product_id)) {
      imageMap.set(img.product_id, img.cloudinary_url);
    }
  }
  const variantMap = new Map(variants.map((v) => [v.id, v]));

  const resolved: CartLineItem[] = [];
  for (const item of rawItems) {
    const variant = variantMap.get(item.variantId);
    if (!variant || variant.stock_quantity <= 0) continue;

    const product = productMap.get(variant.product_id);
    if (!product) continue;

    const clampedQty = Math.min(item.quantity, variant.stock_quantity, 20);
    if (clampedQty <= 0) continue;

    resolved.push({
      variantId: variant.id,
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      size: variant.size,
      color: variant.color,
      sku: variant.sku,
      unitPricePaise: product.price_paise,
      compareAtPricePaise: product.compare_at_price_paise,
      imageUrl: imageMap.get(product.id) ?? null,
      stockQuantity: variant.stock_quantity,
      quantity: clampedQty,
    });
  }

  return resolved;
}

function computeSubtotal(items: CartLineItem[]): number {
  return items.reduce(
    (sum, item) => sum + item.unitPricePaise * item.quantity,
    0
  );
}

/**
 * Resolves a guest cart from variant IDs + quantities using authoritative DB prices and stock.
 */
export async function resolveCartAction(
  guestItems: { variantId: string; quantity: number }[]
): Promise<ActionResult<ResolvedCartPayload>> {
  try {
    const user = await getAuthenticatedUser();
    const shippingConfig = await getShippingConfig();

    if (user) {
      const supabase = await createClient();
      const { data: rows } = await supabase
        .from("cart_items")
        .select("variant_id, quantity")
        .eq("user_id", user.id);

      const items = await resolveVariantsFromDb(
        (rows ?? []).map((r) => ({
          variantId: r.variant_id,
          quantity: r.quantity,
        }))
      );

      return actionSuccess({
        items,
        subtotalPaise: computeSubtotal(items),
        shippingConfig,
        isAuthenticated: true,
      });
    }

    const parsed = parseWithSchema(cartListInputSchema, guestItems);
    const items = await resolveVariantsFromDb(parsed);

    return actionSuccess({
      items,
      subtotalPaise: computeSubtotal(items),
      shippingConfig,
      isAuthenticated: false,
    });
  } catch (error) {
    return actionError(error);
  }
}

export async function upsertServerCartItemAction(input: {
  variantId: string;
  quantity: number;
}): Promise<ActionResult<{ quantity: number }>> {
  try {
    const user = await requireAuthenticatedUser();
    const parsed = parseWithSchema(cartItemInputSchema, input);
    const supabase = await createClient();

    const { data: variant } = await supabase
      .from("product_variants")
      .select("id, stock_quantity, is_active")
      .eq("id", parsed.variantId)
      .eq("is_active", true)
      .maybeSingle();

    if (!variant || variant.stock_quantity <= 0) {
      throw new ValidationError("This variant is currently unavailable.");
    }

    const clampedQty = Math.min(parsed.quantity, variant.stock_quantity, 20);

    const { error } = await supabase.from("cart_items").upsert(
      {
        user_id: user.id,
        variant_id: parsed.variantId,
        quantity: clampedQty,
      },
      { onConflict: "user_id,variant_id" }
    );

    if (error) {
      throw new ValidationError("Unable to update your shopping bag.");
    }

    return actionSuccess({ quantity: clampedQty });
  } catch (error) {
    return actionError(error);
  }
}

export async function removeServerCartItemAction(input: {
  variantId: string;
}): Promise<ActionResult<void>> {
  try {
    const user = await requireAuthenticatedUser();
    const variantId = parseWithSchema(uuidSchema, input.variantId);
    const supabase = await createClient();

    await supabase
      .from("cart_items")
      .delete()
      .eq("user_id", user.id)
      .eq("variant_id", variantId);

    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}

/**
 * Safely merges guest cart items into the authenticated user's cart_items table on login.
 */
export async function mergeGuestCartAction(
  guestItems: { variantId: string; quantity: number }[]
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuthenticatedUser();
    const parsed = parseWithSchema(cartListInputSchema, guestItems);
    if (parsed.length === 0) {
      return actionSuccess(undefined);
    }

    const supabase = await createClient();
    const { data: existingRows } = await supabase
      .from("cart_items")
      .select("variant_id, quantity")
      .eq("user_id", user.id);

    const existingMap = new Map(
      (existingRows ?? []).map((r) => [r.variant_id, r.quantity])
    );

    const mergedRaw = parsed.map((item) => ({
      variantId: item.variantId,
      quantity: (existingMap.get(item.variantId) ?? 0) + item.quantity,
    }));

    const resolved = await resolveVariantsFromDb(mergedRaw);
    if (resolved.length === 0) {
      return actionSuccess(undefined);
    }

    await supabase.from("cart_items").upsert(
      resolved.map((item) => ({
        user_id: user.id,
        variant_id: item.variantId,
        quantity: item.quantity,
      })),
      { onConflict: "user_id,variant_id" }
    );

    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}
