import type { Metadata } from "next";
import { Suspense } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbListSchema } from "@/lib/schema";
import { buildPageMetadata } from "@/lib/seo";
import { ShopCatalogSkeleton } from "@/components/ui/Skeleton";
import {
  getActiveCategories,
  getActiveProductSizes,
  getAllActiveCatalogProducts,
  getHeroBannersConfig,
  getPromoBannersConfig,
} from "@/lib/catalog";
import { ShopCatalogClient } from "@/components/storefront/ShopCatalogClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Shop All Women's Fashion & Intimates",
  description:
    "Browse Zavia Casa hijabs, shawls, innerwear, nightwear, tops, tunics, and co-ord sets crafted in breathable fabrics and warm neutrals.",
  path: "/shop",
});

async function ShopCatalogLoader() {
  const [categories, availableSizes, products, promoBanners, heroBanners] =
    await Promise.all([
      getActiveCategories(),
      getActiveProductSizes(),
      getAllActiveCatalogProducts(),
      getPromoBannersConfig(),
      getHeroBannersConfig(),
    ]);

  const defaultBannerImageUrl =
    promoBanners?.featured?.imageUrl ?? heroBanners[0]?.imageUrl ?? null;

  return (
    <ShopCatalogClient
      categories={categories}
      availableSizes={availableSizes}
      products={products}
      defaultBannerImageUrl={defaultBannerImageUrl}
    />
  );
}

export default function ShopPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <JsonLd
        data={buildBreadcrumbListSchema([
          { name: "Home", path: "/" },
          { name: "Shop", path: "/shop" },
        ])}
      />
      <Suspense fallback={<ShopCatalogSkeleton />}>
        <ShopCatalogLoader />
      </Suspense>
    </div>
  );
}
