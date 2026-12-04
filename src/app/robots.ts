import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "https://zaviacasa.com";

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/shop", "/collections", "/products", "/about", "/contact"],
        disallow: [
          "/admin",
          "/account",
          "/checkout",
          "/cart",
          "/orders",
          "/api",
          "/auth",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
