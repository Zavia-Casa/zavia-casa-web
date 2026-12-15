import type { Metadata } from "next";
import { getSiteUrl } from "@/lib/env";

export const SITE_BRAND_NAME = "ZAVIA CASA";

/**
 * Normalizes whitespace and trims a description to an SEO-friendly length
 * at a word boundary without cutting words in half.
 */
export function truncateMetaDescription(
  raw: string | null | undefined,
  maxLength = 158
): string {
  const cleaned = (raw ?? "").replace(/\s+/g, " ").trim();
  if (!cleaned) return "";
  if (cleaned.length <= maxLength) return cleaned;

  const sliced = cleaned.slice(0, maxLength - 3);
  const lastSpace = sliced.lastIndexOf(" ");
  const cut = lastSpace > Math.floor(maxLength * 0.6) ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.trimEnd()}...`;
}

export interface PageMetadataOptions {
  /** Page title segment (formatted via root template "%s | ZAVIA CASA"). */
  title?: string;
  /** Full title bypassing the root template (used for Homepage). */
  absoluteTitle?: string;
  description: string;
  /** Route path starting with "/" (e.g. "/", "/shop", "/products/my-item"). */
  path: string;
  image?: {
    url: string;
    alt: string;
    width?: number;
    height?: number;
  } | null;
  noIndex?: boolean;
}

/**
 * Builds consistent Next.js Metadata with canonical URL, Open Graph, and Twitter/X card tags
 * anchored to the official production domain (https://zaviacasa.in).
 */
export function buildPageMetadata(options: PageMetadataOptions): Metadata {
  const siteUrl = getSiteUrl();
  const normalizedPath =
    options.path === "/"
      ? "/"
      : options.path.startsWith("/")
        ? options.path
        : `/${options.path}`;
  const canonicalUrl = `${siteUrl}${normalizedPath}`;
  const description = truncateMetaDescription(options.description);

  const ogTitle =
    options.absoluteTitle ??
    (options.title ? `${options.title} | ${SITE_BRAND_NAME}` : SITE_BRAND_NAME);

  const ogImages = options.image?.url
    ? [
        {
          url: options.image.url,
          alt: options.image.alt,
          ...(options.image.width ? { width: options.image.width } : {}),
          ...(options.image.height ? { height: options.image.height } : {}),
        },
      ]
    : undefined;

  return {
    title: options.absoluteTitle
      ? { absolute: options.absoluteTitle }
      : options.title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    ...(options.noIndex
      ? {
          robots: {
            index: false,
            follow: true,
          },
        }
      : {}),
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: SITE_BRAND_NAME,
      title: ogTitle,
      description,
      url: canonicalUrl,
      ...(ogImages ? { images: ogImages } : {}),
    },
    twitter: {
      card: ogImages ? "summary_large_image" : "summary",
      title: ogTitle,
      description,
      ...(ogImages ? { images: ogImages.map((img) => img.url) } : {}),
    },
  };
}
