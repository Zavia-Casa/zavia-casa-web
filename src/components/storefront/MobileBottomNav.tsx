"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Home, ShoppingBag, LayoutGrid, User, ShoppingCart } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { useAuthModal } from "@/components/storefront/AuthModalProvider";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Shop", href: "/shop", icon: ShoppingBag },
  { label: "Collections", href: "/collections", icon: LayoutGrid },
  { label: "Account", href: "/account", icon: User },
  { label: "Cart", href: "/cart", icon: ShoppingCart, showBadge: true },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { cartCount } = useCart();
  const { isAuthenticated, openAuthModal } = useAuthModal();

  if (pathname.startsWith("/products/")) {
    return null;
  }

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-cream-light/95 backdrop-blur-sm border-t border-border pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-5 h-16">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          const isAccountItem = item.href === "/account";

          if (isAccountItem) {
            return (
              <li key={item.label} className="h-full">
                <button
                  type="button"
                  onClick={() => {
                    if (isAuthenticated) {
                      router.push("/account");
                    } else {
                      openAuthModal("login");
                    }
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center w-full h-full gap-1 text-[11px] transition-colors",
                    isActive && isAuthenticated
                      ? "text-chocolate font-medium"
                      : "text-muted hover:text-foreground"
                  )}
                >
                  <span className="relative">
                    <Icon className="h-[19px] w-[19px]" strokeWidth={1.6} />
                  </span>
                  <span>{item.label}</span>
                </button>
              </li>
            );
          }

          return (
            <li key={item.label} className="h-full">
              <Link
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center h-full gap-1 text-[11px] transition-colors",
                  isActive
                    ? "text-chocolate font-medium"
                    : "text-muted hover:text-foreground"
                )}
              >
                <span className="relative">
                  <Icon className="h-[19px] w-[19px]" strokeWidth={1.6} />
                  {item.showBadge && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-chocolate text-cream-light text-[10px] font-medium flex items-center justify-center leading-none">
                      {cartCount}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
