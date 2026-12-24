import type { Metadata } from "next";
import { Suspense } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbListSchema } from "@/lib/schema";
import { buildPageMetadata } from "@/lib/seo";
import { ShopCatalogSkeleton } from "@/components/ui/Skeleton";
import {
  getActiveCategories,
  getActiveProductSizes,
  queryActiveProducts,
  type ProductSortOption,
} from "@/lib/catalog";
import { ShopCatalogClient } from "@/components/storefront/ShopCatalogClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Shop All Women's Fashion & Intimates",
  description:
    "Browse Zavia Casa hijabs, shawls, innerwear, nightwear, tops, tunics, and co-ord sets crafted in breathable fabrics and warm neutrals.",
  path: "/shop",
});

const PAGE_SIZE = 16;

function firstParam(
  value: string | string[] | undefined
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseSort(value: string | undefined): ProductSortOption {
  if (
    value === "price_asc" ||
    value === "price_desc" ||
    value === "featured" ||
    value === "newest"
  ) {
    return value;
  }
  return "newest";
}

function parsePriceBounds(value: string | undefined): {
  minPricePaise?: number;
  maxPricePaise?: number;
} {
  switch (value?.trim().toLowerCase()) {
    case "under-1500":
      return { maxPricePaise: 150000 };
    case "1500-3000":
      return { minPricePaise: 150000, maxPricePaise: 300000 };
    case "over-3000":
      return { minPricePaise: 300000 };
    default:
      return {};
  }
}

async function ShopCatalogLoader({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const category = firstParam(sp.category)?.trim().toLowerCase() || "all";
  const sort = parseSort(firstParam(sp.sort));
  const priceKey = firstParam(sp.price)?.trim().toLowerCase();
  const { minPricePaise, maxPricePaise } = parsePriceBounds(priceKey);
  const size = firstParam(sp.size)?.trim() || "all";
  const featuredOnly = firstParam(sp.featured) === "true";
  const page = Math.max(
    1,
    Number.parseInt(firstParam(sp.page) ?? "1", 10) || 1
  );

  const [categories, availableSizes, paginated] = await Promise.all([
    getActiveCategories(),
    getActiveProductSizes(),
    queryActiveProducts({
      categorySlug: category !== "all" ? category : undefined,
      size: size !== "all" ? size : undefined,
      featuredOnly,
      minPricePaise,
      maxPricePaise,
      sort,
      page,
      pageSize: PAGE_SIZE,
    }),
  ]);

  return (
    <ShopCatalogClient
      categories={categories}
      availableSizes={availableSizes}
      products={paginated.items}
      total={paginated.total}
      pageSize={paginated.pageSize}
    />
  );
}

export default function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
      <JsonLd
        data={buildBreadcrumbListSchema([
          { name: "Home", path: "/" },
          { name: "Shop", path: "/shop" },
        ])}
      />
      <Suspense fallback={<ShopCatalogSkeleton />}>
        <ShopCatalogLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
