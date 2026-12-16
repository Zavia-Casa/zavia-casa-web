import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogSkeleton } from "@/components/ui/Skeleton";
import { ArrowRight, Search } from "lucide-react";
import { queryActiveProducts } from "@/lib/catalog";
import { ProductGrid } from "@/components/storefront/ProductGrid";

export const metadata: Metadata = {
  title: "Search",
  description: "Search Zavia Casa products by name, category, or fabric.",
  robots: {
    index: false,
    follow: true,
  },
};

async function SearchResults({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const { q, page: rawPage } = await searchParams;
  const query = q?.trim() || "";
  const page = Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1);

  const result = await queryActiveProducts({
    search: query,
    page,
    pageSize: 12,
  });

  return (
    <>
      <form action="/search" method="GET" className="mt-6 max-w-2xl">
        <label htmlFor="search-page-input" className="sr-only">
          Search products
        </label>
        <div className="flex items-center gap-2 rounded-full bg-ivory/90 px-4 sm:px-5 h-12 ring-1 ring-taupe/45 focus-within:bg-white focus-within:ring-2 focus-within:ring-chocolate/45 transition-all">
          <Search className="h-4 w-4 text-chocolate/75 shrink-0" strokeWidth={1.7} />
          <input
            id="search-page-input"
            name="q"
            type="search"
            defaultValue={query}
            placeholder="Search hijabs, innerwear, nightwear, linen..."
            className="w-full min-w-0 bg-transparent text-base sm:text-sm text-foreground placeholder:text-muted/80 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-chocolate px-4 sm:px-5 py-1.5 sm:py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors shrink-0"
          >
            <span>Search</span>
            <ArrowRight className="h-3.5 w-3.5 hidden sm:inline" />
          </button>
        </div>
      </form>

      <p className="mt-5 text-xs text-muted">
        {query
          ? `Showing ${result.total} result${result.total === 1 ? "" : "s"} for "${query}"`
          : `Showing ${result.total} active piece${result.total === 1 ? "" : "s"}`}
      </p>

      <div className="mt-6">
        <ProductGrid
          products={result.items}
          emptyMessage={
            query
              ? `No pieces found for "${query}".`
              : "No active products published yet."
          }
        />
      </div>
    </>
  );
}

export default function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
        Search Catalog
      </p>
      <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-normal text-foreground">
        Find Your Piece
      </h1>

      <Suspense
        fallback={
          <CatalogSkeleton withHeader={false} />
        }
      >
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
