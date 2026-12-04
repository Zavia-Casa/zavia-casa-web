"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Search,
  User,
  ShoppingBag,
  ChevronDown,
  Menu,
  X,
  ArrowRight,
} from "lucide-react";
import { BrandLogo } from "@/components/storefront/BrandLogo";
import { useCart } from "@/components/storefront/CartProvider";
import { useAuthModal } from "@/components/storefront/AuthModalProvider";
import {
  STOREFRONT_CATEGORIES,
  STOREFRONT_COLLECTIONS,
} from "@/lib/storefront-data";
import { cn } from "@/lib/utils";
import { usePresence, useScrollLock } from "@/hooks/usePresence";

export function Header() {
  const router = useRouter();
  const { cartCount, openDrawer } = useCart();
  const { isAuthenticated, openAuthModal } = useAuthModal();
  const [openDropdown, setOpenDropdown] = useState<"shop" | "collections" | null>(
    null
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const headerRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const search = usePresence(searchOpen, 200);
  const mobileMenu = usePresence(mobileMenuOpen);
  useScrollLock(mobileMenuOpen);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setOpenDropdown(null);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpenDropdown(null);
        setSearchOpen(false);
        setMobileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    setMobileMenuOpen(false);
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/search");
    }
  }

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 w-full bg-ivory/95 backdrop-blur-sm"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 h-16 lg:h-[72px] flex items-center justify-between gap-4">
        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="lg:hidden p-1.5 -ml-1.5 text-foreground hover:text-chocolate transition-colors"
          aria-label="Open navigation menu"
          aria-expanded={mobileMenuOpen}
        >
          <Menu className="h-5 w-5" strokeWidth={1.6} />
        </button>

        {/* Brand Logo */}
        <BrandLogo priority />

        {/* Desktop Navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-8 text-[14px] text-foreground/90"
        >
          <Link
            href="/"
            className="hover:text-chocolate transition-colors py-2"
          >
            Home
          </Link>

          {/* Shop Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown("shop")}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              type="button"
              onClick={() =>
                setOpenDropdown(openDropdown === "shop" ? null : "shop")
              }
              aria-expanded={openDropdown === "shop"}
              className="inline-flex items-center gap-1 py-2 hover:text-chocolate transition-colors"
            >
              <span>Shop</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform",
                  openDropdown === "shop" && "rotate-180"
                )}
              />
            </button>

            {openDropdown === "shop" && (
              <div className="absolute left-0 top-full pt-1 w-60 z-50 zc-drop">
                <div className="rounded-md border border-border bg-cream-light shadow-sm py-2">
                  <Link
                    href="/shop"
                    onClick={() => setOpenDropdown(null)}
                    className="block px-4 py-2 text-[13px] font-medium text-foreground hover:bg-ivory transition-colors"
                  >
                    Shop All Products
                  </Link>
                  <div className="my-1 border-t border-border/70" />
                  {STOREFRONT_CATEGORIES.map((category) => (
                    <Link
                      key={category.id}
                      href={`/shop?category=${category.slug}`}
                      onClick={() => setOpenDropdown(null)}
                      className="block px-4 py-1.5 text-[13px] text-foreground/85 hover:bg-ivory hover:text-chocolate transition-colors"
                    >
                      {category.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Collections Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setOpenDropdown("collections")}
            onMouseLeave={() => setOpenDropdown(null)}
          >
            <button
              type="button"
              onClick={() =>
                setOpenDropdown(
                  openDropdown === "collections" ? null : "collections"
                )
              }
              aria-expanded={openDropdown === "collections"}
              className="inline-flex items-center gap-1 py-2 hover:text-chocolate transition-colors"
            >
              <span>Collections</span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform",
                  openDropdown === "collections" && "rotate-180"
                )}
              />
            </button>

            {openDropdown === "collections" && (
              <div className="absolute left-0 top-full pt-1 w-60 z-50 zc-drop">
                <div className="rounded-md border border-border bg-cream-light shadow-sm py-2">
                  <Link
                    href="/collections"
                    onClick={() => setOpenDropdown(null)}
                    className="block px-4 py-2 text-[13px] font-medium text-foreground hover:bg-ivory transition-colors"
                  >
                    All Collections
                  </Link>
                  <div className="my-1 border-t border-border/70" />
                  {STOREFRONT_COLLECTIONS.map((col) => (
                    <Link
                      key={col.id}
                      href={`/collections/${col.slug}`}
                      onClick={() => setOpenDropdown(null)}
                      className="block px-4 py-1.5 text-[13px] text-foreground/85 hover:bg-ivory hover:text-chocolate transition-colors"
                    >
                      {col.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link
            href="/about"
            className="hover:text-chocolate transition-colors py-2"
          >
            About
          </Link>
        </nav>

        {/* Right Utility Icons */}
        <div className="flex items-center gap-3.5 sm:gap-5">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Search products"
            aria-expanded={searchOpen}
            className="p-1 text-foreground hover:text-chocolate transition-colors"
          >
            <Search className="h-[19px] w-[19px]" strokeWidth={1.6} />
          </button>

          {isAuthenticated ? (
            <Link
              href="/account"
              aria-label="Account"
              className="p-1 text-foreground hover:text-chocolate transition-colors"
            >
              <User className="h-[19px] w-[19px]" strokeWidth={1.6} />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal("login")}
              aria-label="Sign in"
              className="p-1 text-foreground hover:text-chocolate transition-colors"
            >
              <User className="h-[19px] w-[19px]" strokeWidth={1.6} />
            </button>
          )}

          <button
            type="button"
            onClick={openDrawer}
            aria-label={`Shopping bag with ${cartCount} items`}
            className="relative p-1 text-foreground hover:text-chocolate transition-colors"
          >
            <ShoppingBag className="h-[19px] w-[19px]" strokeWidth={1.6} />
            <span className="absolute -top-1 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-chocolate text-cream-light text-[10px] font-medium flex items-center justify-center leading-none">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {search.rendered && (
        <div data-state={search.state} className="zc-drop bg-ivory">
          <form
            onSubmit={handleSearchSubmit}
            className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-3 flex items-center gap-3"
          >
            <Search className="h-4 w-4 text-muted shrink-0" />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hijabs, innerwear, nightwear, linen tunics..."
              className="w-full bg-transparent text-sm text-foreground placeholder:text-muted/80 focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-1.5 rounded-[5px] bg-chocolate text-cream-light text-xs font-medium hover:bg-espresso transition-colors shrink-0"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className="p-1 text-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      {/* Mobile Slide-Over Drawer */}
      {mobileMenu.rendered && (
        <div className="fixed inset-0 z-50 lg:hidden flex" data-state={mobileMenu.state}>
          <div
            data-state={mobileMenu.state}
            className="zc-overlay fixed inset-0 bg-espresso/40 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            data-state={mobileMenu.state}
            className="zc-drawer-left relative z-10 w-[84%] max-w-xs h-full bg-cream-light shadow-2xl flex flex-col overflow-y-auto"
          >
            <div className="px-5 h-16 border-b border-border flex items-center justify-between">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-foreground hover:text-chocolate"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="zc-stagger p-5 space-y-6 flex-1">
              <div className="zc-stagger space-y-2">
                <Link
                  href="/"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-1.5 text-base font-serif text-foreground hover:text-chocolate"
                >
                  Home
                </Link>
                <Link
                  href="/shop"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-1.5 text-base font-serif text-foreground hover:text-chocolate"
                >
                  Shop All
                </Link>
                <Link
                  href="/collections"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-1.5 text-base font-serif text-foreground hover:text-chocolate"
                >
                  Collections
                </Link>
                <Link
                  href="/about"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-1.5 text-base font-serif text-foreground hover:text-chocolate"
                >
                  About Zavia Casa
                </Link>
                <Link
                  href="/contact"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block py-1.5 text-base font-serif text-foreground hover:text-chocolate"
                >
                  Contact &amp; Help
                </Link>
              </div>

              <div className="border-t border-border pt-4">
                <p className="text-[11px] uppercase tracking-[0.16em] text-muted mb-2.5">
                  Categories
                </p>
                <ul className="space-y-2">
                  {STOREFRONT_CATEGORIES.map((cat) => (
                    <li key={cat.id}>
                      <Link
                        href={`/shop?category=${cat.slug}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center justify-between py-1 text-sm text-foreground/85 hover:text-chocolate"
                      >
                        <span>{cat.name}</span>
                        <ArrowRight className="h-3.5 w-3.5 text-muted" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal("login");
                  }}
                  className="flex-1 text-center py-2.5 rounded-[5px] bg-chocolate text-cream-light text-xs font-medium hover:bg-espresso transition-colors"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal("register");
                  }}
                  className="flex-1 text-center py-2.5 rounded-[5px] bg-ivory text-foreground text-xs font-medium hover:bg-beige transition-colors"
                >
                  Register
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
