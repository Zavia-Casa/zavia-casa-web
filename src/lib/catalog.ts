import { cacheLife } from "next/cache";
import { createPublicAnonClient } from "@/lib/supabase/public";
import type { PaginatedResult } from "@/types";

export type ProductSortOption = "newest" | "price_asc" | "price_desc" | "featured";

export interface CatalogCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
}

export interface CatalogCollection {
  id: string;
  name: string;
  slug: string;
  subtitle: string | null;
  description: string | null;
  image_url: string | null;
  display_order: number;
}

export interface CatalogProductImage {
  id: string;
  variant_id?: string | null;
  cloudinary_url: string;
  alt_text: string;
  display_order: number;
}

export interface CatalogProductVariant {
  id: string;
  sku: string;
  size: string;
  color: string;
  stock_quantity: number;
  is_active: boolean;
  images?: CatalogProductImage[];
}

export interface CatalogProduct {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string;
  price_paise: number;
  compare_at_price_paise: number | null;
  is_featured: boolean;
  created_at: string;
  images: CatalogProductImage[];
  variants: CatalogProductVariant[];
}

export interface ShippingConfig {
  freeShippingThresholdPaise: number;
  standardShippingPaise: number;
}

const DEFAULT_SHIPPING_CONFIG: ShippingConfig = {
  freeShippingThresholdPaise: 99900,
  standardShippingPaise: 9900,
};

export async function getShippingConfig(): Promise<ShippingConfig> {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicAnonClient();
  if (!supabase) {
    return DEFAULT_SHIPPING_CONFIG;
  }

  try {
    const { data } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "shipping_config")
      .maybeSingle();

    const value = data?.value as Record<string, unknown> | undefined;
    if (!value) {
      return DEFAULT_SHIPPING_CONFIG;
    }

    const threshold =
      typeof value.free_shipping_threshold_paise === "number" &&
      value.free_shipping_threshold_paise >= 0
        ? value.free_shipping_threshold_paise
        : DEFAULT_SHIPPING_CONFIG.freeShippingThresholdPaise;

    const standard =
      typeof value.standard_shipping_paise === "number" &&
      value.standard_shipping_paise >= 0
        ? value.standard_shipping_paise
        : DEFAULT_SHIPPING_CONFIG.standardShippingPaise;

    return {
      freeShippingThresholdPaise: threshold,
      standardShippingPaise: standard,
    };
  } catch {
    return DEFAULT_SHIPPING_CONFIG;
  }
}

export async function getActiveCategories(): Promise<CatalogCategory[]> {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicAnonClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("categories")
    .select("id, name, slug, description, image_url, display_order")
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  return data ?? [];
}

export async function getActiveCollections(): Promise<CatalogCollection[]> {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicAnonClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("collections")
    .select("id, name, slug, subtitle, description, image_url, display_order")
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  return data ?? [];
}

export async function getCollectionBySlug(
  slug: string
): Promise<CatalogCollection | null> {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicAnonClient();
  if (!supabase) return null;

  const { data } = await supabase
    .from("collections")
    .select("id, name, slug, subtitle, description, image_url, display_order")
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  return data ?? null;
}

export interface ProductQueryOptions {
  categorySlug?: string;
  collectionSlug?: string;
  search?: string;
  sort?: ProductSortOption;
  featuredOnly?: boolean;
  page?: number;
  pageSize?: number;
}

export async function queryActiveProducts(
  options: ProductQueryOptions = {}
): Promise<PaginatedResult<CatalogProduct>> {
  const page = Math.max(1, options.page ?? 1);
  const pageSize = Math.min(48, Math.max(1, options.pageSize ?? 12));

  const supabase = createPublicAnonClient();
  if (!supabase) {
    return { items: [], total: 0, page, pageSize, hasMore: false };
  }

  let categoryIdFilter: string | undefined;
  if (options.categorySlug && options.categorySlug !== "all") {
    const { data: cat } = await supabase
      .from("categories")
      .select("id")
      .eq("slug", options.categorySlug)
      .eq("is_active", true)
      .maybeSingle();

    if (!cat) {
      return { items: [], total: 0, page, pageSize, hasMore: false };
    }
    categoryIdFilter = cat.id;
  }

  let productIdsFilter: string[] | undefined;
  if (options.collectionSlug) {
    const { data: col } = await supabase
      .from("collections")
      .select("id")
      .eq("slug", options.collectionSlug)
      .eq("is_active", true)
      .maybeSingle();

    if (!col) {
      return { items: [], total: 0, page, pageSize, hasMore: false };
    }

    const { data: colLinks } = await supabase
      .from("collection_products")
      .select("product_id")
      .eq("collection_id", col.id);

    productIdsFilter = (colLinks ?? []).map((row) => row.product_id);
    if (productIdsFilter.length === 0) {
      return { items: [], total: 0, page, pageSize, hasMore: false };
    }
  }

  let query = supabase
    .from("products")
    .select(
      "id, category_id, name, slug, description, price_paise, compare_at_price_paise, is_featured, created_at",
      { count: "exact" }
    )
    .eq("is_active", true);

  if (categoryIdFilter) {
    query = query.eq("category_id", categoryIdFilter);
  }

  if (productIdsFilter) {
    query = query.in("id", productIdsFilter);
  }

  if (options.featuredOnly) {
    query = query.eq("is_featured", true);
  }

  if (options.search && options.search.trim().length > 0) {
    const safeSearch = options.search
      .trim()
      .replace(/[%_,]/g, " ")
      .slice(0, 80);
    query = query.or(
      `name.ilike.%${safeSearch}%,description.ilike.%${safeSearch}%`
    );
  }

  switch (options.sort) {
    case "price_asc":
      query = query.order("price_paise", { ascending: true });
      break;
    case "price_desc":
      query = query.order("price_paise", { ascending: false });
      break;
    case "featured":
      query = query
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false });
      break;
    case "newest":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data: products, count } = await query;

  if (!products || products.length === 0) {
    return { items: [], total: count ?? 0, page, pageSize, hasMore: false };
  }

  const productIds = products.map((p) => p.id);

  const [{ data: images }, { data: variants }] = await Promise.all([
    supabase
      .from("product_images")
      .select(
        "id, product_id, variant_id, cloudinary_url, alt_text, display_order"
      )
      .in("product_id", productIds)
      .order("display_order", { ascending: true }),
    supabase
      .from("product_variants")
      .select("id, product_id, sku, size, color, stock_quantity, is_active")
      .in("product_id", productIds)
      .eq("is_active", true),
  ]);

  const imagesByProduct = new Map<string, CatalogProductImage[]>();
  const imagesByVariant = new Map<string, CatalogProductImage[]>();
  for (const img of images ?? []) {
    const entry: CatalogProductImage = {
      id: img.id,
      variant_id: img.variant_id,
      cloudinary_url: img.cloudinary_url,
      alt_text: img.alt_text,
      display_order: img.display_order,
    };
    if (img.variant_id) {
      const vList = imagesByVariant.get(img.variant_id) ?? [];
      vList.push(entry);
      imagesByVariant.set(img.variant_id, vList);
    } else {
      const pList = imagesByProduct.get(img.product_id) ?? [];
      pList.push(entry);
      imagesByProduct.set(img.product_id, pList);
    }
  }

  const variantsByProduct = new Map<string, CatalogProductVariant[]>();
  for (const v of variants ?? []) {
    const list = variantsByProduct.get(v.product_id) ?? [];
    list.push({
      id: v.id,
      sku: v.sku,
      size: v.size,
      color: v.color,
      stock_quantity: v.stock_quantity,
      is_active: v.is_active,
      images: imagesByVariant.get(v.id) ?? [],
    });
    variantsByProduct.set(v.product_id, list);
  }

  const items: CatalogProduct[] = products.map((p) => ({
    ...p,
    images: imagesByProduct.get(p.id) ?? [],
    variants: variantsByProduct.get(p.id) ?? [],
  }));

  const total = count ?? items.length;
  return {
    items,
    total,
    page,
    pageSize,
    hasMore: from + items.length < total,
  };
}

export async function getActiveProductBySlug(
  slug: string
): Promise<CatalogProduct | null> {
  "use cache";
  cacheLife("minutes");

  const supabase = createPublicAnonClient();
  if (!supabase) return null;

  const { data: product } = await supabase
    .from("products")
    .select(
      "id, category_id, name, slug, description, price_paise, compare_at_price_paise, is_featured, created_at"
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (!product) return null;

  const [{ data: images }, { data: variants }] = await Promise.all([
    supabase
      .from("product_images")
      .select("id, variant_id, cloudinary_url, alt_text, display_order")
      .eq("product_id", product.id)
      .order("display_order", { ascending: true }),
    supabase
      .from("product_variants")
      .select("id, sku, size, color, stock_quantity, is_active")
      .eq("product_id", product.id)
      .eq("is_active", true)
      .order("size", { ascending: true }),
  ]);

  const allImages = images ?? [];
  const generalImages = allImages.filter((img) => img.variant_id === null);
  const enrichedVariants: CatalogProductVariant[] = (variants ?? []).map((v) => ({
    ...v,
    images: allImages.filter((img) => img.variant_id === v.id),
  }));

  return {
    ...product,
    images: generalImages,
    variants: enrichedVariants,
  };
}
