"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronRight, Search, X } from "lucide-react";
import type { NavCategoryWithProducts } from "@/lib/catalog";
import type { SearchSuggestionItem } from "@/app/api/search/route";
import { cn, formatMoney } from "@/lib/utils";
import { usePresence, useScrollLock } from "@/hooks/usePresence";
import { Skeleton } from "@/components/ui/Skeleton";

interface SearchApiResponse {
  success: boolean;
  data?: {
    query: string;
    mode: "curated" | "matches" | "empty_with_suggestions";
    totalMatches: number;
    items: SearchSuggestionItem[];
  };
}

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
  categories: NavCategoryWithProducts[];
}

export function SearchOverlay({
  isOpen,
  onClose,
  categories,
}: SearchOverlayProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const { rendered, state } = usePresence(isOpen, 220);
  useScrollLock(isOpen);

  const [query, setQuery] = useState("");
  const [items, setItems] = useState<SearchSuggestionItem[]>([]);
  const [mode, setMode] = useState<
    "curated" | "matches" | "empty_with_suggestions"
  >("curated");
  const [totalMatches, setTotalMatches] = useState(0);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);

  const trimmedQuery = query.trim();
  const hasQuery = trimmedQuery.length > 0;
  const isLoading = isOpen && hasQuery && loadedKey !== trimmedQuery;

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
    return () => clearTimeout(focusTimer);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !hasQuery) return;

    const controller = new AbortController();
    const requestKey = trimmedQuery;

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(requestKey)}`,
          {
            signal: controller.signal,
            cache: "no-store",
          }
        );
        const json = (await res.json()) as SearchApiResponse;
        if (!controller.signal.aborted && json.success && json.data) {
          setItems(json.data.items);
          setMode(json.data.mode);
          setTotalMatches(json.data.totalMatches);
        }
      } catch {
        // Ignore aborted requests or transient errors
      } finally {
        if (!controller.signal.aborted) {
          setLoadedKey(requestKey);
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, hasQuery, trimmedQuery]);

  if (!rendered) return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onClose();
    if (trimmedQuery) {
      router.push(`/search?q=${encodeURIComponent(trimmedQuery)}`);
    } else {
      router.push("/search");
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-3 pt-4 pb-6 sm:px-6 sm:pt-14"
      data-state={state}
      role="dialog"
      aria-modal="true"
      aria-label="Search catalog"
    >
      {/* Dimmed backdrop */}
      <div
        data-state={state}
        onClick={onClose}
        aria-hidden="true"
        className="zc-overlay fixed inset-0 bg-espresso/45 backdrop-blur-[3px]"
      />

      {/* Floating Spotlight Search Modal */}
      <div
        data-state={state}
        className="zc-modal relative z-10 w-full max-w-[620px] rounded-[18px] bg-cream-light shadow-[0_24px_70px_-15px_rgba(36,23,16,0.34)] ring-1 ring-taupe/35 flex flex-col max-h-[86dvh] overflow-hidden"
      >
        {/* Top Input Bar */}
        <form
          onSubmit={handleSubmit}
          className="bg-white px-3.5 sm:px-5 h-14 sm:h-[60px] shrink-0 flex items-center gap-2.5 sm:gap-3"
        >
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ivory text-chocolate">
            <Search className="h-4 w-4" strokeWidth={1.8} />
          </span>

          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search hijabs, shawls, nightwear..."
            aria-label="Search products"
            className="w-full min-w-0 bg-transparent text-base sm:text-[15px] text-foreground placeholder:text-muted/75 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />

          {query.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search text"
              className="shrink-0 rounded-full bg-ivory px-2.5 py-1 text-[11px] font-medium text-muted hover:bg-beige hover:text-chocolate transition-colors cursor-pointer"
            >
              Clear
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted hover:bg-ivory hover:text-foreground transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.8} />
          </button>
        </form>

        <div className="h-px w-full bg-sand/80 shrink-0" />

        {/* Category Quick Pills */}
        {categories.length > 0 && (
          <div className="bg-ivory/55 px-3.5 sm:px-5 py-2.5 shrink-0 flex items-center gap-1.5 overflow-x-auto sm:flex-wrap sm:overflow-visible">
            <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted shrink-0 mr-1">
              Categories
            </span>
            {categories.slice(0, 6).map((cat) => (
              <Link
                key={cat.id}
                href={`/shop?category=${cat.slug}`}
                onClick={onClose}
                className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-foreground/85 ring-1 ring-taupe/25 hover:bg-chocolate hover:text-cream-light hover:ring-chocolate transition-colors"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}

        {/* Compact Aligned 4-Item List (shown only after user types) */}
        {hasQuery && (
          <>
            <div className="h-px w-full bg-sand/70 shrink-0" />
            <div className="flex-1 overflow-y-auto px-2.5 sm:px-3.5 py-3">
              <div className="px-2 pb-2 flex items-center justify-between gap-2">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-muted">
                  {isLoading
                    ? "Searching catalog..."
                    : mode === "empty_with_suggestions"
                      ? `No match for "${trimmedQuery}" — Suggested`
                      : "Related Items"}
                </p>
                {!isLoading && mode === "matches" && totalMatches > 0 && (
                  <span className="text-[11px] text-muted">
                    {Math.min(items.length, 4)} of {totalMatches}
                  </span>
                )}
              </div>

              {isLoading && (items.length === 0 || loadedKey === null) ? (
                <div className="space-y-1.5">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 px-2 py-2 rounded-[10px]"
                    >
                      <Skeleton className="h-14 w-11 shrink-0 rounded-[7px]" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-2.5 w-20" />
                        <Skeleton className="h-4 w-44 max-w-full" />
                      </div>
                      <Skeleton className="h-4 w-14 shrink-0" />
                    </div>
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="px-3 py-8 text-center space-y-1">
                  <p className="font-serif text-lg text-foreground">
                    No pieces found
                  </p>
                  <p className="text-xs text-muted">
                    Try searching a product name or choose a category above.
                  </p>
                </div>
              ) : (
                <ul
                  className={cn(
                    "space-y-1 transition-opacity duration-150",
                    isLoading && "opacity-55"
                  )}
                >
                  {items.slice(0, 4).map((item) => {
                    const hasDiscount =
                      item.compareAtPricePaise !== null &&
                      item.compareAtPricePaise > item.pricePaise;

                    return (
                      <li key={item.id}>
                        <Link
                          href={`/products/${item.slug}`}
                          onClick={onClose}
                          className="group flex items-center gap-3 px-2 py-2 rounded-[10px] hover:bg-ivory/85 transition-colors"
                        >
                          {/* Small Aligned Thumbnail */}
                          <div className="relative h-14 w-11 sm:h-[58px] sm:w-12 shrink-0 overflow-hidden rounded-[7px] bg-ivory ring-1 ring-taupe/25">
                            {item.imageUrl ? (
                              <Image
                                src={item.imageUrl}
                                alt={item.name}
                                fill
                                sizes="48px"
                                className="object-cover object-top transition-transform duration-300 group-hover:scale-105"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[9px] text-muted">
                                No img
                              </div>
                            )}
                          </div>

                          {/* Aligned Title & Category */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {item.categoryName && (
                                <span className="text-[10px] uppercase tracking-[0.14em] text-muted truncate">
                                  {item.categoryName}
                                </span>
                              )}
                              {item.productCode && (
                                <span className="rounded bg-ivory px-1.5 py-0.5 text-[9px] font-medium tracking-[0.04em] text-chocolate ring-1 ring-taupe/30 shrink-0">
                                  {item.productCode}
                                </span>
                              )}
                              {item.isRelated && (
                                <span className="rounded-full bg-beige px-1.5 py-0.5 text-[9px] font-medium text-chocolate shrink-0">
                                  Related
                                </span>
                              )}
                              {hasDiscount && (
                                <span className="rounded-full bg-chocolate px-1.5 py-0.5 text-[9px] font-medium text-cream-light shrink-0">
                                  Sale
                                </span>
                              )}
                              {!item.inStock && (
                                <span className="rounded-full bg-ivory px-1.5 py-0.5 text-[9px] font-medium text-muted shrink-0">
                                  Sold out
                                </span>
                              )}
                            </div>

                            <p className="mt-0.5 font-serif text-[15px] sm:text-[16px] leading-snug text-foreground group-hover:text-chocolate transition-colors truncate">
                              {item.name}
                            </p>
                          </div>

                          {/* Aligned Price & Chevron */}
                          <div className="shrink-0 flex items-center gap-2 sm:gap-2.5 pl-1">
                            <div className="text-right leading-tight">
                              <p className="text-[12.5px] sm:text-[13px] font-semibold text-foreground">
                                {formatMoney(item.pricePaise, "INR")}
                              </p>
                              {hasDiscount && item.compareAtPricePaise !== null && (
                                <p className="text-[10px] text-muted line-through">
                                  {formatMoney(item.compareAtPricePaise, "INR")}
                                </p>
                              )}
                            </div>
                            <ChevronRight className="h-4 w-4 text-muted/60 group-hover:text-chocolate group-hover:translate-x-0.5 transition-all" />
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </>
        )}

        {/* Sleek Footer Action Bar */}
        <div className="h-px w-full bg-sand/80 shrink-0" />
        <div className="bg-ivory/70 px-4 sm:px-5 py-2.5 shrink-0 flex items-center justify-between gap-3">
          <span className="text-[11px] text-muted truncate">
            {trimmedQuery
              ? `Search catalog for "${trimmedQuery}"`
              : "Type a product name or style"}
          </span>

          <Link
            href={
              trimmedQuery
                ? `/search?q=${encodeURIComponent(trimmedQuery)}`
                : "/shop"
            }
            onClick={onClose}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-chocolate px-4 py-1.5 text-[11.5px] font-medium text-cream-light hover:bg-espresso transition-colors"
          >
            <span>{trimmedQuery ? "See all results" : "Browse shop"}</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
