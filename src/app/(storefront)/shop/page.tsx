import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopCatalogSkeleton } from "@/components/ui/Skeleton";
import {
  getActiveCategories,
  getActiveProductSizes,
  getAllActiveCatalogProducts,
  getHeroBannersConfig,
  getPromoBannersConfig,
} from "@/lib/catalog";
import { ShopCatalogClient } from "@/components/storefront/ShopCatalogClient";

export const metadata: Metadata = {
  title: "Shop All",
  description:
    "Explore Zavia Casa hijabs, innerwear, nightwear, tops, co-ord sets, and accessories.",
};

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
      <Suspense fallback={<ShopCatalogSkeleton />}>
        <ShopCatalogLoader />
      </Suspense>
    </div>
  );
}
