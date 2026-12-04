import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogSkeleton } from "@/components/ui/Skeleton";
import { Search } from "lucide-react";
import { queryActiveProducts } from "@/lib/catalog";
import { ProductGrid } from "@/components/storefront/ProductGrid";

export const metadata: Metadata = {
  title: "Search",
  description: "Search Zavia Casa products by name, category, or fabric.",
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
      <form action="/search" method="GET" className="mt-6 flex max-w-xl gap-2">
        <label htmlFor="search-page-input" className="sr-only">
          Search products
        </label>
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted" />
          <input
            id="search-page-input"
            name="q"
            type="search"
            defaultValue={query}
            placeholder="Search hijabs, innerwear, nightwear, linen..."
            className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted focus:border-chocolate focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-[5px] bg-chocolate px-5 py-2.5 text-sm font-medium text-cream-light hover:bg-espresso transition-colors"
        >
          Search
        </button>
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
