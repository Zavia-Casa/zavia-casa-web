import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CatalogSkeleton } from "@/components/ui/Skeleton";
import {
  getActiveCategories,
  queryActiveProducts,
  type ProductSortOption,
} from "@/lib/catalog";
import { ProductGrid } from "@/components/storefront/ProductGrid";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Shop All",
  description:
    "Explore Zavia Casa hijabs, innerwear, nightwear, tops, co-ord sets, and accessories.",
};

function parseSort(value?: string): ProductSortOption {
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

async function ShopCatalog({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    sort?: string;
    page?: string;
    featured?: string;
  }>;
}) {
  const params = await searchParams;
  const activeCategory = params.category?.trim().toLowerCase() || "all";
  const activeSort = parseSort(params.sort);
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const featuredOnly = params.featured === "true";

  const [categories, productResult] = await Promise.all([
    getActiveCategories(),
    queryActiveProducts({
      categorySlug: activeCategory,
      sort: activeSort,
      featuredOnly,
      page,
      pageSize: 12,
    }),
  ]);

  const activeCategoryObj = categories.find((c) => c.slug === activeCategory);

  function buildUrl(overrides: Record<string, string | undefined>) {
    const sp = new URLSearchParams();
    const cat =
      overrides.category !== undefined ? overrides.category : activeCategory;
    const srt = overrides.sort !== undefined ? overrides.sort : activeSort;
    const pg = overrides.page !== undefined ? overrides.page : String(page);
    if (cat && cat !== "all") sp.set("category", cat);
    if (srt && srt !== "newest") sp.set("sort", srt);
    if (featuredOnly) sp.set("featured", "true");
    if (pg && pg !== "1") sp.set("page", pg);
    const qs = sp.toString();
    return qs ? `/shop?${qs}` : "/shop";
  }

  return (
    <>
      <div className="border-b border-border pb-6">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Zavia Casa Store
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-normal text-foreground">
          {activeCategoryObj
            ? activeCategoryObj.name
            : featuredOnly
              ? "Featured Pieces"
              : "All Pieces"}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-muted">
          {activeCategoryObj?.description ||
            "Thoughtfully designed essentials in warm neutrals, breathable fabrics, and timeless silhouettes."}
        </p>

        <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2">
            <Link
              href={buildUrl({ category: "all", page: "1" })}
              className={cn(
                "rounded-[5px] border px-3.5 py-1.5 text-xs font-medium transition-colors",
                activeCategory === "all"
                  ? "border-chocolate bg-chocolate text-cream-light"
                  : "border-border bg-cream-light text-foreground hover:border-border-strong"
              )}
            >
              All
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={buildUrl({ category: cat.slug, page: "1" })}
                className={cn(
                  "rounded-[5px] border px-3.5 py-1.5 text-xs font-medium transition-colors",
                  activeCategory === cat.slug
                    ? "border-chocolate bg-chocolate text-cream-light"
                    : "border-border bg-cream-light text-foreground hover:border-border-strong"
                )}
              >
                {cat.name}
              </Link>
            ))}
          </div>

          {/* Sort Links */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted">Sort:</span>
            {[
              { key: "newest", label: "Newest" },
              { key: "featured", label: "Featured" },
              { key: "price_asc", label: "Price: Low–High" },
              { key: "price_desc", label: "Price: High–Low" },
            ].map((option) => (
              <Link
                key={option.key}
                href={buildUrl({ sort: option.key, page: "1" })}
                className={cn(
                  "rounded-[4px] px-2.5 py-1 transition-colors",
                  activeSort === option.key
                    ? "bg-ivory font-medium text-chocolate border border-border-strong"
                    : "text-muted hover:text-foreground"
                )}
              >
                {option.label}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-8">
        <ProductGrid products={productResult.items} />
      </div>

      {/* Pagination */}
      {(page > 1 || productResult.hasMore) && (
        <div className="mt-10 flex items-center justify-center gap-3">
          {page > 1 && (
            <Link
              href={buildUrl({ page: String(page - 1) })}
              className="rounded-[5px] border border-border-strong px-4 py-2 text-xs font-medium text-foreground hover:border-chocolate"
            >
              Previous
            </Link>
          )}
          <span className="text-xs text-muted">
            Page {productResult.page} of{" "}
            {Math.max(1, Math.ceil(productResult.total / productResult.pageSize))}
          </span>
          {productResult.hasMore && (
            <Link
              href={buildUrl({ page: String(page + 1) })}
              className="rounded-[5px] border border-border-strong px-4 py-2 text-xs font-medium text-foreground hover:border-chocolate"
            >
              Next
            </Link>
          )}
        </div>
      )}
    </>
  );
}

export default function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{
    category?: string;
    sort?: string;
    page?: string;
    featured?: string;
  }>;
}) {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <Suspense
        fallback={
          <CatalogSkeleton />
        }
      >
        <ShopCatalog searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
