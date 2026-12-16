"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown } from "lucide-react";
import type {
  CatalogCategory,
  CatalogProduct,
  ProductSortOption,
} from "@/lib/catalog";
import { ProductCard } from "@/components/storefront/ProductCard";
import { ShopMobileFilterDrawer } from "@/components/storefront/ShopMobileFilterDrawer";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 16;

const PRICE_RANGES = [
  { key: "all", label: "All Prices", minPaise: undefined, maxPaise: undefined },
  {
    key: "under-1500",
    label: "Under ₹1,500",
    minPaise: undefined,
    maxPaise: 150000,
  },
  {
    key: "1500-3000",
    label: "₹1,500 – ₹3,000",
    minPaise: 150000,
    maxPaise: 300000,
  },
  {
    key: "over-3000",
    label: "Over ₹3,000",
    minPaise: 300000,
    maxPaise: undefined,
  },
] as const;

const SORT_OPTIONS: { key: ProductSortOption; label: string }[] = [
  { key: "newest", label: "Newest" },
  { key: "featured", label: "Featured" },
  { key: "price_asc", label: "Price: Low–High" },
  { key: "price_desc", label: "Price: High–Low" },
];

function parseSort(value: string | null): ProductSortOption {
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

function parsePriceKey(value: string | null) {
  return PRICE_RANGES.find((r) => r.key === value) ?? PRICE_RANGES[0];
}

interface ShopCatalogClientProps {
  categories: CatalogCategory[];
  availableSizes: string[];
  products: CatalogProduct[];
  defaultBannerImageUrl: string | null;
}

export function ShopCatalogClient({
  categories,
  availableSizes,
  products,
}: ShopCatalogClientProps) {
  const searchParams = useSearchParams();
  const searchKey = searchParams.toString();

  const [prevSearchKey, setPrevSearchKey] = useState(searchKey);
  const [activeCategory, setActiveCategory] = useState<string>(
    () => searchParams.get("category")?.trim().toLowerCase() || "all"
  );
  const [activeSort, setActiveSort] = useState<ProductSortOption>(() =>
    parseSort(searchParams.get("sort"))
  );
  const [activePriceKey, setActivePriceKey] = useState<string>(
    () => parsePriceKey(searchParams.get("price")?.trim().toLowerCase() ?? null).key
  );
  const [activeSize, setActiveSize] = useState<string>(
    () => searchParams.get("size")?.trim() || "all"
  );
  const [featuredOnly, setFeaturedOnly] = useState<boolean>(
    () => searchParams.get("featured") === "true"
  );
  const [newArrivalsOnly, setNewArrivalsOnly] = useState<boolean>(
    () => searchParams.get("filter") === "new-arrivals"
  );
  const [page, setPage] = useState<number>(() =>
    Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1)
  );
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  // Sync filter state whenever navigation updates URL query params (e.g. clicking a category from Header/Home/Footer)
  if (searchKey !== prevSearchKey) {
    setPrevSearchKey(searchKey);
    setActiveCategory(
      searchParams.get("category")?.trim().toLowerCase() || "all"
    );
    setActiveSort(parseSort(searchParams.get("sort")));
    setActivePriceKey(
      parsePriceKey(searchParams.get("price")?.trim().toLowerCase() ?? null).key
    );
    setActiveSize(searchParams.get("size")?.trim() || "all");
    setFeaturedOnly(searchParams.get("featured") === "true");
    setNewArrivalsOnly(searchParams.get("filter") === "new-arrivals");
    setPage(
      Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1)
    );
  }

  function syncUrl(next: {
    category: string;
    sort: ProductSortOption;
    price: string;
    size: string;
    featured: boolean;
    newArrivals: boolean;
    page: number;
  }) {
    if (typeof window === "undefined") return;
    const sp = new URLSearchParams();
    if (next.newArrivals) sp.set("filter", "new-arrivals");
    if (next.category && next.category !== "all") sp.set("category", next.category);
    if (next.sort && next.sort !== "newest") sp.set("sort", next.sort);
    if (next.price && next.price !== "all") sp.set("price", next.price);
    if (next.size && next.size !== "all") sp.set("size", next.size);
    if (next.featured) sp.set("featured", "true");
    if (next.page > 1) sp.set("page", String(next.page));
    const qs = sp.toString();
    window.history.replaceState(null, "", qs ? `/shop?${qs}` : "/shop");
  }

  function applyFilters(patch: {
    category?: string;
    sort?: ProductSortOption;
    price?: string;
    size?: string;
    featured?: boolean;
    newArrivals?: boolean;
    page?: number;
  }) {
    const next = {
      category: patch.category !== undefined ? patch.category : activeCategory,
      sort: patch.sort !== undefined ? patch.sort : activeSort,
      price: patch.price !== undefined ? patch.price : activePriceKey,
      size: patch.size !== undefined ? patch.size : activeSize,
      featured: patch.featured !== undefined ? patch.featured : featuredOnly,
      newArrivals:
        patch.newArrivals !== undefined ? patch.newArrivals : newArrivalsOnly,
      page: patch.page !== undefined ? patch.page : 1,
    };

    setActiveCategory(next.category);
    setActiveSort(next.sort);
    setActivePriceKey(next.price);
    setActiveSize(next.size);
    setFeaturedOnly(next.featured);
    setNewArrivalsOnly(next.newArrivals);
    setPage(next.page);
    syncUrl(next);
  }

  function resetAllFilters() {
    applyFilters({
      category: "all",
      sort: "newest",
      price: "all",
      size: "all",
      featured: false,
      newArrivals: false,
      page: 1,
    });
  }

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === activeCategory),
    [categories, activeCategory]
  );

  const activePrice = useMemo(
    () => parsePriceKey(activePriceKey),
    [activePriceKey]
  );

  const filteredProducts = useMemo(() => {
    const list = products.filter((p) => {
      if (activeCategory !== "all") {
        if (!activeCategoryObj || p.category_id !== activeCategoryObj.id) {
          return false;
        }
      }
      if (featuredOnly && !p.is_featured) {
        return false;
      }
      if (
        typeof activePrice.minPaise === "number" &&
        p.price_paise < activePrice.minPaise
      ) {
        return false;
      }
      if (
        typeof activePrice.maxPaise === "number" &&
        p.price_paise > activePrice.maxPaise
      ) {
        return false;
      }
      if (activeSize !== "all") {
        const hasSize = p.variants.some(
          (v) => v.is_active && v.stock_quantity > 0 && v.size === activeSize
        );
        if (!hasSize) return false;
      }
      return true;
    });

    const sorted = [...list];
    switch (activeSort) {
      case "price_asc":
        sorted.sort((a, b) => a.price_paise - b.price_paise);
        break;
      case "price_desc":
        sorted.sort((a, b) => b.price_paise - a.price_paise);
        break;
      case "featured":
        sorted.sort((a, b) => {
          if (a.is_featured !== b.is_featured) return a.is_featured ? -1 : 1;
          return b.created_at.localeCompare(a.created_at);
        });
        break;
      case "newest":
      default:
        sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
        break;
    }

    return sorted;
  }, [
    products,
    activeCategory,
    activeCategoryObj,
    featuredOnly,
    activePrice,
    activeSize,
    activeSort,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedItems = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  const hasActiveFilters =
    activeCategory !== "all" ||
    activePriceKey !== "all" ||
    activeSize !== "all" ||
    featuredOnly ||
    newArrivalsOnly ||
    activeSort !== "newest";

  const filterPanelContent = (
    <div className="space-y-5">
      {/* 1. Categories Filter (Collapsible inline dropdown on mobile, always open on desktop) */}
      <div>
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted mb-2.5">
          Categories
        </h2>
        <button
          type="button"
          onClick={() => setCategoriesOpen((prev) => !prev)}
          aria-expanded={categoriesOpen}
          className="lg:hidden w-full flex items-center justify-between rounded-[6px] bg-cream-light px-3.5 py-2.5 text-[13px] font-medium text-foreground ring-1 ring-taupe/35 hover:text-chocolate transition-colors cursor-pointer"
        >
          <span className="truncate">
            {activeCategoryObj ? activeCategoryObj.name : "All Products"}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-muted transition-transform duration-200",
              categoriesOpen && "rotate-180 text-chocolate"
            )}
          />
        </button>

        <div
          className={cn(
            "grid transition-[grid-template-rows,opacity] duration-250 ease-out lg:grid-rows-[1fr] lg:opacity-100 lg:pointer-events-auto",
            categoriesOpen
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0 pointer-events-none"
          )}
        >
          <div className="overflow-hidden">
            <ul className="pt-2 lg:pt-0 space-y-1">
              <li>
                <button
                  type="button"
                  data-filter-option="true"
                  onClick={() => {
                    applyFilters({ category: "all", page: 1 });
                    setCategoriesOpen(false);
                  }}
                  className={cn(
                    "w-full text-left flex items-center justify-between rounded-[6px] px-3.5 py-2.5 lg:px-3 lg:py-1.5 text-[13px] lg:text-xs transition-colors",
                    activeCategory === "all"
                      ? "bg-chocolate text-cream-light font-medium"
                      : "text-foreground/85 hover:bg-cream-light hover:text-chocolate"
                  )}
                >
                  <span>All Products</span>
                </button>
              </li>
              {categories.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    data-filter-option="true"
                    onClick={() => {
                      applyFilters({ category: cat.slug, page: 1 });
                      setCategoriesOpen(false);
                    }}
                    className={cn(
                      "w-full text-left flex items-center justify-between rounded-[6px] px-3.5 py-2.5 lg:px-3 lg:py-1.5 text-[13px] lg:text-xs transition-colors",
                      activeCategory === cat.slug
                        ? "bg-chocolate text-cream-light font-medium"
                        : "text-foreground/85 hover:bg-cream-light hover:text-chocolate"
                    )}
                  >
                    <span>{cat.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-border" />

      {/* 2. Sort By Section */}
      <div>
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted mb-2.5">
          Sort By
        </h2>
        <ul className="space-y-1">
          {SORT_OPTIONS.map((option) => (
            <li key={option.key}>
              <button
                type="button"
                data-filter-option="true"
                onClick={() => applyFilters({ sort: option.key, page: 1 })}
                className={cn(
                  "w-full text-left block rounded-[6px] px-3.5 py-2.5 lg:px-3 lg:py-1.5 text-[13px] lg:text-xs transition-colors",
                  activeSort === option.key
                    ? "bg-cream-light font-medium text-chocolate border border-border-strong"
                    : "text-foreground/85 hover:bg-cream-light hover:text-chocolate"
                )}
              >
                {option.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="border-t border-border" />

      {/* 3. Highlights */}
      <div>
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted mb-2.5">
          Highlights
        </h2>
        <div className="space-y-1">
          <button
            type="button"
            data-filter-option="true"
            onClick={() =>
              applyFilters({
                newArrivals: !newArrivalsOnly,
                sort: !newArrivalsOnly ? "newest" : activeSort,
                page: 1,
              })
            }
            className={cn(
              "w-full flex items-center justify-between rounded-[6px] px-3.5 py-2.5 lg:px-3 lg:py-1.5 text-[13px] lg:text-xs transition-colors",
              newArrivalsOnly
                ? "bg-chocolate text-cream-light font-medium"
                : "text-foreground/85 hover:bg-cream-light hover:text-chocolate"
            )}
          >
            <span>New Arrivals</span>
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                newArrivalsOnly ? "bg-cream-light" : "bg-border-strong"
              )}
            />
          </button>

          <button
            type="button"
            data-filter-option="true"
            onClick={() => applyFilters({ featured: !featuredOnly, page: 1 })}
            className={cn(
              "w-full flex items-center justify-between rounded-[6px] px-3.5 py-2.5 lg:px-3 lg:py-1.5 text-[13px] lg:text-xs transition-colors",
              featuredOnly
                ? "bg-cream-light font-medium text-chocolate border border-border-strong"
                : "text-foreground/85 hover:bg-cream-light hover:text-chocolate"
            )}
          >
            <span>Featured Pieces Only</span>
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                featuredOnly ? "bg-chocolate" : "bg-border-strong"
              )}
            />
          </button>
        </div>
      </div>

      <div className="border-t border-border" />

      {/* 4. Price Range */}
      <div>
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted mb-2.5">
          Price Range
        </h2>
        <ul className="space-y-1">
          {PRICE_RANGES.map((range) => (
            <li key={range.key}>
              <button
                type="button"
                data-filter-option="true"
                onClick={() => applyFilters({ price: range.key, page: 1 })}
                className={cn(
                  "w-full text-left block rounded-[6px] px-3.5 py-2.5 lg:px-3 lg:py-1.5 text-[13px] lg:text-xs transition-colors",
                  activePriceKey === range.key
                    ? "bg-cream-light font-medium text-chocolate border border-border-strong"
                    : "text-foreground/85 hover:bg-cream-light hover:text-chocolate"
                )}
              >
                {range.label}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {/* 5. Size Filter (uniform width 3-column grid) */}
      {availableSizes.length > 0 && (
        <>
          <div className="border-t border-border" />
          <div>
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted mb-2.5">
              Size
            </h2>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                data-filter-option="true"
                onClick={() => applyFilters({ size: "all", page: 1 })}
                className={cn(
                  "flex items-center justify-center rounded-[6px] border px-2 py-2.5 lg:py-1.5 text-center text-[13px] lg:text-xs transition-colors truncate",
                  activeSize === "all"
                    ? "border-chocolate bg-chocolate font-medium text-cream-light"
                    : "border-border bg-cream-light text-foreground/85 hover:border-border-strong hover:text-chocolate"
                )}
              >
                All
              </button>
              {availableSizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  data-filter-option="true"
                  title={size}
                  onClick={() => applyFilters({ size, page: 1 })}
                  className={cn(
                    "flex items-center justify-center rounded-[6px] border px-2 py-2.5 lg:py-1.5 text-center text-[13px] lg:text-xs transition-colors truncate",
                    activeSize === size
                      ? "border-chocolate bg-chocolate font-medium text-cream-light"
                      : "border-border bg-cream-light text-foreground/85 hover:border-border-strong hover:text-chocolate"
                  )}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {hasActiveFilters && (
        <div className="hidden lg:block pt-2 border-t border-border">
          <button
            type="button"
            data-filter-option="true"
            onClick={resetAllFilters}
            className="block w-full rounded-[5px] border border-border-strong bg-cream-light px-3 py-2 text-center text-xs font-medium text-foreground hover:border-chocolate hover:text-chocolate transition-colors"
          >
            Reset All Filters
          </button>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Left-Aligned Editorial Header (No Background) */}
      <div className="pb-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
            Zavia Casa Store
          </p>
          <span className="h-1 w-1 rounded-full bg-taupe" aria-hidden="true" />
          <span className="text-[11px] font-medium text-chocolate">
            {filteredProducts.length}{" "}
            {filteredProducts.length === 1 ? "Piece" : "Pieces"}
          </span>
        </div>

        <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-normal text-foreground">
          {activeCategoryObj
            ? activeCategoryObj.name
            : newArrivalsOnly
              ? "New Arrivals"
              : featuredOnly
                ? "Featured Pieces"
                : "All Products"}
        </h1>

        <div className="mt-5 h-px w-full bg-sand" />
      </div>

      {/* Main Content: Left Sticky Filter Sidebar + Right 4-Column Product Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-start">
        {/* Mobile Bottom-to-Top Filter Sheet */}
        <ShopMobileFilterDrawer
          totalCount={filteredProducts.length}
          hasActiveFilters={hasActiveFilters}
          onReset={resetAllFilters}
        >
          {filterPanelContent}
        </ShopMobileFilterDrawer>

        {/* Desktop Left Sidebar Filter */}
        <aside className="hidden lg:block lg:col-span-3 rounded-[8px] border border-border bg-ivory p-5 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
          {filterPanelContent}
        </aside>

        {/* Right Side Products (4 per row on desktop) */}
        <div className="lg:col-span-9 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
            <p className="text-xs text-muted">
              Showing{" "}
              <span className="font-medium text-foreground">
                {paginatedItems.length}
              </span>{" "}
              of{" "}
              <span className="font-medium text-foreground">
                {filteredProducts.length}
              </span>{" "}
              {filteredProducts.length === 1 ? "product" : "products"}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-medium text-chocolate hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>

          {paginatedItems.length === 0 ? (
            <div className="rounded-[8px] border border-border bg-cream-light px-6 py-16 text-center">
              <p className="font-serif text-xl text-foreground">
                No products match your selected filters.
              </p>
              <p className="mt-2 text-sm text-muted">
                Try clearing a filter or exploring another category.
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-5 inline-flex items-center rounded-[5px] bg-chocolate px-5 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors"
                >
                  View All Products
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
              {paginatedItems.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pt-4 flex items-center justify-center gap-3">
              {safePage > 1 && (
                <button
                  type="button"
                  onClick={() => applyFilters({ page: safePage - 1 })}
                  className="rounded-[5px] border border-border-strong px-4 py-2 text-xs font-medium text-foreground hover:border-chocolate"
                >
                  Previous
                </button>
              )}
              <span className="text-xs text-muted">
                Page {safePage} of {totalPages}
              </span>
              {safePage < totalPages && (
                <button
                  type="button"
                  onClick={() => applyFilters({ page: safePage + 1 })}
                  className="rounded-[5px] border border-border-strong px-4 py-2 text-xs font-medium text-foreground hover:border-chocolate"
                >
                  Next
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

