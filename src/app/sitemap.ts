import type { MetadataRoute } from "next";
import { createPublicAnonClient } from "@/lib/supabase/public";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "https://zaviacasa.com";

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: "daily", priority: 1.0 },
    { url: `${siteUrl}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/collections`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/contact`, changeFrequency: "monthly", priority: 0.5 },
  ];

  const supabase = createPublicAnonClient();
  if (!supabase) {
    return staticRoutes;
  }

  const [{ data: collections }, { data: products }] = await Promise.all([
    supabase
      .from("collections")
      .select("slug, updated_at")
      .eq("is_active", true)
      .limit(100),
    supabase
      .from("products")
      .select("slug, updated_at")
      .eq("is_active", true)
      .limit(500),
  ]);

  const collectionRoutes: MetadataRoute.Sitemap = (collections ?? []).map(
    (c) => ({
      url: `${siteUrl}/collections/${c.slug}`,
      lastModified: c.updated_at,
      changeFrequency: "weekly",
      priority: 0.7,
    })
  );

  const productRoutes: MetadataRoute.Sitemap = (products ?? []).map((p) => ({
    url: `${siteUrl}/products/${p.slug}`,
    lastModified: p.updated_at,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...collectionRoutes, ...productRoutes];
}
