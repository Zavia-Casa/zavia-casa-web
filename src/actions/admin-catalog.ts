"use server";

import { revalidatePath, updateTag } from "next/cache";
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
  isTrustedProductImageUrl,
  MAX_PRODUCT_IMAGES,
  MAX_VARIANT_COMMON_IMAGES,
  MAX_VARIANT_IMAGES,
} from "@/lib/admin/product-utils";
import { deleteCloudinaryImagesByUrls } from "@/lib/cloudinary";
import { parseSizeChartsConfig } from "@/lib/size-chart";
import type { ActionResult } from "@/types";
import type { Json } from "@/types/database";

const categorySchema = z.object({
  id: uuidSchema.optional(),
  name: sanitizedString(2, 100),
  slug: slugSchema,
  description: z.string().trim().max(500).optional(),
  imageUrl: z.string().trim().max(500).optional(),
  displayOrder: nonNegativeIntSchema.default(0),
  isActive: z.boolean().default(true),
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
      updateTag("catalog");
      revalidatePath("/admin/categories");
      revalidatePath("/shop");
      revalidatePath("/");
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

    updateTag("catalog");
    revalidatePath("/admin/categories");
    revalidatePath("/shop");
    revalidatePath("/");
    return actionSuccess({ id: data.id });
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteCategoryAction(
  categoryId: string
): Promise<ActionResult<void>> {
  try {
    await requireAdminUser();
    const id = parseWithSchema(uuidSchema, categoryId);
    const admin = createAdminClient();

    const { error } = await admin.from("categories").delete().eq("id", id);
    if (error) {
      throw new ValidationError("Unable to delete category.");
    }

    updateTag("catalog");
    revalidatePath("/admin/categories");
    revalidatePath("/shop");
    revalidatePath("/");
    return actionSuccess(undefined);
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

    const { data: existingProductImages } = await admin
      .from("product_images")
      .select("cloudinary_url")
      .eq("product_id", cleanId);

    const { error } = await admin.from("products").delete().eq("id", cleanId);
    if (error) {
      throw new NotFoundError("Product not found or unable to delete.");
    }

    const urlsToDelete = (existingProductImages ?? [])
      .map((row) => row.cloudinary_url)
      .filter((u): u is string => typeof u === "string" && u.length > 0);
    await deleteCloudinaryImagesByUrls(urlsToDelete);

    // Remove any per-product size chart override
    const { data: sizeChartsRow } = await admin
      .from("site_settings")
      .select("value")
      .eq("key", "size_charts_config")
      .maybeSingle();
    if (
      sizeChartsRow?.value &&
      typeof sizeChartsRow.value === "object" &&
      !Array.isArray(sizeChartsRow.value)
    ) {
      const existingVal = sizeChartsRow.value as Record<string, unknown>;
      const rawOverrides = existingVal.product_overrides;
      if (
        rawOverrides &&
        typeof rawOverrides === "object" &&
        !Array.isArray(rawOverrides) &&
        cleanId in (rawOverrides as Record<string, unknown>)
      ) {
        const nextOverrides = { ...(rawOverrides as Record<string, unknown>) };
        delete nextOverrides[cleanId];
        await admin
          .from("site_settings")
          .update({
            value: {
              ...existingVal,
              product_overrides: nextOverrides,
            } as unknown as Json,
          })
          .eq("key", "size_charts_config");
      }
    }

    updateTag("catalog");
    updateTag("settings");
    revalidatePath("/admin/products");
    revalidatePath("/shop");
    revalidatePath("/");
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

    updateTag("catalog");
    revalidatePath("/admin/products");
    revalidatePath("/shop");
    revalidatePath("/");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}

const completeImageSchema = z.object({
  id: uuidSchema.optional(),
  cloudinaryUrl: z.string().trim().min(1, "Must be a valid image URL").max(600),
  altText: z.string().trim().max(200).default(""),
  displayOrder: nonNegativeIntSchema,
});

const completeFeatureSchema = z.object({
  featureKey: sanitizedString(1, 100),
  featureValue: sanitizedString(1, 300),
});

const completeVariantSchema = z.object({
  id: uuidSchema.optional(),
  sku: sanitizedString(2, 60),
  size: sanitizedString(1, 30),
  color: sanitizedString(1, 50),
  stockQuantity: nonNegativeIntSchema,
  pricePaise: positiveIntSchema.nullable().optional(),
  compareAtPricePaise: nonNegativeIntSchema.nullable().optional(),
  isActive: z.boolean().default(true),
  images: z
    .array(completeImageSchema)
    .max(MAX_VARIANT_IMAGES, `Maximum ${MAX_VARIANT_IMAGES} images allowed per variant.`)
    .default([]),
});

const productSizeChartSchema = z.object({
  columns: z
    .array(z.string().trim().min(1).max(40))
    .min(1, "At least one measurement column is required.")
    .max(8),
  rows: z
    .array(
      z.object({
        size: z.string().trim().min(1).max(20),
        values: z.array(z.string().trim().max(30)).max(8),
      })
    )
    .min(1, "At least one size row is required.")
    .max(20),
  note: z.string().trim().max(160).optional(),
});

const saveAdminProductSchema = z.object({
  id: uuidSchema.optional(),
  productType: z.enum(["single", "variants"]).default("single"),
  categoryId: uuidSchema.nullable().optional(),
  name: sanitizedString(2, 150),
  slug: slugSchema,
  productCode: z.string().trim().max(40).optional().default(""),
  description: z.string().trim().max(3000).default(""),
  pricePaise: positiveIntSchema,
  compareAtPricePaise: nonNegativeIntSchema.nullable().optional(),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  sizeChartMode: z.enum(["default", "custom", "none"]).optional(),
  customSizeChart: productSizeChartSchema.nullable().optional(),
  images: z
    .array(completeImageSchema)
    .max(MAX_PRODUCT_IMAGES, `Maximum ${MAX_PRODUCT_IMAGES} product images allowed.`)
    .default([]),
  features: z.array(completeFeatureSchema).default([]),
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
    const adminUser = await requireAdminUser();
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

    // Enforce image limits:
    // - Single product: up to 5 product images
    // - Product with variants: up to 2 common images + up to 2 images per variant
    if (
      parsed.productType === "variants" &&
      parsed.images.length > MAX_VARIANT_COMMON_IMAGES
    ) {
      throw new ValidationError(
        `Maximum ${MAX_VARIANT_COMMON_IMAGES} common images allowed for variant products.`,
        {
          images: [
            `Maximum ${MAX_VARIANT_COMMON_IMAGES} common images allowed for variant products.`,
          ],
        }
      );
    }
    const incomingUniqueImageUrls = new Set<string>([
      ...parsed.images.map((img) => img.cloudinaryUrl.trim()),
      ...parsed.variants.flatMap((v) =>
        v.images.map((img) => img.cloudinaryUrl.trim())
      ),
    ]);

    // Validate image URLs on the server (Supabase Storage, Cloudinary, or existing /images/*)
    const imageValidationOptions = {
      expectedSupabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || undefined,
      expectedCloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || undefined,
    };
    for (let i = 0; i < parsed.images.length; i++) {
      const img = parsed.images[i];
      if (!isTrustedProductImageUrl(img.cloudinaryUrl, imageValidationOptions)) {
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
        if (!isTrustedProductImageUrl(vImages[i].cloudinaryUrl, imageValidationOptions)) {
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

    const cleanProductCode = parsed.productCode.trim();

    // 1. Check slug & product_code uniqueness + load sizes/colors maps in parallel
    const [
      { data: existingSlugRow },
      { data: existingCodeRow },
      { data: sizeRows },
      { data: colorRows },
    ] = await Promise.all([
      admin
        .from("products")
        .select("id")
        .eq("slug", parsed.slug)
        .maybeSingle(),
      cleanProductCode
        ? admin
            .from("products")
            .select("id")
            .ilike("product_code", cleanProductCode)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      admin.from("sizes").select("id, name"),
      admin.from("colors").select("id, name"),
    ]);

    if (existingSlugRow && existingSlugRow.id !== parsed.id) {
      throw new ValidationError("A product with this slug already exists.", {
        slug: ["This slug is already in use. Please choose another."],
      });
    }

    if (existingCodeRow && existingCodeRow.id !== parsed.id) {
      throw new ValidationError(
        "A product with this product code already exists.",
        {
          productCode: [
            "This product code is already in use. Please choose another.",
          ],
        }
      );
    }

    const sizeIdByName = new Map(
      (sizeRows ?? []).map((s) => [s.name.trim().toLowerCase(), s.id])
    );
    const colorIdByName = new Map(
      (colorRows ?? []).map((c) => [c.name.trim().toLowerCase(), c.id])
    );

    const compareAtPaise =
      parsed.compareAtPricePaise && parsed.compareAtPricePaise > 0
        ? parsed.compareAtPricePaise
        : null;

    // 2. Upsert product
    let savedProductId: string;
    let previousSlug: string | null = null;

    if (parsed.id) {
      const { data: prevProd } = await admin
        .from("products")
        .select("id, slug")
        .eq("id", parsed.id)
        .maybeSingle();

      if (!prevProd) {
        throw new NotFoundError("Product not found.");
      }
      previousSlug = prevProd.slug;

      const { error: updateErr } = await admin
        .from("products")
        .update({
          category_id: parsed.categoryId,
          name: parsed.name,
          slug: parsed.slug,
          product_code: cleanProductCode || null,
          description: parsed.description,
          price_paise: parsed.pricePaise,
          compare_at_price_paise: compareAtPaise,
          is_active: parsed.isActive,
          is_featured: parsed.isFeatured,
          product_type: parsed.productType,
        })
        .eq("id", parsed.id);

      if (updateErr) {
        throw new ValidationError(
          updateErr.message || "Unable to update product."
        );
      }
      savedProductId = parsed.id;
    } else {
      const { data: insertedProd, error: insertErr } = await admin
        .from("products")
        .insert({
          category_id: parsed.categoryId,
          name: parsed.name,
          slug: parsed.slug,
          product_code: cleanProductCode || null,
          description: parsed.description,
          price_paise: parsed.pricePaise,
          compare_at_price_paise: compareAtPaise,
          is_active: parsed.isActive,
          is_featured: parsed.isFeatured,
          product_type: parsed.productType,
        })
        .select("id")
        .single();

      if (insertErr || !insertedProd) {
        throw new ValidationError(
          insertErr?.message || "Unable to create product."
        );
      }
      savedProductId = insertedProd.id;
    }

    let previousImageUrls: string[] = [];
    if (parsed.id) {
      const { data: prevImgs } = await admin
        .from("product_images")
        .select("cloudinary_url")
        .eq("product_id", savedProductId);
      previousImageUrls = (prevImgs ?? [])
        .map((r) => r.cloudinary_url)
        .filter((u): u is string => typeof u === "string" && u.length > 0);
    }

    // 3. Sync general product images (variant_id IS NULL) + product features in parallel
    await Promise.all([
      admin
        .from("product_images")
        .delete()
        .eq("product_id", savedProductId)
        .is("variant_id", null),
      admin.from("product_features").delete().eq("product_id", savedProductId),
    ]);

    await Promise.all([
      parsed.images.length > 0
        ? admin.from("product_images").insert(
            parsed.images.map((img, idx) => ({
              product_id: savedProductId,
              variant_id: null,
              cloudinary_url: img.cloudinaryUrl,
              alt_text: img.altText || parsed.name,
              display_order: idx,
            }))
          )
        : Promise.resolve(),
      parsed.features.length > 0
        ? admin.from("product_features").insert(
            parsed.features.map((f, idx) => ({
              product_id: savedProductId,
              feature_key: f.featureKey.trim(),
              feature_value: f.featureValue.trim(),
              display_order: idx,
            }))
          )
        : Promise.resolve(),
    ]);

    // 4. Sync variants (deactivate historically referenced removed variants, delete unreferenced ones)
    const keepVariantIds = new Set(
      parsed.variants.map((v) => v.id).filter((id): id is string => Boolean(id))
    );
    const { data: existingVariants } = await admin
      .from("product_variants")
      .select("id")
      .eq("product_id", savedProductId);

    const removedVariantIds = (existingVariants ?? [])
      .map((v) => v.id)
      .filter((id) => !keepVariantIds.has(id));

    if (removedVariantIds.length > 0) {
      const [{ data: orderedRefs }, { data: reservedRefs }] = await Promise.all([
        admin
          .from("order_items")
          .select("variant_id")
          .in("variant_id", removedVariantIds),
        admin
          .from("inventory_reservations")
          .select("variant_id")
          .in("variant_id", removedVariantIds),
      ]);

      const protectedIds = new Set<string>([
        ...(orderedRefs ?? [])
          .map((r) => r.variant_id)
          .filter((id): id is string => Boolean(id)),
        ...(reservedRefs ?? []).map((r) => r.variant_id),
      ]);

      const toDeactivate = removedVariantIds.filter((id) =>
        protectedIds.has(id)
      );
      const toDelete = removedVariantIds.filter((id) => !protectedIds.has(id));

      await Promise.all([
        toDeactivate.length > 0
          ? admin
              .from("product_variants")
              .update({ is_active: false })
              .in("id", toDeactivate)
          : Promise.resolve(),
        toDelete.length > 0
          ? admin.from("product_variants").delete().in("id", toDelete)
          : Promise.resolve(),
      ]);
    }

    // 5. Upsert each variant + its variant-specific images
    for (let i = 0; i < parsed.variants.length; i++) {
      const v = parsed.variants[i];
      const cleanSku = v.sku.trim();
      const cleanSize = v.size.trim();
      const cleanColor = v.color.trim();
      const variantCompareAt =
        v.compareAtPricePaise &&
        v.pricePaise &&
        v.compareAtPricePaise > v.pricePaise
          ? v.compareAtPricePaise
          : null;

      let savedVariantId: string;

      if (v.id) {
        const { error: varUpdateErr } = await admin
          .from("product_variants")
          .update({
            sku: cleanSku,
            size: cleanSize,
            color: cleanColor,
            size_id: sizeIdByName.get(cleanSize.toLowerCase()) ?? null,
            color_id: colorIdByName.get(cleanColor.toLowerCase()) ?? null,
            stock_quantity: v.stockQuantity,
            price_paise: v.pricePaise ?? null,
            compare_at_price_paise: variantCompareAt,
            is_active: v.isActive,
          })
          .eq("id", v.id)
          .eq("product_id", savedProductId);

        if (varUpdateErr) {
          if (varUpdateErr.code === "23505") {
            throw new ValidationError(
              `SKU "${cleanSku}" is already assigned to another variant.`,
              { [`variants.${i}.sku`]: [`SKU "${cleanSku}" is already in use.`] }
            );
          }
          throw new ValidationError(
            varUpdateErr.message || "Unable to update product variant."
          );
        }
        savedVariantId = v.id;
      } else {
        const { data: insertedVar, error: varInsertErr } = await admin
          .from("product_variants")
          .insert({
            product_id: savedProductId,
            sku: cleanSku,
            size: cleanSize,
            color: cleanColor,
            size_id: sizeIdByName.get(cleanSize.toLowerCase()) ?? null,
            color_id: colorIdByName.get(cleanColor.toLowerCase()) ?? null,
            stock_quantity: v.stockQuantity,
            price_paise: v.pricePaise ?? null,
            compare_at_price_paise: variantCompareAt,
            is_active: v.isActive,
          })
          .select("id")
          .single();

        if (varInsertErr || !insertedVar) {
          if (varInsertErr?.code === "23505") {
            throw new ValidationError(
              `SKU "${cleanSku}" is already assigned to another variant.`,
              { [`variants.${i}.sku`]: [`SKU "${cleanSku}" is already in use.`] }
            );
          }
          throw new ValidationError(
            varInsertErr?.message || "Unable to create product variant."
          );
        }
        savedVariantId = insertedVar.id;
      }

      // Replace variant images cleanly
      await admin
        .from("product_images")
        .delete()
        .eq("product_id", savedProductId)
        .eq("variant_id", savedVariantId);

      if (v.images.length > 0) {
        await admin.from("product_images").insert(
          v.images.map((img, idx) => ({
            product_id: savedProductId,
            variant_id: savedVariantId,
            cloudinary_url: img.cloudinaryUrl,
            alt_text: img.altText || `${parsed.name} - ${cleanColor}`,
            display_order: idx,
          }))
        );
      }
    }

    const removedImageUrls = previousImageUrls.filter(
      (url) => !incomingUniqueImageUrls.has(url.trim())
    );
    if (removedImageUrls.length > 0) {
      await deleteCloudinaryImagesByUrls(removedImageUrls);
    }

    // 5. Sync per-product Size Chart configuration (default / custom / none)
    if (parsed.sizeChartMode) {
      const { data: scRow } = await admin
        .from("site_settings")
        .select("value")
        .eq("key", "size_charts_config")
        .maybeSingle();

      const existingRaw =
        scRow?.value &&
        typeof scRow.value === "object" &&
        !Array.isArray(scRow.value)
          ? (scRow.value as Record<string, unknown>)
          : {};
      const parsedConfig = parseSizeChartsConfig(existingRaw);
      const existingOverrides =
        existingRaw.product_overrides &&
        typeof existingRaw.product_overrides === "object" &&
        !Array.isArray(existingRaw.product_overrides)
          ? { ...(existingRaw.product_overrides as Record<string, unknown>) }
          : {};

      if (parsed.sizeChartMode === "custom" && parsed.customSizeChart) {
        const normalizedRows = parsed.customSizeChart.rows.map((r) => ({
          size: r.size,
          values: parsed.customSizeChart!.columns.map(
            (_, idx) => r.values[idx] ?? ""
          ),
        }));
        existingOverrides[savedProductId] = {
          mode: "custom",
          custom_chart: {
            columns: parsed.customSizeChart.columns,
            rows: normalizedRows,
            note:
              parsed.customSizeChart.note || "Garment Measurements in Inches",
          },
        };
      } else {
        existingOverrides[savedProductId] = {
          mode: parsed.sizeChartMode,
        };
      }

      await admin.from("site_settings").upsert(
        {
          key: "size_charts_config",
          value: {
            ...existingRaw,
            default_chart: existingRaw.default_chart ?? {
              columns: parsedConfig.defaultChart.columns,
              rows: parsedConfig.defaultChart.rows,
              note:
                parsedConfig.defaultChart.note ||
                "Garment Measurements in Inches",
            },
            product_overrides: existingOverrides,
          } as unknown as Json,
          updated_by: adminUser.id,
        },
        { onConflict: "key" }
      );
      updateTag("settings");
    }

    updateTag("catalog");
    revalidatePath("/admin/products");
    revalidatePath("/shop");
    revalidatePath("/");
    revalidatePath(`/products/${parsed.slug}`);
    if (previousSlug && previousSlug !== parsed.slug) {
      revalidatePath(`/products/${previousSlug}`);
    }

    return actionSuccess({ id: savedProductId, slug: parsed.slug });
  } catch (error) {
    return actionError(error);
  }
}

// ============================================================================
// Size Management CRUD Actions
// ============================================================================
const sizeSchema = z.object({
  id: uuidSchema.optional(),
  name: sanitizedString(1, 30),
  displayOrder: nonNegativeIntSchema.default(0),
  isActive: z.boolean().default(true),
});

export async function upsertSizeAction(
  input: z.infer<typeof sizeSchema>
): Promise<ActionResult<{ id: string; name: string }>> {
  try {
    await requireAdminUser();
    const parsed = parseWithSchema(sizeSchema, input);
    const admin = createAdminClient();
    const cleanName = parsed.name.trim();

    if (parsed.id) {
      const { error } = await admin
        .from("sizes")
        .update({
          name: cleanName,
          display_order: parsed.displayOrder,
          is_active: parsed.isActive,
        })
        .eq("id", parsed.id);

      if (error) {
        if (error.code === "23505") {
          throw new ConflictError(`Size "${cleanName}" already exists.`);
        }
        throw new ValidationError("Unable to update size.");
      }

      // Keep linked product_variants.size text in sync when renamed
      await admin
        .from("product_variants")
        .update({ size: cleanName })
        .eq("size_id", parsed.id);

      revalidatePath("/admin/sizes");
      revalidatePath("/admin/products");
      revalidatePath("/shop");
      return actionSuccess({ id: parsed.id, name: cleanName });
    }

    const { data, error } = await admin
      .from("sizes")
      .insert({
        name: cleanName,
        display_order: parsed.displayOrder,
        is_active: parsed.isActive,
      })
      .select("id, name")
      .single();

    if (error || !data) {
      if (error?.code === "23505") {
        throw new ConflictError(`Size "${cleanName}" already exists.`);
      }
      throw new ValidationError("Unable to create size.");
    }

    revalidatePath("/admin/sizes");
    revalidatePath("/admin/products");
    revalidatePath("/shop");
    return actionSuccess({ id: data.id, name: data.name });
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteSizeAction(
  sizeId: string
): Promise<ActionResult<void>> {
  try {
    await requireAdminUser();
    const id = parseWithSchema(uuidSchema, sizeId);
    const admin = createAdminClient();

    const { data: sizeRow } = await admin
      .from("sizes")
      .select("id, name")
      .eq("id", id)
      .maybeSingle();

    if (!sizeRow) {
      throw new NotFoundError("Size not found.");
    }

    // Prevent deletion if assigned to any product variants
    const [{ count: byFk }, { count: byName }] = await Promise.all([
      admin
        .from("product_variants")
        .select("id", { count: "exact", head: true })
        .eq("size_id", id),
      admin
        .from("product_variants")
        .select("id", { count: "exact", head: true })
        .ilike("size", sizeRow.name),
    ]);

    const assignedCount = Math.max(byFk ?? 0, byName ?? 0);
    if (assignedCount > 0) {
      throw new ConflictError(
        `Size "${sizeRow.name}" is currently assigned to ${assignedCount} product variant${assignedCount === 1 ? "" : "s"} and cannot be deleted. Disable it or reassign those products first.`
      );
    }

    const { error } = await admin.from("sizes").delete().eq("id", id);
    if (error) {
      throw new ValidationError("Unable to delete size.");
    }

    revalidatePath("/admin/sizes");
    updateTag("catalog");
    revalidatePath("/admin/products");
    revalidatePath("/shop");
    revalidatePath("/");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}

// ============================================================================
// Color Management CRUD Actions
// ============================================================================
const colorSchema = z.object({
  id: uuidSchema.optional(),
  name: sanitizedString(1, 50),
  hexCode: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "HEX color must be in #RRGGBB format."),
  displayOrder: nonNegativeIntSchema.default(0),
  isActive: z.boolean().default(true),
});

export async function upsertColorAction(
  input: z.infer<typeof colorSchema>
): Promise<ActionResult<{ id: string; name: string; hexCode: string }>> {
  try {
    await requireAdminUser();
    const parsed = parseWithSchema(colorSchema, input);
    const admin = createAdminClient();
    const cleanName = parsed.name.trim();
    const cleanHex = parsed.hexCode.toUpperCase();

    if (parsed.id) {
      const { error } = await admin
        .from("colors")
        .update({
          name: cleanName,
          hex_code: cleanHex,
          display_order: parsed.displayOrder,
          is_active: parsed.isActive,
        })
        .eq("id", parsed.id);

      if (error) {
        if (error.code === "23505") {
          throw new ConflictError(`Color "${cleanName}" already exists.`);
        }
        throw new ValidationError("Unable to update color.");
      }

      // Keep linked product_variants.color text in sync when renamed
      await admin
        .from("product_variants")
        .update({ color: cleanName })
        .eq("color_id", parsed.id);

      revalidatePath("/admin/colors");
      revalidatePath("/admin/products");
      revalidatePath("/shop");
      return actionSuccess({ id: parsed.id, name: cleanName, hexCode: cleanHex });
    }

    const { data, error } = await admin
      .from("colors")
      .insert({
        name: cleanName,
        hex_code: cleanHex,
        display_order: parsed.displayOrder,
        is_active: parsed.isActive,
      })
      .select("id, name, hex_code")
      .single();

    if (error || !data) {
      if (error?.code === "23505") {
        throw new ConflictError(`Color "${cleanName}" already exists.`);
      }
      throw new ValidationError("Unable to create color.");
    }

    revalidatePath("/admin/colors");
    revalidatePath("/admin/products");
    revalidatePath("/shop");
    return actionSuccess({
      id: data.id,
      name: data.name,
      hexCode: data.hex_code,
    });
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteColorAction(
  colorId: string
): Promise<ActionResult<void>> {
  try {
    await requireAdminUser();
    const id = parseWithSchema(uuidSchema, colorId);
    const admin = createAdminClient();

    const { data: colorRow } = await admin
      .from("colors")
      .select("id, name")
      .eq("id", id)
      .maybeSingle();

    if (!colorRow) {
      throw new NotFoundError("Color not found.");
    }

    const [{ count: byFk }, { count: byName }] = await Promise.all([
      admin
        .from("product_variants")
        .select("id", { count: "exact", head: true })
        .eq("color_id", id),
      admin
        .from("product_variants")
        .select("id", { count: "exact", head: true })
        .ilike("color", colorRow.name),
    ]);

    const assignedCount = Math.max(byFk ?? 0, byName ?? 0);
    if (assignedCount > 0) {
      throw new ConflictError(
        `Color "${colorRow.name}" is currently assigned to ${assignedCount} product variant${assignedCount === 1 ? "" : "s"} and cannot be deleted. Disable it or reassign those products first.`
      );
    }

    const { error } = await admin.from("colors").delete().eq("id", id);
    if (error) {
      throw new ValidationError("Unable to delete color.");
    }

    revalidatePath("/admin/colors");
    updateTag("catalog");
    revalidatePath("/admin/products");
    revalidatePath("/shop");
    revalidatePath("/");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}
