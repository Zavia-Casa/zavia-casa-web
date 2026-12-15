import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/shop",
          "/collections",
          "/products",
          "/about",
          "/contact",
          "/privacy-policy",
        ],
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
