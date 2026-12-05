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
  positiveIntSchema,
  sanitizedString,
  slugSchema,
  uuidSchema,
} from "@/lib/validations/common";
import {
  isTrustedCloudinaryUrl,
  MAX_PRODUCT_IMAGES,
  MAX_VARIANT_IMAGES,
} from "@/lib/admin/product-utils";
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
  stockQuantity: nonNegativeIntSchema.max(
    2_147_483_647,
    "Stock quantity is too large."
  ),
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
): Promise<ActionResult<{ id: string; stockQuantity: number }>> {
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

    const { data, error } = await admin
      .from("product_variants")
      .update(updatePayload)
      .eq("id", parsed.variantId)
      .select("id, stock_quantity")
      .maybeSingle();

    if (error) {
      throw new ValidationError("Unable to update variant inventory.");
    }
    if (!data) {
      throw new NotFoundError("Variant not found.");
    }

    revalidatePath("/admin/inventory");
    revalidatePath("/admin/products");
    return actionSuccess({ id: data.id, stockQuantity: data.stock_quantity });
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

const completeImageSchema = z.object({
  id: uuidSchema.optional(),
  cloudinaryUrl: z.string().trim().url("Must be a valid image URL"),
  altText: z.string().trim().max(200).default(""),
  displayOrder: nonNegativeIntSchema,
});

const completeVariantSchema = z.object({
  id: uuidSchema.optional(),
  sku: sanitizedString(2, 60),
  size: sanitizedString(1, 30),
  color: sanitizedString(1, 50),
  stockQuantity: nonNegativeIntSchema,
  isActive: z.boolean().default(true),
  images: z
    .array(completeImageSchema)
    .max(MAX_VARIANT_IMAGES, `Maximum ${MAX_VARIANT_IMAGES} images allowed per variant.`)
    .default([]),
});

const saveAdminProductSchema = z.object({
  id: uuidSchema.optional(),
  categoryId: uuidSchema.nullable().optional(),
  name: sanitizedString(2, 150),
  slug: slugSchema,
  description: z.string().trim().max(3000).default(""),
  pricePaise: positiveIntSchema,
  compareAtPricePaise: nonNegativeIntSchema.nullable().optional(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  images: z
    .array(completeImageSchema)
    .max(MAX_PRODUCT_IMAGES, `Maximum ${MAX_PRODUCT_IMAGES} product images allowed.`)
    .default([]),
  variants: z
    .array(completeVariantSchema)
    .min(1, "At least one SKU / variant is required.")
    .max(100),
});

export type SaveAdminProductInput = z.infer<typeof saveAdminProductSchema>;

/**
 * Creates or updates a complete product including its ordered Cloudinary images
 * and variant inventory in a single validated server action.
 */
export async function saveAdminProductAction(
  input: SaveAdminProductInput
): Promise<ActionResult<{ id: string; slug: string }>> {
  try {
    await requireAdminUser();
    const parsed = parseWithSchema(saveAdminProductSchema, input);
    const admin = createAdminClient();

    if (!parsed.categoryId) {
      throw new ValidationError("Please select a category.", {
        categoryId: ["Category is required."],
      });
    }

    if (
      parsed.compareAtPricePaise !== null &&
      parsed.compareAtPricePaise !== undefined &&
      parsed.compareAtPricePaise > 0 &&
      parsed.compareAtPricePaise < parsed.pricePaise
    ) {
      throw new ValidationError(
        "Compare-at price must be greater than or equal to the selling price.",
        {
          compareAtPricePaise: [
            "Compare-at price must be greater than or equal to the selling price.",
          ],
        }
      );
    }

    // Validate Cloudinary URLs on the server (general + variant images)
    const expectedCloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || undefined;
    for (let i = 0; i < parsed.images.length; i++) {
      const img = parsed.images[i];
      if (!isTrustedCloudinaryUrl(img.cloudinaryUrl, expectedCloudName)) {
        throw new ValidationError(
          "One or more product image URLs are not valid.",
          {
            images: [
              `Image #${i + 1} must be uploaded through the secure uploader before saving.`,
            ],
          }
        );
      }
    }
    for (let vIdx = 0; vIdx < parsed.variants.length; vIdx++) {
      const vImages = parsed.variants[vIdx].images;
      for (let i = 0; i < vImages.length; i++) {
        if (!isTrustedCloudinaryUrl(vImages[i].cloudinaryUrl, expectedCloudName)) {
          throw new ValidationError(
            "One or more variant image URLs are not valid.",
            {
              [`variants.${vIdx}.images`]: [
                `Variant image #${i + 1} must be uploaded through the secure uploader before saving.`,
              ],
            }
          );
        }
      }
    }

    // Validate in-payload SKU and (size, color) uniqueness
    const seenSkus = new Set<string>();
    const seenPairs = new Set<string>();
    for (let i = 0; i < parsed.variants.length; i++) {
      const v = parsed.variants[i];
      const normSku = v.sku.trim().toUpperCase();
      if (seenSkus.has(normSku)) {
        throw new ValidationError("Duplicate SKU in variants list.", {
          [`variants.${i}.sku`]: [`Duplicate SKU "${v.sku}".`],
        });
      }
      seenSkus.add(normSku);

      const pairKey = `${v.size.trim().toLowerCase()}::${v.color.trim().toLowerCase()}`;
      if (seenPairs.has(pairKey)) {
        throw new ValidationError(
          "Each variant must have a unique size and color combination.",
          {
            [`variants.${i}.size`]: [
              `Duplicate size/color (${v.size} / ${v.color}).`,
            ],
          }
        );
      }
      seenPairs.add(pairKey);
    }

    const pImages = parsed.images.map((img, idx) => ({
      ...(img.id ? { id: img.id } : {}),
      cloudinary_url: img.cloudinaryUrl,
      alt_text: img.altText || parsed.name,
      display_order: idx,
    }));

    const pVariants = parsed.variants.map((v) => ({
      ...(v.id ? { id: v.id } : {}),
      sku: v.sku.trim(),
      size: v.size.trim(),
      color: v.color.trim(),
      stock_quantity: v.stockQuantity,
      is_active: v.isActive,
      images: v.images.map((img, idx) => ({
        ...(img.id ? { id: img.id } : {}),
        cloudinary_url: img.cloudinaryUrl,
        alt_text: img.altText || `${parsed.name} - ${v.color} ${v.size}`,
        display_order: idx,
      })),
    }));

    const { data: saveRaw, error: saveErr } = await admin.rpc(
      "save_admin_product",
      {
        p_product_id: parsed.id ?? null,
        p_category_id: parsed.categoryId,
        p_name: parsed.name,
        p_slug: parsed.slug,
        p_description: parsed.description,
        p_price_paise: parsed.pricePaise,
        p_compare_at_price_paise:
          parsed.compareAtPricePaise && parsed.compareAtPricePaise > 0
            ? parsed.compareAtPricePaise
            : null,
        p_is_active: parsed.isActive,
        p_is_featured: parsed.isFeatured,
        p_images: pImages,
        p_variants: pVariants,
      }
    );

    if (saveErr || !saveRaw || typeof saveRaw !== "object") {
      if (saveErr?.code === "P0002") {
        throw new NotFoundError(saveErr.message || "Product not found.");
      }
      if (saveErr?.code === "23505") {
        const msg = saveErr.message || "";
        const skuMatch = msg.match(/^SKU "([^"]+)"/i);
        if (skuMatch) {
          const dupIdx = parsed.variants.findIndex(
            (v) => v.sku.trim().toLowerCase() === skuMatch[1].toLowerCase()
          );
          if (dupIdx >= 0) {
            throw new ValidationError(
              `SKU "${parsed.variants[dupIdx].sku}" is already assigned to another variant.`,
              {
                [`variants.${dupIdx}.sku`]: [
                  `SKU "${parsed.variants[dupIdx].sku}" is already in use.`,
                ],
              }
            );
          }
          throw new ValidationError(msg);
        }
        if (msg.toLowerCase().includes("slug")) {
          throw new ValidationError("A product with this slug already exists.", {
            slug: ["This slug is already in use. Please choose another."],
          });
        }
        throw new ValidationError(
          "Duplicate SKU, slug, or size/color combination detected."
        );
      }
      throw new ValidationError(
        saveErr?.message || "Unable to save product. Please verify all fields."
      );
    }

    const saved = saveRaw as {
      id: string;
      slug: string;
      previous_slug?: string | null;
    };

    revalidatePath("/admin/products");
    revalidatePath("/admin/inventory");
    revalidatePath("/shop");
    revalidatePath("/");
    revalidatePath(`/products/${saved.slug}`);
    if (saved.previous_slug && saved.previous_slug !== saved.slug) {
      revalidatePath(`/products/${saved.previous_slug}`);
    }

    return actionSuccess({ id: saved.id, slug: saved.slug });
  } catch (error) {
    return actionError(error);
  }
}
