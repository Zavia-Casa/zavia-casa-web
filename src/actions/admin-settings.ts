"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { actionError, actionSuccess, ValidationError } from "@/lib/errors";
import { nonNegativeIntSchema, parseWithSchema } from "@/lib/validations/common";
import { normalizeWhatsAppNumber } from "@/lib/whatsapp";
import type { ActionResult } from "@/types";

const shippingConfigSchema = z.object({
  freeShippingThresholdPaise: nonNegativeIntSchema,
  standardShippingPaise: nonNegativeIntSchema,
});

const heroBannerSlideSchema = z
  .object({
    id: z.string().trim().min(1).max(64),
    titleLines: z
      .array(z.string().trim().min(1).max(120))
      .max(4, "Headline can have at most 4 lines."),
    subtitle: z.string().trim().max(300),
    ctaLabel: z.string().trim().max(60),
    ctaHref: z
      .string()
      .trim()
      .max(200)
      .refine(
        (val) =>
          val === "" ||
          (val.startsWith("/") && !val.startsWith("//")) ||
          val.startsWith("https://"),
        "CTA link must be a relative path (e.g. /shop) or an HTTPS URL."
      ),
    imageUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (val) =>
          val === "" ||
          (val.startsWith("/") && !val.startsWith("//")) ||
          val.startsWith("https://"),
        "Image URL must be a relative path or an HTTPS URL."
      ),
    imageAlt: z.string().trim().max(200),
    mobileImageUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (val) =>
          val === "" ||
          (val.startsWith("/") && !val.startsWith("//")) ||
          val.startsWith("https://"),
        "Mobile image URL must be a relative path or an HTTPS URL."
      )
      .optional()
      .default(""),
    mobileTitleLines: z
      .array(z.string().trim().min(1).max(120))
      .max(4, "Mobile headline can have at most 4 lines.")
      .optional()
      .default([]),
    mobileSubtitle: z.string().trim().max(300).optional().default(""),
    mobileCtaLabel: z.string().trim().max(60).optional().default(""),
  })
  .refine(
    (slide) =>
      slide.titleLines.length > 0 ||
      slide.imageUrl.length > 0 ||
      slide.mobileTitleLines.length > 0 ||
      slide.mobileImageUrl.length > 0,
    "Each banner must have at least a headline or an image."
  );

const heroBannersSchema = z.object({
  slides: z
    .array(heroBannerSlideSchema)
    .max(3, "You can configure at most 3 hero banners."),
});

export async function updateShippingConfigAction(input: {
  freeShippingThresholdPaise: number;
  standardShippingPaise: number;
}): Promise<ActionResult<void>> {
  try {
    const adminUser = await requireAdminUser();
    const parsed = parseWithSchema(shippingConfigSchema, input);
    const admin = createAdminClient();

    const { error } = await admin.from("site_settings").upsert(
      {
        key: "shipping_config",
        value: {
          free_shipping_threshold_paise: parsed.freeShippingThresholdPaise,
          standard_shipping_paise: parsed.standardShippingPaise,
        },
        updated_by: adminUser.id,
      },
      { onConflict: "key" }
    );

    if (error) {
      throw new ValidationError("Unable to save shipping configuration.");
    }

    updateTag("settings");
    revalidatePath("/", "layout");
    revalidatePath("/admin/settings");
    revalidatePath("/checkout");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}

const whatsappConfigSchema = z.object({
  whatsappNumber: z.string().trim().max(30),
  enabled: z.boolean(),
  storeNote: z.string().trim().max(240).optional(),
});

export async function updateWhatsAppConfigAction(input: {
  whatsappNumber: string;
  enabled: boolean;
  storeNote?: string;
}): Promise<ActionResult<{ whatsappNumber: string; enabled: boolean }>> {
  try {
    const adminUser = await requireAdminUser();
    const parsed = parseWithSchema(whatsappConfigSchema, input);
    const admin = createAdminClient();

    let normalizedNumber = "";
    if (parsed.whatsappNumber.length > 0 || parsed.enabled) {
      if (!parsed.whatsappNumber) {
        throw new ValidationError(
          "Please enter a WhatsApp Business number before enabling WhatsApp orders."
        );
      }
      try {
        normalizedNumber = normalizeWhatsAppNumber(parsed.whatsappNumber);
      } catch (err) {
        throw new ValidationError(
          err instanceof Error
            ? err.message
            : "Enter a valid WhatsApp number with country code."
        );
      }
    }

    const { error } = await admin.from("site_settings").upsert(
      {
        key: "whatsapp_config",
        value: {
          whatsapp_number: normalizedNumber,
          enabled: parsed.enabled && normalizedNumber.length > 0,
          store_note: parsed.storeNote || null,
        },
        updated_by: adminUser.id,
      },
      { onConflict: "key" }
    );

    if (error) {
      throw new ValidationError("Unable to save WhatsApp order settings.");
    }

    updateTag("whatsapp-config");
    revalidatePath("/admin/settings");
    revalidatePath("/checkout");
    revalidatePath("/shop");
    revalidatePath("/");

    return actionSuccess({
      whatsappNumber: normalizedNumber,
      enabled: parsed.enabled && normalizedNumber.length > 0,
    });
  } catch (error) {
    return actionError(error);
  }
}

export async function updateHeroBannersAction(input: {
  slides: {
    id: string;
    titleLines: string[];
    subtitle: string;
    ctaLabel: string;
    ctaHref: string;
    imageUrl: string;
    imageAlt: string;
    mobileImageUrl?: string;
    mobileTitleLines?: string[];
    mobileSubtitle?: string;
    mobileCtaLabel?: string;
  }[];
}): Promise<ActionResult<void>> {
  try {
    const adminUser = await requireAdminUser();
    const parsed = parseWithSchema(heroBannersSchema, input);
    const admin = createAdminClient();

    const serializedSlides = parsed.slides.map((slide) => ({
      id: slide.id,
      title_lines: slide.titleLines,
      subtitle: slide.subtitle,
      cta_label: slide.ctaLabel,
      cta_href: slide.ctaHref,
      image_url: slide.imageUrl || null,
      image_alt: slide.imageAlt,
      mobile_image_url: slide.mobileImageUrl || null,
      mobile_title_lines: slide.mobileTitleLines ?? [],
      mobile_subtitle: slide.mobileSubtitle ?? "",
      mobile_cta_label: slide.mobileCtaLabel ?? "",
    }));

    const { error } = await admin.from("site_settings").upsert(
      {
        key: "hero_banner",
        value: {
          slides: serializedSlides,
        },
        updated_by: adminUser.id,
      },
      { onConflict: "key" }
    );

    if (error) {
      throw new ValidationError("Unable to save hero banners.");
    }

    updateTag("catalog");
    revalidatePath("/");
    revalidatePath("/admin/banners");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}

const dualPromoItemSchema = z
  .object({
    id: z.string().trim().min(1).max(64),
    titleLines: z
      .array(z.string().trim().min(1).max(80))
      .max(3, "Headline can have at most 3 lines."),
    subtitle: z.string().trim().max(240),
    badge: z.string().trim().max(60),
    ctaLabel: z.string().trim().max(60),
    ctaHref: z
      .string()
      .trim()
      .max(200)
      .refine(
        (val) =>
          val === "" ||
          (val.startsWith("/") && !val.startsWith("//")) ||
          val.startsWith("https://"),
        "CTA link must be a relative path (e.g. /shop) or an HTTPS URL."
      ),
    imageUrl: z
      .string()
      .trim()
      .max(500)
      .refine(
        (val) =>
          val === "" ||
          (val.startsWith("/") && !val.startsWith("//")) ||
          val.startsWith("https://"),
        "Image URL must be a relative path or an HTTPS URL."
      ),
    imageAlt: z.string().trim().max(200),
  })
  .refine(
    (item) => item.titleLines.length > 0 || item.imageUrl.length > 0,
    "Each promo banner must have at least a headline or an image."
  );

const dualPromoBannersSchema = z.object({
  dual: z
    .array(dualPromoItemSchema)
    .max(2, "Promotional section supports at most 2 banners."),
});

export async function updateDualPromoBannersAction(input: {
  dual: {
    id: string;
    titleLines: string[];
    subtitle: string;
    badge: string;
    ctaLabel: string;
    ctaHref: string;
    imageUrl: string;
    imageAlt: string;
  }[];
}): Promise<ActionResult<void>> {
  try {
    const adminUser = await requireAdminUser();
    const parsed = parseWithSchema(dualPromoBannersSchema, input);
    const admin = createAdminClient();

    // Preserve existing featured banner config when updating dual banners
    const { data: existingRow } = await admin
      .from("site_settings")
      .select("value")
      .eq("key", "promo_banners")
      .maybeSingle();

    const existingValue =
      existingRow?.value &&
      typeof existingRow.value === "object" &&
      !Array.isArray(existingRow.value)
        ? (existingRow.value as Record<string, unknown>)
        : {};

    const serializedDual = parsed.dual.map((item) => ({
      id: item.id,
      title_lines: item.titleLines,
      subtitle: item.subtitle,
      badge: item.badge || null,
      cta_label: item.ctaLabel,
      cta_href: item.ctaHref,
      image_url: item.imageUrl || null,
      image_alt: item.imageAlt,
    }));

    const { error } = await admin.from("site_settings").upsert(
      {
        key: "promo_banners",
        value: {
          ...existingValue,
          dual: serializedDual,
        },
        updated_by: adminUser.id,
      },
      { onConflict: "key" }
    );

    if (error) {
      throw new ValidationError("Unable to save promotional banners.");
    }

    revalidatePath("/");
    revalidatePath("/admin/banners");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}

const footerBusinessDetailsSchema = z.object({
  address: z.string().trim().max(300),
  phone: z.string().trim().max(40),
  email: z
    .string()
    .trim()
    .max(120)
    .refine(
      (val) => val === "" || z.string().email().safeParse(val).success,
      "Please enter a valid email address."
    ),
  hours: z.string().trim().max(120),
  mapUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (val) => val === "" || val.startsWith("https://"),
      "Map link must be a valid HTTPS URL."
    ),
});

export async function updateFooterBusinessDetailsAction(input: {
  address: string;
  phone: string;
  email: string;
  hours: string;
  mapUrl: string;
}): Promise<ActionResult<void>> {
  try {
    const adminUser = await requireAdminUser();
    const parsed = parseWithSchema(footerBusinessDetailsSchema, input);
    const admin = createAdminClient();

    const { data: existingRow } = await admin
      .from("site_settings")
      .select("value")
      .eq("key", "footer_config")
      .maybeSingle();

    const existingValue =
      existingRow?.value &&
      typeof existingRow.value === "object" &&
      !Array.isArray(existingRow.value)
        ? (existingRow.value as Record<string, unknown>)
        : {};

    const { error } = await admin.from("site_settings").upsert(
      {
        key: "footer_config",
        value: {
          ...existingValue,
          business_details: {
            address: parsed.address,
            phone: parsed.phone,
            email: parsed.email,
            hours: parsed.hours,
            map_url: parsed.mapUrl,
          },
        },
        updated_by: adminUser.id,
      },
      { onConflict: "key" }
    );

    if (error) {
      throw new ValidationError("Unable to save store contact & location details.");
    }

    updateTag("settings");
    revalidatePath("/", "layout");
    revalidatePath("/admin/settings");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}

const sizeChartDataSchema = z.object({
  columns: z
    .array(z.string().trim().min(1, "Column name cannot be empty.").max(40))
    .min(1, "At least one measurement column is required.")
    .max(8, "At most 8 measurement columns are allowed."),
  rows: z
    .array(
      z.object({
        size: z.string().trim().min(1, "Size label cannot be empty.").max(20),
        values: z.array(z.string().trim().max(30)).max(8),
      })
    )
    .min(1, "At least one size row is required.")
    .max(20, "At most 20 size rows are allowed."),
  note: z.string().trim().max(160).optional(),
});

export async function updateDefaultSizeChartAction(input: {
  columns: string[];
  rows: { size: string; values: string[] }[];
  note?: string;
}): Promise<ActionResult<void>> {
  try {
    const adminUser = await requireAdminUser();
    const parsed = parseWithSchema(sizeChartDataSchema, input);
    const admin = createAdminClient();

    const { data: existingRow } = await admin
      .from("site_settings")
      .select("value")
      .eq("key", "size_charts_config")
      .maybeSingle();

    const existingValue =
      existingRow?.value &&
      typeof existingRow.value === "object" &&
      !Array.isArray(existingRow.value)
        ? (existingRow.value as Record<string, unknown>)
        : {};

    const normalizedRows = parsed.rows.map((r) => ({
      size: r.size,
      values: parsed.columns.map((_, idx) => r.values[idx] ?? ""),
    }));

    const { error } = await admin.from("site_settings").upsert(
      {
        key: "size_charts_config",
        value: {
          ...existingValue,
          default_chart: {
            columns: parsed.columns,
            rows: normalizedRows,
            note: parsed.note || "Garment Measurements in Inches",
          },
        },
        updated_by: adminUser.id,
      },
      { onConflict: "key" }
    );

    if (error) {
      throw new ValidationError("Unable to save default size chart.");
    }

    updateTag("settings");
    updateTag("catalog");
    revalidatePath("/admin/sizes");
    revalidatePath("/admin/products");
    revalidatePath("/products", "layout");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}
