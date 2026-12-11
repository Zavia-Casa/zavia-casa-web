"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { INDIAN_STATES_AND_UTS } from "@/lib/constants/india";
import { cn } from "@/lib/utils";

interface StateSelectProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function StateSelect({
  id,
  value,
  onChange,
  placeholder = "Select state / UT",
  className,
}: StateSelectProps) {
  const [open, setOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [search, setSearch] = useState("");
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const options = useMemo(() => {
    const base: string[] = [...INDIAN_STATES_AND_UTS];
    if (
      value &&
      !(INDIAN_STATES_AND_UTS as readonly string[]).includes(value)
    ) {
      base.unshift(value);
    }
    const q = search.trim().toLowerCase();
    if (!q) return base;
    return base.filter((item) => item.toLowerCase().includes(q));
  }, [value, search]);

  useEffect(() => {
    if (!open) return;

    function updateDirection() {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      setOpenUpward(spaceBelow < 300 && spaceAbove > spaceBelow);
    }

    updateDirection();
    window.addEventListener("resize", updateDirection);
    window.addEventListener("scroll", updateDirection, true);

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      window.removeEventListener("resize", updateDirection);
      window.removeEventListener("scroll", updateDirection, true);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  function handleSelect(indianState: string) {
    onChange(indianState);
    setOpen(false);
  }

  function handleSearchKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (options.length === 0) return;

    if (event.key === "ArrowDown") {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % options.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + options.length) % options.length);
    } else if (event.key === "Enter") {
      event.preventDefault();
      const chosen = options[highlightedIndex] ?? options[0];
      if (chosen) handleSelect(chosen);
    }
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next) {
            setSearch("");
            const selectedIdx = value
              ? (INDIAN_STATES_AND_UTS as readonly string[]).indexOf(value)
              : -1;
            setHighlightedIndex(selectedIdx >= 0 ? selectedIdx : 0);
            setTimeout(() => {
              searchInputRef.current?.focus();
              if (selectedIdx >= 0 && listRef.current) {
                const selectedEl = listRef.current.children[selectedIdx] as
                  | HTMLElement
                  | undefined;
                selectedEl?.scrollIntoView({ block: "nearest" });
              }
            }, 20);
          }
        }}
        className={cn(
          "w-full rounded-[6px] bg-white px-3 py-2 sm:px-3.5 sm:py-2.5 text-left text-xs sm:text-sm ring-1 ring-taupe/40 focus:ring-2 focus:ring-chocolate/40 focus:outline-none transition-shadow flex items-center justify-between gap-2 cursor-pointer",
          className
        )}
      >
        <span
          className={cn(
            "truncate",
            value
              ? "text-foreground"
              : "text-muted text-[11.5px] sm:text-sm"
          )}
        >
          {value || placeholder}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted transition-transform duration-150",
            open && "rotate-180 text-chocolate"
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Select Indian State or Union Territory"
          className={cn(
            "absolute left-0 right-0 z-40 rounded-[10px] bg-white ring-1 ring-taupe/35 shadow-[0_14px_34px_-10px_rgba(45,32,22,0.22)] overflow-hidden",
            openUpward ? "bottom-full mb-1.5" : "top-full mt-1.5"
          )}
        >
          <div className="bg-ivory/75 border-b border-sand/80 px-3 py-2.5 flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-muted shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setHighlightedIndex(0);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search state..."
              className="w-full min-w-0 bg-transparent text-xs sm:text-sm text-foreground placeholder:text-[11px] sm:placeholder:text-xs placeholder:text-muted focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setHighlightedIndex(0);
                  searchInputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="text-muted hover:text-foreground transition-colors p-0.5 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div
            ref={listRef}
            className="max-h-56 sm:max-h-64 overflow-y-auto py-1 overscroll-contain"
          >
            {options.length === 0 ? (
              <p className="px-3.5 py-4 text-center text-xs text-muted">
                No matching state found
              </p>
            ) : (
              options.map((indianState, index) => {
                const isSelected = value === indianState;
                const isHighlighted = index === highlightedIndex;
                return (
                  <button
                    key={indianState}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setHighlightedIndex(index)}
                    onClick={() => handleSelect(indianState)}
                    className={cn(
                      "w-full px-3.5 py-2 text-left text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer",
                      isSelected
                        ? "bg-ivory font-medium text-chocolate"
                        : isHighlighted
                          ? "bg-ivory/70 text-foreground"
                          : "text-foreground hover:bg-ivory/70"
                    )}
                  >
                    <span className="truncate">{indianState}</span>
                    {isSelected && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-chocolate" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
