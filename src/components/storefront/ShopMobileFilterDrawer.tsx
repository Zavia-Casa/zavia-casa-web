"use client";

import { useEffect, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { usePresence, useScrollLock } from "@/hooks/usePresence";
import { cn } from "@/lib/utils";

interface ShopMobileFilterDrawerProps {
  totalCount: number;
  hasActiveFilters?: boolean;
  onReset?: () => void;
  children: React.ReactNode;
}

export function ShopMobileFilterDrawer({
  totalCount,
  hasActiveFilters = false,
  onReset,
  children,
}: ShopMobileFilterDrawerProps) {
  const [open, setOpen] = useState(false);
  const presence = usePresence(open, 280);
  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="lg:hidden">
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        className="w-full rounded-[8px] border border-border bg-ivory p-4 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.16em] text-foreground hover:border-border-strong transition-colors"
      >
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-chocolate" />
          <span>Filter &amp; Sort</span>
        </span>
        <span className="text-[11px] font-normal normal-case tracking-normal text-muted">
          {totalCount} {totalCount === 1 ? "item" : "items"}
        </span>
      </button>

      {/* Bottom-to-Top Sheet */}
      {presence.rendered && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filter and Sort"
          className="fixed inset-0 z-50 flex flex-col justify-end"
        >
          {/* Backdrop */}
          <div
            onClick={() => setOpen(false)}
            aria-hidden="true"
            className={cn(
              "fixed inset-0 bg-espresso/50 backdrop-blur-[2px] transition-opacity duration-300",
              presence.state === "open" ? "opacity-100" : "opacity-0"
            )}
          />

          {/* Sheet Panel */}
          <div
            className={cn(
              "relative z-10 flex max-h-[85vh] w-full flex-col rounded-t-[16px] border-t border-border bg-ivory shadow-2xl transition-transform duration-300 ease-out",
              presence.state === "open" ? "translate-y-0" : "translate-y-full"
            )}
          >
            {/* Grab Handle */}
            <div className="flex justify-center pt-2.5 pb-1 shrink-0">
              <span
                className="h-1 w-10 rounded-full bg-border-strong/70"
                aria-hidden="true"
              />
            </div>

            {/* Sheet Header */}
            <div className="flex items-center justify-between border-b border-border px-5 py-3 shrink-0">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-chocolate" />
                <h2 className="font-serif text-xl text-foreground">
                  Filter &amp; Sort
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close filters"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-muted hover:bg-cream-light hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Filter Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {children}
            </div>

            {/* Pinned Bottom Apply Bar */}
            <div className="shrink-0 bg-ivory px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-4px_16px_rgba(32,22,16,0.06)]">
              <div className="flex items-center gap-2.5">
                {hasActiveFilters && onReset && (
                  <button
                    type="button"
                    onClick={onReset}
                    className="rounded-[6px] bg-cream-light px-4 py-3 text-xs font-medium text-foreground ring-1 ring-taupe/40 hover:text-chocolate transition-colors cursor-pointer"
                  >
                    Reset
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-[6px] bg-chocolate py-3 text-xs font-medium uppercase tracking-[0.14em] text-cream-light hover:bg-espresso transition-colors cursor-pointer"
                >
                  Apply ({totalCount})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

