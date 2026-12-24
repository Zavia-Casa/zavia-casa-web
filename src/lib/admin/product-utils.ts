/**
 * Pure utility helpers for ZAVIA CASA admin product management.
 * Keeps currency conversions strictly integer-based (paise) with zero floating-point drift.
 */

export const LOW_STOCK_THRESHOLD = 5;
export const MAX_PRODUCT_IMAGES = 5;
export const MAX_VARIANT_COMMON_IMAGES = 2;
export const MAX_VARIANT_IMAGES = 2;

export function generateSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 120);
}

/**
 * Converts a rupee string (e.g. "1499", "1499.5", "1,499.50") into integer paise
 * using string-based decimal parsing so floating-point precision issues never occur.
 * Returns null if the input is empty or invalid.
 */
export function rupeesToPaise(raw: string): number | null {
  const cleaned = raw.replace(/,/g, "").trim();
  if (!cleaned) return null;
  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) {
    return null;
  }

  const [wholePart, fracPart = ""] = cleaned.split(".");
  const whole = Number.parseInt(wholePart, 10);
  const paise = Number.parseInt(fracPart.padEnd(2, "0"), 10);

  if (!Number.isSafeInteger(whole) || !Number.isSafeInteger(paise)) {
    return null;
  }

  const total = whole * 100 + paise;
  return Number.isSafeInteger(total) ? total : null;
}

/**
 * Formats integer paise for an INR input field without scientific notation or float drift.
 */
export function paiseToRupeesInput(paise: number | null | undefined): string {
  if (paise === null || paise === undefined || !Number.isFinite(paise)) {
    return "";
  }
  const whole = Math.floor(paise / 100);
  const rem = paise % 100;
  if (rem === 0) return String(whole);
  return `${whole}.${String(rem).padStart(2, "0").replace(/0$/, "")}`;
}

/**
 * Returns the integer discount percentage (1..99) when compare-at price exceeds selling price.
 */
export function calculateDiscountPercent(
  pricePaise: number,
  compareAtPaise: number | null | undefined
): number | null {
  if (
    !compareAtPaise ||
    compareAtPaise <= 0 ||
    pricePaise <= 0 ||
    compareAtPaise <= pricePaise
  ) {
    return null;
  }
  return Math.round(((compareAtPaise - pricePaise) * 100) / compareAtPaise);
}

/**
 * Generates a deterministic, meaningful product SKU from the product name.
 * Example: "Premium Cotton Kurta" -> "ZC-PRE-KUR-001".
 */
export function generateProductSku(productName: string, sequence = 1): string {
  const words = productName
    .trim()
    .replace(/[^a-zA-Z0-9\s]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return "";

  const seq = String(Math.max(1, sequence)).padStart(3, "0");
  const first = words[0].toUpperCase().slice(0, 3);
  if (words.length === 1) {
    return `ZC-${first}-${seq}`;
  }
  const last = words[words.length - 1].toUpperCase().slice(0, 3);
  return `ZC-${first}-${last}-${seq}`;
}

/**
 * Generates a deterministic uppercase SKU for a product variant from product name, size, and color.
 * Example: ("Premium Cotton Kurta", "S", "Beige") -> "ZC-PRE-KUR-S-BEIGE".
 */
export function generateVariantSku(
  productNameOrSlug: string,
  size: string,
  color: string,
  index = 0
): string {
  const words = productNameOrSlug
    .trim()
    .replace(/[^a-zA-Z0-9\s]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);

  let prefix = "ZC";
  if (words.length === 1) {
    prefix = `ZC-${words[0].toUpperCase().slice(0, 3)}`;
  } else if (words.length >= 2) {
    prefix = `ZC-${words[0].toUpperCase().slice(0, 3)}-${words[words.length - 1]
      .toUpperCase()
      .slice(0, 3)}`;
  }

  const sz = size.replace(/[^a-zA-Z0-9]+/g, "").toUpperCase().slice(0, 12);
  const col = color.replace(/[^a-zA-Z0-9]+/g, "").toUpperCase().slice(0, 12);

  if (!sz && !col) {
    return `${prefix}-V${String(index + 1).padStart(2, "0")}`;
  }
  return `${prefix}-${sz || "OS"}-${col || "STD"}`;
}

/**
 * Ensures an auto-generated SKU does not collide with any SKU already in `usedSkus`
 * (case-insensitive). Mutates `usedSkus` by adding the returned unique SKU.
 */
export function claimUniqueSku(
  baseSku: string,
  usedSkus: Set<string>
): string {
  const cleanBase = baseSku.trim().toUpperCase() || "ZC-VAR";
  if (!usedSkus.has(cleanBase)) {
    usedSkus.add(cleanBase);
    return cleanBase;
  }

  let counter = 2;
  while (usedSkus.has(`${cleanBase}-${counter}`)) {
    counter += 1;
  }
  const unique = `${cleanBase}-${counter}`;
  usedSkus.add(unique);
  return unique;
}

/**
 * Validates that a product image URL is a trusted HTTPS Supabase Storage URL,
 * a trusted HTTPS Cloudinary URL, or an existing relative /images/ path.
 */
export function isTrustedProductImageUrl(
  rawUrl: string,
  options?: { expectedSupabaseUrl?: string; expectedCloudName?: string }
): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  // Allow existing local seeded /images/* assets
  if (trimmed.startsWith("/images/") && !trimmed.includes("..")) {
    return true;
  }

  // Allow Supabase Storage public object URLs
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:") {
      if (
        parsed.pathname.includes("/storage/v1/object/public/") &&
        parsed.hostname.endsWith(".supabase.co")
      ) {
        if (options?.expectedSupabaseUrl) {
          const expectedHost = new URL(options.expectedSupabaseUrl).hostname;
          if (parsed.hostname !== expectedHost) return false;
        }
        return true;
      }
    }
  } catch {
    return false;
  }

  return isTrustedCloudinaryUrl(trimmed, options?.expectedCloudName);
}

/**
 * Validates that a product image URL is a trusted HTTPS Cloudinary URL
 * (or matches the configured cloud name when provided).
 */
export function isTrustedCloudinaryUrl(
  rawUrl: string,
  expectedCloudName?: string
): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "https:") return false;
    if (parsed.hostname !== "res.cloudinary.com") return false;
    if (!parsed.pathname.includes("/image/upload/")) return false;
    if (expectedCloudName) {
      const prefix = `/${expectedCloudName}/`;
      if (!parsed.pathname.startsWith(prefix)) return false;
    }
    return true;
  } catch {
    return false;
  }
}
