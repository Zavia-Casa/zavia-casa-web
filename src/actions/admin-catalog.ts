"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import {
  actionError,
  actionSuccess,
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import {
  nonNegativeIntSchema,
  parseWithSchema,
  sanitizedString,
  slugSchema,
  uuidSchema,
} from "@/lib/validations/common";
import type { ActionResult } from "@/types";

const categorySchema = z.object({
  id: uuidSchema.optional(),
  name: sanitizedString(2, 100),
  slug: slugSchema,
  description: z.string().trim().max(500).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  displayOrder: nonNegativeIntSchema.default(0),
  isActive: z.boolean().default(true),
});

const productSchema = z.object({
  id: uuidSchema.optional(),
  categoryId: uuidSchema.nullable().optional(),
  name: sanitizedString(2, 150),
  slug: slugSchema,
  description: z.string().trim().max(3000).default(""),
  pricePaise: nonNegativeIntSchema,
  compareAtPricePaise: nonNegativeIntSchema.nullable().optional(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
});

const variantSchema = z.object({
  productId: uuidSchema,
  sku: sanitizedString(2, 60),
  size: sanitizedString(1, 30),
  color: sanitizedString(1, 50),
  stockQuantity: nonNegativeIntSchema,
  isActive: z.boolean().default(true),
});

const updateStockSchema = z.object({
  variantId: uuidSchema,
  stockQuantity: nonNegativeIntSchema,
  isActive: z.boolean().optional(),
});

const addProductImageSchema = z.object({
  productId: uuidSchema,
  cloudinaryUrl: z.string().url("Must be a valid image URL"),
  altText: z.string().trim().max(200).default(""),
  displayOrder: nonNegativeIntSchema.default(0),
});

export async function upsertCategoryAction(
  input: z.infer<typeof categorySchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdminUser();
    const parsed = parseWithSchema(categorySchema, input);
    const admin = createAdminClient();

    if (parsed.id) {
      const { error } = await admin
        .from("categories")
        .update({
          name: parsed.name,
          slug: parsed.slug,
          description: parsed.description || null,
          image_url: parsed.imageUrl || null,
          display_order: parsed.displayOrder,
          is_active: parsed.isActive,
        })
        .eq("id", parsed.id);

      if (error) throw new ValidationError("Unable to update category.");
      revalidatePath("/admin/categories");
      revalidatePath("/shop");
      return actionSuccess({ id: parsed.id });
    }

    const { data, error } = await admin
      .from("categories")
      .insert({
        name: parsed.name,
        slug: parsed.slug,
        description: parsed.description || null,
        image_url: parsed.imageUrl || null,
        display_order: parsed.displayOrder,
        is_active: parsed.isActive,
      })
      .select("id")
      .single();

    if (error || !data) {
      throw new ValidationError("Unable to create category (slug may already exist).");
    }

    revalidatePath("/admin/categories");
    revalidatePath("/shop");
    return actionSuccess({ id: data.id });
  } catch (error) {
    return actionError(error);
  }
}

export async function upsertProductAction(
  input: z.infer<typeof productSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdminUser();
    const parsed = parseWithSchema(productSchema, input);
    const admin = createAdminClient();

    if (
      parsed.compareAtPricePaise !== null &&
      parsed.compareAtPricePaise !== undefined &&
      parsed.compareAtPricePaise < parsed.pricePaise
    ) {
      throw new ValidationError(
        "Compare-at price must be greater than or equal to the selling price."
      );
    }

    if (parsed.id) {
      const { error } = await admin
        .from("products")
        .update({
          category_id: parsed.categoryId ?? null,
          name: parsed.name,
          slug: parsed.slug,
          description: parsed.description,
          price_paise: parsed.pricePaise,
          compare_at_price_paise: parsed.compareAtPricePaise ?? null,
          is_active: parsed.isActive,
          is_featured: parsed.isFeatured,
        })
        .eq("id", parsed.id);

      if (error) throw new ValidationError("Unable to update product.");
      revalidatePath("/admin/products");
      revalidatePath("/shop");
      return actionSuccess({ id: parsed.id });
    }

    const { data, error } = await admin
      .from("products")
      .insert({
        category_id: parsed.categoryId ?? null,
        name: parsed.name,
        slug: parsed.slug,
        description: parsed.description,
        price_paise: parsed.pricePaise,
        compare_at_price_paise: parsed.compareAtPricePaise ?? null,
        is_active: parsed.isActive,
        is_featured: parsed.isFeatured,
      })
      .select("id")
      .single();

    if (error || !data) {
      throw new ValidationError("Unable to create product (slug may already exist).");
    }

    revalidatePath("/admin/products");
    revalidatePath("/shop");
    return actionSuccess({ id: data.id });
  } catch (error) {
    return actionError(error);
  }
}

/**
 * Safely deletes a product only if it has no historical order_items references.
 * Otherwise returns a ConflictError instructing the admin to archive (is_active=false).
 */
export async function safeDeleteProductAction(
  productId: string
): Promise<ActionResult<{ deleted: boolean }>> {
  try {
    await requireAdminUser();
    const cleanId = parseWithSchema(uuidSchema, productId);
    const admin = createAdminClient();

    const { count } = await admin
      .from("order_items")
      .select("id", { count: "exact", head: true })
      .eq("product_id", cleanId);

    if ((count ?? 0) > 0) {
      throw new ConflictError(
        "This product is referenced by historical orders and cannot be permanently deleted. Archive it instead."
      );
    }

    const { error } = await admin.from("products").delete().eq("id", cleanId);
    if (error) {
      throw new NotFoundError("Product not found or unable to delete.");
    }

    revalidatePath("/admin/products");
    revalidatePath("/shop");
    return actionSuccess({ deleted: true });
  } catch (error) {
    return actionError(error);
  }
}

export async function archiveProductAction(
  productId: string,
  isActive: boolean
): Promise<ActionResult<void>> {
  try {
    await requireAdminUser();
    const cleanId = parseWithSchema(uuidSchema, productId);
    const admin = createAdminClient();

    await admin
      .from("products")
      .update({ is_active: isActive })
      .eq("id", cleanId);

    revalidatePath("/admin/products");
    revalidatePath("/shop");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}

export async function addProductVariantAction(
  input: z.infer<typeof variantSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdminUser();
    const parsed = parseWithSchema(variantSchema, input);
    const admin = createAdminClient();

    const { data, error } = await admin
      .from("product_variants")
      .insert({
        product_id: parsed.productId,
        sku: parsed.sku,
        size: parsed.size,
        color: parsed.color,
        stock_quantity: parsed.stockQuantity,
        is_active: parsed.isActive,
      })
      .select("id")
      .single();

    if (error || !data) {
      throw new ValidationError("Unable to add variant (SKU or size/color may already exist).");
    }

    revalidatePath("/admin/products");
    revalidatePath("/admin/inventory");
    return actionSuccess({ id: data.id });
  } catch (error) {
    return actionError(error);
  }
}

export async function updateVariantStockAction(
  input: z.infer<typeof updateStockSchema>
): Promise<ActionResult<void>> {
  try {
    await requireAdminUser();
    const parsed = parseWithSchema(updateStockSchema, input);
    const admin = createAdminClient();

    const updatePayload: { stock_quantity: number; is_active?: boolean } = {
      stock_quantity: parsed.stockQuantity,
    };
    if (parsed.isActive !== undefined) {
      updatePayload.is_active = parsed.isActive;
    }

    const { error } = await admin
      .from("product_variants")
      .update(updatePayload)
      .eq("id", parsed.variantId);

    if (error) {
      throw new ValidationError("Unable to update variant inventory.");
    }

    revalidatePath("/admin/inventory");
    revalidatePath("/admin/products");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}

export async function addProductImageAction(
  input: z.infer<typeof addProductImageSchema>
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdminUser();
    const parsed = parseWithSchema(addProductImageSchema, input);
    const admin = createAdminClient();

    const { data, error } = await admin
      .from("product_images")
      .insert({
        product_id: parsed.productId,
        cloudinary_url: parsed.cloudinaryUrl,
        alt_text: parsed.altText,
        display_order: parsed.displayOrder,
      })
      .select("id")
      .single();

    if (error || !data) {
      throw new ValidationError("Unable to attach product image.");
    }

    revalidatePath("/admin/products");
    return actionSuccess({ id: data.id });
  } catch (error) {
    return actionError(error);
  }
}

export async function updateProductImageOrderAction(
  imageId: string,
  displayOrder: number
): Promise<ActionResult<void>> {
  try {
    await requireAdminUser();
    const cleanId = parseWithSchema(uuidSchema, imageId);
    const cleanOrder = parseWithSchema(nonNegativeIntSchema, displayOrder);
    const admin = createAdminClient();

    await admin
      .from("product_images")
      .update({ display_order: cleanOrder })
      .eq("id", cleanId);

    revalidatePath("/admin/products");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteProductImageAction(
  imageId: string
): Promise<ActionResult<void>> {
  try {
    await requireAdminUser();
    const cleanId = parseWithSchema(uuidSchema, imageId);
    const admin = createAdminClient();

    await admin.from("product_images").delete().eq("id", cleanId);
    revalidatePath("/admin/products");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}
