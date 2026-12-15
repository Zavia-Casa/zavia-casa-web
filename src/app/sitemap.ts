import type { MetadataRoute } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { getSiteUrl } from "@/lib/env";
import { createPublicAnonClient } from "@/lib/supabase/public";

interface SitemapDynamicRecord {
  slug: string;
  updated_at: string | null;
}

async function getSitemapDynamicRecords(): Promise<{
  collections: SitemapDynamicRecord[];
  products: SitemapDynamicRecord[];
}> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");

  const supabase = createPublicAnonClient();
  if (!supabase) {
    return { collections: [], products: [] };
  }

  const [{ data: collections }, { data: products }] = await Promise.all([
    supabase
      .from("collections")
      .select("slug, updated_at")
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .limit(1000),
    supabase
      .from("products")
      .select("slug, updated_at")
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .limit(5000),
  ]);

  return {
    collections: collections ?? [],
    products: products ?? [],
  };
}

function toSafeLastModified(raw: string | null | undefined): Date | undefined {
  if (!raw) return undefined;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return undefined;
  // Never emit arbitrary future modification dates
  if (parsed.getTime() > Date.now()) return undefined;
  return parsed;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: "daily", priority: 1.0 },
    { url: `${siteUrl}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/collections`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/contact`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/privacy-policy`, changeFrequency: "yearly", priority: 0.3 },
  ];

  const { collections, products } = await getSitemapDynamicRecords();

  const seenUrls = new Set<string>(staticRoutes.map((entry) => entry.url));
  const dynamicRoutes: MetadataRoute.Sitemap = [];

  for (const c of collections) {
    const slug = c.slug?.trim();
    if (!slug) continue;
    const url = `${siteUrl}/collections/${slug}`;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);
    dynamicRoutes.push({
      url,
      lastModified: toSafeLastModified(c.updated_at),
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  for (const p of products) {
    const slug = p.slug?.trim();
    if (!slug) continue;
    const url = `${siteUrl}/products/${slug}`;
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);
    dynamicRoutes.push({
      url,
      lastModified: toSafeLastModified(p.updated_at),
      changeFrequency: "weekly",
      priority: 0.8,
    });
  }

  return [...staticRoutes, ...dynamicRoutes];
}
