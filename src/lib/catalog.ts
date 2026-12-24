import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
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

export interface CatalogProductFeature {
  id: string;
  feature_key: string;
  feature_value: string;
  display_order: number;
}

export interface CatalogProductVariant {
  id: string;
  sku: string;
  size: string;
  color: string;
  color_hex?: string | null;
  stock_quantity: number;
  price_paise?: number | null;
  compare_at_price_paise?: number | null;
  is_active: boolean;
  images?: CatalogProductImage[];
}

export interface CatalogProduct {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  product_code?: string | null;
  description: string;
  price_paise: number;
  compare_at_price_paise: number | null;
  is_featured: boolean;
  created_at: string;
  images: CatalogProductImage[];
  commonImages?: CatalogProductImage[];
  features?: CatalogProductFeature[];
  variants: CatalogProductVariant[];
}

/**
 * Picks which images to display first on storefront cards and pages:
 * 1. First active in-stock variant that has color-wise images.
 * 2. General product images (Single Product mode).
 * 3. First variant with images (fallback when all variants are out of stock).
 */
const PRODUCT_SELECT_WITH_CODE =
  "id, category_id, name, slug, product_code, description, price_paise, compare_at_price_paise, is_featured, created_at";
const PRODUCT_SELECT_LEGACY =
  "id, category_id, name, slug, description, price_paise, compare_at_price_paise, is_featured, created_at";

function isMissingProductCodeColumnError(
  error: { message?: string } | null
): boolean {
  return Boolean(error?.message && error.message.includes("product_code"));
}

type RawCatalogProductRow = {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  product_code?: string | null;
  description: string;
  price_paise: number;
  compare_at_price_paise: number | null;
  is_featured: boolean;
  created_at: string;
};

async function hydrateCatalogProducts(
  supabase: NonNullable<ReturnType<typeof createPublicAnonClient>>,
  products: RawCatalogProductRow[]
): Promise<CatalogProduct[]> {
  if (products.length === 0) return [];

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
      .eq("is_active", true)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true }),
  ]);

  const imagesByProduct = new Map<string, CatalogProductImage[]>();
  const imagesByVariant = new Map<string, CatalogProductImage[]>();
  for (const img of images ?? []) {
    const cleanUrl = img.cloudinary_url.trim();
    if (!cleanUrl || cleanUrl.startsWith("/images/")) continue;
    const entry: CatalogProductImage = {
      id: img.id,
      variant_id: img.variant_id,
      cloudinary_url: cleanUrl,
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

  return products.map((p) => {
    const productVariants = variantsByProduct.get(p.id) ?? [];
    const generalImages = imagesByProduct.get(p.id) ?? [];
    return {
      ...p,
      images: resolveDisplayImages(generalImages, productVariants),
      variants: productVariants,
    };
  });
}

function resolveDisplayImages(
  generalImages: CatalogProductImage[],
  variants: CatalogProductVariant[]
): CatalogProductImage[] {
  if (generalImages.length > 0) {
    return generalImages;
  }
  const firstInStockWithImages = variants.find(
    (v) => v.is_active && v.stock_quantity > 0 && (v.images?.length ?? 0) > 0
  );
  if (firstInStockWithImages?.images?.length) {
    return firstInStockWithImages.images;
  }
  const firstAnyWithImages = variants.find((v) => (v.images?.length ?? 0) > 0);
  return firstAnyWithImages?.images ?? [];
}

export interface ShippingConfig {
  freeShippingThresholdPaise: number;
  standardShippingPaise: number;
}

export interface AnnouncementBarConfig {
  messages: string[];
  links: { label: string; href: string }[];
}

export interface HeroBannerConfig {
  id: string;
  titleLines: string[];
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string | null;
  imageAlt: string;
  mobileImageUrl?: string | null;
  mobileTitleLines?: string[];
  mobileSubtitle?: string;
  mobileCtaLabel?: string;
}

export interface FeaturedPromoBanner {
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string | null;
  imageAlt: string;
}

export interface DualPromoBannerItem {
  id: string;
  titleLines: string[];
  subtitle: string;
  badge: string | null;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string | null;
  imageAlt: string;
}

export interface PromoBannersConfig {
  featured: FeaturedPromoBanner | null;
  dual: DualPromoBannerItem[];
}

export interface InstagramGalleryItem {
  id: string;
  imageUrl: string;
  alt: string;
  href: string;
}

export interface InstagramGalleryConfig {
  handle: string;
  url: string;
  items: InstagramGalleryItem[];
}

export interface FooterColumn {
  title: string;
  links: { label: string; href: string }[];
}

export interface FooterSocialLinks {
  instagram: string | null;
  facebook: string | null;
  pinterest: string | null;
  tiktok: string | null;
  youtube: string | null;
}

export interface FooterBusinessDetails {
  address: string;
  phone: string;
  email: string;
  hours: string;
  mapUrl: string;
}

export interface FooterConfig {
  tagline: string;
  copyright: string;
  socialLinks: FooterSocialLinks;
  columns: FooterColumn[];
  businessDetails: FooterBusinessDetails;
}

export interface AboutPagePillar {
  id: string;
  title: string;
  description: string;
}

export interface AboutPageConfig {
  eyebrow: string;
  headline: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string | null;
  imageAlt: string;
  pillars: AboutPagePillar[];
}

export interface ContactPageCard {
  id: string;
  title: string;
  body: string;
}

export interface ContactPageConfig {
  eyebrow: string;
  headline: string;
  subtitle: string;
  cards: ContactPageCard[];
}

async function getAllPublicSiteSettings(): Promise<
  Record<string, Record<string, unknown>>
> {
  "use cache";
  cacheLife("minutes");
  cacheTag("settings");

  const supabase = createPublicAnonClient();
  if (!supabase) return {};

  const { data, error } = await supabase
    .from("site_settings")
    .select("key, value");

  if (error || !data) return {};

  const map: Record<string, Record<string, unknown>> = {};
  for (const row of data) {
    if (
      row.key &&
      row.value &&
      typeof row.value === "object" &&
      !Array.isArray(row.value)
    ) {
      map[row.key] = row.value as Record<string, unknown>;
    }
  }
  return map;
}

async function getSiteSettingRecord(
  key: string
): Promise<Record<string, unknown> | null> {
  const all = await getAllPublicSiteSettings();
  return all[key] ?? null;
}

export async function getShippingConfig(): Promise<ShippingConfig | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("settings");

  const value = await getSiteSettingRecord("shipping_config");
  if (!value) return null;

  if (
    typeof value.free_shipping_threshold_paise !== "number" ||
    value.free_shipping_threshold_paise < 0 ||
    typeof value.standard_shipping_paise !== "number" ||
    value.standard_shipping_paise < 0
  ) {
    return null;
  }

  return {
    freeShippingThresholdPaise: value.free_shipping_threshold_paise,
    standardShippingPaise: value.standard_shipping_paise,
  };
}

export async function getAnnouncementBarConfig(): Promise<AnnouncementBarConfig | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("settings");

  const value = await getSiteSettingRecord("announcement_bar");
  if (!value) return null;

  const messages = Array.isArray(value.messages)
    ? value.messages.filter((m): m is string => typeof m === "string" && m.trim().length > 0)
    : [];
  const links = Array.isArray(value.links)
    ? value.links
        .filter(
          (l): l is { label: string; href: string } =>
            typeof l === "object" &&
            l !== null &&
            typeof (l as Record<string, unknown>).label === "string" &&
            typeof (l as Record<string, unknown>).href === "string"
        )
        .map((l) => ({ label: l.label, href: l.href }))
    : [];

  if (messages.length === 0 && links.length === 0) return null;
  return { messages, links };
}

function parseSingleHeroBanner(
  value: Record<string, unknown>,
  fallbackId: string
): HeroBannerConfig | null {
  const titleLines = Array.isArray(value.title_lines)
    ? value.title_lines.filter(
        (line): line is string =>
          typeof line === "string" && line.trim().length > 0
      )
    : [];
  const subtitle = typeof value.subtitle === "string" ? value.subtitle : "";
  const ctaLabel = typeof value.cta_label === "string" ? value.cta_label : "";
  const ctaHref = typeof value.cta_href === "string" ? value.cta_href : "";
  const imageUrl =
    typeof value.image_url === "string" && value.image_url.trim()
      ? value.image_url
      : null;
  const imageAlt = typeof value.image_alt === "string" ? value.image_alt : "";
  const mobileImageUrl =
    typeof value.mobile_image_url === "string" && value.mobile_image_url.trim()
      ? value.mobile_image_url
      : null;
  const mobileTitleLines = Array.isArray(value.mobile_title_lines)
    ? value.mobile_title_lines.filter(
        (line): line is string =>
          typeof line === "string" && line.trim().length > 0
      )
    : [];
  const mobileSubtitle =
    typeof value.mobile_subtitle === "string" ? value.mobile_subtitle : "";
  const mobileCtaLabel =
    typeof value.mobile_cta_label === "string" ? value.mobile_cta_label : "";
  const id =
    typeof value.id === "string" && value.id.trim() ? value.id : fallbackId;

  if (
    titleLines.length === 0 &&
    !imageUrl &&
    mobileTitleLines.length === 0 &&
    !mobileImageUrl
  ) {
    return null;
  }
  return {
    id,
    titleLines,
    subtitle,
    ctaLabel,
    ctaHref,
    imageUrl,
    imageAlt,
    mobileImageUrl,
    mobileTitleLines,
    mobileSubtitle,
    mobileCtaLabel,
  };
}

export function parseHeroBannersRecord(raw: unknown): HeroBannerConfig[] {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return [];
  const value = raw as Record<string, unknown>;

  if (Array.isArray(value.slides)) {
    return value.slides
      .filter(
        (item): item is Record<string, unknown> =>
          typeof item === "object" && item !== null && !Array.isArray(item)
      )
      .slice(0, 3)
      .map((item, idx) => parseSingleHeroBanner(item, `hero-${idx + 1}`))
      .filter((item): item is HeroBannerConfig => item !== null);
  }

  const single = parseSingleHeroBanner(value, "hero-1");
  return single ? [single] : [];
}

export async function getHeroBannersConfig(): Promise<HeroBannerConfig[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

  const value = await getSiteSettingRecord("hero_banner");
  if (!value) return [];

  return parseHeroBannersRecord(value);
}

export function parsePromoBannersRecord(raw: unknown): PromoBannersConfig | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;

  let featured: FeaturedPromoBanner | null = null;
  if (value.featured && typeof value.featured === "object" && !Array.isArray(value.featured)) {
    const f = value.featured as Record<string, unknown>;
    if (typeof f.title === "string" && f.title.trim()) {
      featured = {
        title: f.title,
        subtitle: typeof f.subtitle === "string" ? f.subtitle : "",
        ctaLabel: typeof f.cta_label === "string" ? f.cta_label : "",
        ctaHref: typeof f.cta_href === "string" ? f.cta_href : "",
        imageUrl: typeof f.image_url === "string" && f.image_url.trim() ? f.image_url : null,
        imageAlt: typeof f.image_alt === "string" ? f.image_alt : f.title,
      };
    }
  }

  const dual: DualPromoBannerItem[] = Array.isArray(value.dual)
    ? value.dual
        .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
        .map((item, idx) => ({
          id: typeof item.id === "string" ? item.id : `promo-${idx}`,
          titleLines: Array.isArray(item.title_lines)
            ? item.title_lines.filter((l): l is string => typeof l === "string" && l.trim().length > 0)
            : [],
          subtitle: typeof item.subtitle === "string" ? item.subtitle : "",
          badge: typeof item.badge === "string" && item.badge.trim() ? item.badge : null,
          ctaLabel: typeof item.cta_label === "string" ? item.cta_label : "",
          ctaHref: typeof item.cta_href === "string" ? item.cta_href : "",
          imageUrl: typeof item.image_url === "string" && item.image_url.trim() ? item.image_url : null,
          imageAlt: typeof item.image_alt === "string" ? item.image_alt : "",
        }))
        .filter((item) => item.titleLines.length > 0 || item.imageUrl !== null)
    : [];

  if (!featured && dual.length === 0) return null;
  return { featured, dual };
}

export async function getPromoBannersConfig(): Promise<PromoBannersConfig | null> {
  "use cache";
  cacheLife("minutes");

  const value = await getSiteSettingRecord("promo_banners");
  if (!value) return null;

  return parsePromoBannersRecord(value);
}

export async function getInstagramGalleryConfig(): Promise<InstagramGalleryConfig | null> {
  "use cache";
  cacheLife("minutes");

  const value = await getSiteSettingRecord("instagram_gallery");
  if (!value) return null;

  const handle = typeof value.handle === "string" ? value.handle : "";
  const url = typeof value.url === "string" ? value.url : "";
  const items: InstagramGalleryItem[] = Array.isArray(value.items)
    ? value.items
        .filter((item): item is Record<string, unknown> => typeof item === "object" && item !== null)
        .map((item, idx) => ({
          id: typeof item.id === "string" ? item.id : `ig-${idx}`,
          imageUrl: typeof item.image_url === "string" ? item.image_url : "",
          alt: typeof item.alt === "string" ? item.alt : "",
          href: typeof item.href === "string" ? item.href : url,
        }))
        .filter((item) => item.imageUrl.trim().length > 0)
    : [];

  if (items.length === 0) return null;
  return { handle, url, items };
}

export function parseFooterBusinessDetails(
  raw: unknown
): FooterBusinessDetails {
  const record =
    raw && typeof raw === "object" && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};

  return {
    address: typeof record.address === "string" ? record.address.trim() : "",
    phone: typeof record.phone === "string" ? record.phone.trim() : "",
    email: typeof record.email === "string" ? record.email.trim() : "",
    hours: typeof record.hours === "string" ? record.hours.trim() : "",
    mapUrl: typeof record.map_url === "string" ? record.map_url.trim() : "",
  };
}

export async function getFooterConfig(): Promise<FooterConfig | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("settings");

  const value = await getSiteSettingRecord("footer_config");
  if (!value) return null;

  const tagline = typeof value.tagline === "string" ? value.tagline : "";
  const copyright = typeof value.copyright === "string" ? value.copyright : "";
  const rawSocial =
    value.social_links && typeof value.social_links === "object" && !Array.isArray(value.social_links)
      ? (value.social_links as Record<string, unknown>)
      : {};

  const socialLinks: FooterSocialLinks = {
    instagram: typeof rawSocial.instagram === "string" && rawSocial.instagram.trim() ? rawSocial.instagram : null,
    facebook: typeof rawSocial.facebook === "string" && rawSocial.facebook.trim() ? rawSocial.facebook : null,
    pinterest: typeof rawSocial.pinterest === "string" && rawSocial.pinterest.trim() ? rawSocial.pinterest : null,
    tiktok: typeof rawSocial.tiktok === "string" && rawSocial.tiktok.trim() ? rawSocial.tiktok : null,
    youtube: typeof rawSocial.youtube === "string" && rawSocial.youtube.trim() ? rawSocial.youtube : null,
  };

  const columns: FooterColumn[] = Array.isArray(value.columns)
    ? value.columns
        .filter((col): col is Record<string, unknown> => typeof col === "object" && col !== null)
        .map((col) => ({
          title: typeof col.title === "string" ? col.title : "",
          links: Array.isArray(col.links)
            ? col.links
                .filter(
                  (l): l is { label: string; href: string } =>
                    typeof l === "object" &&
                    l !== null &&
                    typeof (l as Record<string, unknown>).label === "string" &&
                    typeof (l as Record<string, unknown>).href === "string"
                )
                .map((l) => ({ label: l.label, href: l.href }))
            : [],
        }))
        .filter((col) => col.title.trim().length > 0 && col.links.length > 0)
    : [];

  const businessDetails = parseFooterBusinessDetails(value.business_details);

  return { tagline, copyright, socialLinks, columns, businessDetails };
}

export async function getAboutPageConfig(): Promise<AboutPageConfig | null> {
  "use cache";
  cacheLife("minutes");

  const value = await getSiteSettingRecord("about_page");
  if (!value) return null;

  const headline = typeof value.headline === "string" ? value.headline : "";
  if (!headline.trim()) return null;

  const pillars: AboutPagePillar[] = Array.isArray(value.pillars)
    ? value.pillars
        .filter((p): p is Record<string, unknown> => typeof p === "object" && p !== null)
        .map((p, idx) => ({
          id: typeof p.id === "string" ? p.id : `pillar-${idx}`,
          title: typeof p.title === "string" ? p.title : "",
          description: typeof p.description === "string" ? p.description : "",
        }))
        .filter((p) => p.title.trim().length > 0)
    : [];

  return {
    eyebrow: typeof value.eyebrow === "string" ? value.eyebrow : "",
    headline,
    body: typeof value.body === "string" ? value.body : "",
    ctaLabel: typeof value.cta_label === "string" ? value.cta_label : "",
    ctaHref: typeof value.cta_href === "string" ? value.cta_href : "/shop",
    imageUrl: typeof value.image_url === "string" && value.image_url.trim() ? value.image_url : null,
    imageAlt: typeof value.image_alt === "string" ? value.image_alt : headline,
    pillars,
  };
}

export async function getContactPageConfig(): Promise<ContactPageConfig | null> {
  "use cache";
  cacheLife("minutes");

  const value = await getSiteSettingRecord("contact_page");
  if (!value) return null;

  const headline = typeof value.headline === "string" ? value.headline : "";
  if (!headline.trim()) return null;

  const cards: ContactPageCard[] = Array.isArray(value.cards)
    ? value.cards
        .filter((c): c is Record<string, unknown> => typeof c === "object" && c !== null)
        .map((c, idx) => ({
          id: typeof c.id === "string" ? c.id : `card-${idx}`,
          title: typeof c.title === "string" ? c.title : "",
          body: typeof c.body === "string" ? c.body : "",
        }))
        .filter((c) => c.title.trim().length > 0)
    : [];

  return {
    eyebrow: typeof value.eyebrow === "string" ? value.eyebrow : "",
    headline,
    subtitle: typeof value.subtitle === "string" ? value.subtitle : "",
    cards,
  };
}

export interface NavCategoryWithProducts {
  id: string;
  name: string;
  slug: string;
  products: { id: string; name: string; slug: string }[];
}

export async function getNavigationCategoriesWithProducts(): Promise<
  NavCategoryWithProducts[]
> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

  const supabase = createPublicAnonClient();
  if (!supabase) return [];

  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase
      .from("categories")
      .select("id, name, slug, display_order")
      .eq("is_active", true)
      .order("display_order", { ascending: true }),
    supabase
      .from("products")
      .select("id, name, slug, category_id")
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const productsByCategory = new Map<
    string,
    { id: string; name: string; slug: string }[]
  >();
  for (const p of products ?? []) {
    if (!p.category_id) continue;
    const list = productsByCategory.get(p.category_id) ?? [];
    if (list.length < 12) {
      list.push({ id: p.id, name: p.name, slug: p.slug });
      productsByCategory.set(p.category_id, list);
    }
  }

  return (categories ?? []).map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    products: productsByCategory.get(cat.id) ?? [],
  }));
}

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "XXL", "Standard", "One Size"];

export async function getActiveProductSizes(): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

  const supabase = createPublicAnonClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from("product_variants")
    .select("size")
    .eq("is_active", true)
    .gt("stock_quantity", 0);

  const unique = Array.from(
    new Set(
      (data ?? [])
        .map((row) => row.size?.trim())
        .filter((s): s is string => Boolean(s))
    )
  );

  return unique.sort((a, b) => {
    const idxA = SIZE_ORDER.indexOf(a);
    const idxB = SIZE_ORDER.indexOf(b);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.localeCompare(b, undefined, { numeric: true });
  });
}

export async function getActiveCategories(): Promise<CatalogCategory[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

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
  cacheTag("catalog");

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
  cacheTag("catalog");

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
  size?: string;
  minPricePaise?: number;
  maxPricePaise?: number;
  page?: number;
  pageSize?: number;
}

export async function queryActiveProducts(
  options: ProductQueryOptions = {}
): Promise<PaginatedResult<CatalogProduct>> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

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

  if (options.size && options.size.trim().length > 0 && options.size !== "all") {
    const { data: sizeRows } = await supabase
      .from("product_variants")
      .select("product_id")
      .eq("size", options.size.trim())
      .eq("is_active", true)
      .gt("stock_quantity", 0);

    const sizeProductIds = Array.from(
      new Set((sizeRows ?? []).map((row) => row.product_id))
    );
    if (sizeProductIds.length === 0) {
      return { items: [], total: 0, page, pageSize, hasMore: false };
    }

    if (productIdsFilter) {
      const sizeSet = new Set(sizeProductIds);
      productIdsFilter = productIdsFilter.filter((id) => sizeSet.has(id));
      if (productIdsFilter.length === 0) {
        return { items: [], total: 0, page, pageSize, hasMore: false };
      }
    } else {
      productIdsFilter = sizeProductIds;
    }
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const runProductQuery = (includeProductCode: boolean) => {
    let query = supabase
      .from("products")
      .select(
        includeProductCode ? PRODUCT_SELECT_WITH_CODE : PRODUCT_SELECT_LEGACY,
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

    if (typeof options.minPricePaise === "number" && options.minPricePaise >= 0) {
      query = query.gte("price_paise", options.minPricePaise);
    }

    if (typeof options.maxPricePaise === "number" && options.maxPricePaise >= 0) {
      query = query.lte("price_paise", options.maxPricePaise);
    }

    if (options.search && options.search.trim().length > 0) {
      const safeSearch = options.search
        .trim()
        .replace(/[%_,]/g, " ")
        .slice(0, 80);
      query = query.or(
        includeProductCode
          ? `name.ilike.%${safeSearch}%,description.ilike.%${safeSearch}%,product_code.ilike.%${safeSearch}%`
          : `name.ilike.%${safeSearch}%,description.ilike.%${safeSearch}%`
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

    return query.range(from, to);
  };

  const primary = await runProductQuery(true);
  let products = primary.data as unknown as RawCatalogProductRow[] | null;
  let count = primary.count;
  if (isMissingProductCodeColumnError(primary.error)) {
    const fallback = await runProductQuery(false);
    products = fallback.data as unknown as RawCatalogProductRow[] | null;
    count = fallback.count;
  }

  if (!products || products.length === 0) {
    return { items: [], total: count ?? 0, page, pageSize, hasMore: false };
  }

  const items = await hydrateCatalogProducts(supabase, products);
  const total = count ?? items.length;
  return {
    items,
    total,
    page,
    pageSize,
    hasMore: from + items.length < total,
  };
}

export async function getAllActiveCatalogProducts(): Promise<CatalogProduct[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

  const supabase = createPublicAnonClient();
  if (!supabase) return [];

  const primary = await supabase
    .from("products")
    .select(PRODUCT_SELECT_WITH_CODE)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(500);

  let products = primary.data as unknown as RawCatalogProductRow[] | null;
  if (isMissingProductCodeColumnError(primary.error)) {
    const fallback = await supabase
      .from("products")
      .select(PRODUCT_SELECT_LEGACY)
      .eq("is_active", true)
      .order("created_at", { ascending: false })
      .limit(500);
    products = fallback.data as unknown as RawCatalogProductRow[] | null;
  }

  if (!products || products.length === 0) return [];
  return hydrateCatalogProducts(supabase, products);
}

async function getCatalogColorsCached(): Promise<
  { id: string; name: string; hex_code: string }[]
> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const supabase = createPublicAnonClient();
  if (!supabase) return [];

  const { data } = await supabase.from("colors").select("id, name, hex_code");
  return data ?? [];
}

async function fetchActiveProductBySlugCached(
  slug: string
): Promise<CatalogProduct | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

  const supabase = createPublicAnonClient();
  if (!supabase) return null;

  const primary = await supabase
    .from("products")
    .select(PRODUCT_SELECT_WITH_CODE)
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  let product = primary.data as unknown as RawCatalogProductRow | null;
  if (isMissingProductCodeColumnError(primary.error)) {
    const fallback = await supabase
      .from("products")
      .select(PRODUCT_SELECT_LEGACY)
      .eq("slug", slug)
      .eq("is_active", true)
      .maybeSingle();
    product = fallback.data as unknown as RawCatalogProductRow | null;
  }

  if (!product) return null;

  const [{ data: images }, { data: variants }, { data: features }, colors] =
    await Promise.all([
      supabase
        .from("product_images")
        .select("id, variant_id, cloudinary_url, alt_text, display_order")
        .eq("product_id", product.id)
        .order("display_order", { ascending: true }),
      supabase
        .from("product_variants")
        .select(
          "id, sku, size, color, color_id, stock_quantity, price_paise, compare_at_price_paise, is_active"
        )
        .eq("product_id", product.id)
        .eq("is_active", true)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true }),
      supabase
        .from("product_features")
        .select("id, feature_key, feature_value, display_order")
        .eq("product_id", product.id)
        .order("display_order", { ascending: true }),
      getCatalogColorsCached(),
    ]);

  const colorHexById = new Map(colors.map((c) => [c.id, c.hex_code]));
  const colorHexByName = new Map(
    colors.map((c) => [c.name.trim().toLowerCase(), c.hex_code])
  );

  const allImages = (images ?? []).filter((img) => {
    const u = img.cloudinary_url.trim();
    return u.length > 0 && !u.startsWith("/images/");
  });
  const generalImages = allImages.filter((img) => img.variant_id === null);
  const enrichedVariants: CatalogProductVariant[] = (variants ?? []).map((v) => ({
    id: v.id,
    sku: v.sku,
    size: v.size,
    color: v.color,
    color_hex:
      (v.color_id ? colorHexById.get(v.color_id) : undefined) ??
      colorHexByName.get(v.color.trim().toLowerCase()) ??
      null,
    stock_quantity: v.stock_quantity,
    price_paise: v.price_paise,
    compare_at_price_paise: v.compare_at_price_paise,
    is_active: v.is_active,
    images: allImages.filter((img) => img.variant_id === v.id),
  }));

  return {
    ...product,
    images: resolveDisplayImages(generalImages, enrichedVariants),
    commonImages: generalImages,
    features: features ?? [],
    variants: enrichedVariants,
  };
}

export const getActiveProductBySlug = cache(fetchActiveProductBySlugCached);

async function fetchRelatedProductsByCategoryCached(
  categoryId: string,
  excludeProductId: string,
  limit = 4
): Promise<CatalogProduct[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

  const supabase = createPublicAnonClient();
  if (!supabase || !categoryId) return [];

  const primary = await supabase
    .from("products")
    .select(PRODUCT_SELECT_WITH_CODE)
    .eq("is_active", true)
    .eq("category_id", categoryId)
    .neq("id", excludeProductId)
    .order("created_at", { ascending: false })
    .limit(limit);

  let products = primary.data as unknown as RawCatalogProductRow[] | null;
  if (isMissingProductCodeColumnError(primary.error)) {
    const fallback = await supabase
      .from("products")
      .select(PRODUCT_SELECT_LEGACY)
      .eq("is_active", true)
      .eq("category_id", categoryId)
      .neq("id", excludeProductId)
      .order("created_at", { ascending: false })
      .limit(limit);
    products = fallback.data as unknown as RawCatalogProductRow[] | null;
  }

  if (!products || products.length === 0) return [];
  return hydrateCatalogProducts(supabase, products);
}

export const getRelatedProductsByCategory = cache(
  fetchRelatedProductsByCategoryCached
);
