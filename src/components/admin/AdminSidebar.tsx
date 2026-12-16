"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { prefetchAdminRoute } from "@/lib/admin/queries";
import { adminSignOutAction } from "@/actions/auth";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  FolderTree,
  Ruler,
  Palette,
  Image as ImageIcon,
  Users,
  Mail,
  Settings,
  Menu,
  X,
  ArrowLeft,
  LogOut,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface AdminNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
}

interface AdminNavSection {
  heading: string;
  items: AdminNavItem[];
}

const ADMIN_NAV_SECTIONS: AdminNavSection[] = [
  {
    heading: "Main",
    items: [
      { label: "Overview", href: "/admin", icon: LayoutDashboard, exact: true },
      { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
    ],
  },
  {
    heading: "Catalog",
    items: [
      { label: "Products", href: "/admin/products", icon: Package },
      { label: "Categories", href: "/admin/categories", icon: FolderTree },
      { label: "Sizes", href: "/admin/sizes", icon: Ruler },
      { label: "Colors", href: "/admin/colors", icon: Palette },
    ],
  },
  {
    heading: "Storefront",
    items: [{ label: "Banners", href: "/admin/banners", icon: ImageIcon }],
  },
  {
    heading: "Audience",
    items: [
      { label: "Customers", href: "/admin/customers", icon: Users },
      { label: "Newsletter", href: "/admin/newsletter", icon: Mail },
    ],
  },
  {
    heading: "System",
    items: [{ label: "Settings", href: "/admin/settings", icon: Settings }],
  },
];

export function AdminSidebar({ adminEmail }: { adminEmail: string }) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, startLogout] = useTransition();

  function handleLogout() {
    setMobileOpen(false);
    startLogout(async () => {
      try {
        queryClient.clear();
        await createClient().auth.signOut();
      } catch {
        // Ignore client sign-out error; server action clears session cookies.
      }
      await adminSignOutAction();
    });
  }

  const navContent = (
    <div className="flex h-full flex-col">
      {/* Centered Brand Logo — matches AdminHeader h-20 height */}
      <div className="h-20 shrink-0 px-4 flex flex-col items-center justify-center border-b border-border text-center">
        <Link
          href="/admin"
          onClick={() => setMobileOpen(false)}
          aria-label="ZAVIA CASA Admin Home"
          className="inline-flex items-center justify-center focus:outline-none"
        >
          <Image
            src="/logo/logo.png"
            alt="ZAVIA CASA"
            width={1315}
            height={1197}
            priority
            sizes="120px"
            className="h-11 w-auto object-contain"
          />
        </Link>
        <p className="mt-1 text-[9.5px] font-medium uppercase tracking-[0.2em] text-muted leading-none">
          Admin Console
        </p>
      </div>

      {/* Grouped Navigation with Sub-Headings */}
      <nav
        aria-label="Admin navigation"
        className="flex-1 overflow-y-auto px-4 py-4 space-y-5"
      >
        {ADMIN_NAV_SECTIONS.map((section) => (
          <div key={section.heading}>
            <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted/85">
              {section.heading}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    onMouseEnter={() =>
                      prefetchAdminRoute(queryClient, item.href)
                    }
                    onFocus={() => prefetchAdminRoute(queryClient, item.href)}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-[5px] px-3 py-2 text-xs font-medium transition-colors",
                      isActive
                        ? "bg-chocolate text-cream-light"
                        : "text-foreground/85 hover:bg-ivory hover:text-chocolate"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-border p-4 space-y-2.5">
        <p className="text-[11px] text-muted truncate" title={adminEmail}>
          {adminEmail}
        </p>
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs text-foreground/80 hover:text-chocolate"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Storefront</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="inline-flex items-center gap-1.5 rounded-[5px] bg-ivory px-2.5 py-1.5 text-xs font-medium text-foreground/85 ring-1 ring-taupe/35 hover:bg-chocolate hover:text-cream-light hover:ring-chocolate transition-colors disabled:opacity-60 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden print:hidden sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-cream-light px-4">
        <Link href="/admin" className="inline-flex items-center gap-2">
          <Image
            src="/logo/logo.png"
            alt="ZAVIA CASA"
            width={1315}
            height={1197}
            priority
            sizes="100px"
            className="h-9 w-auto object-contain"
          />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Open admin menu"
          className="p-1.5 text-foreground"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden flex">
          <div
            className="fixed inset-0 bg-espresso/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 h-full bg-cream-light border-r border-border overflow-y-auto">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close admin menu"
              className="absolute top-3.5 right-3 p-1 text-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
            {navContent}
          </aside>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block print:hidden w-60 shrink-0 border-r border-border bg-cream-light min-h-screen">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {navContent}
        </div>
      </aside>
    </>
  );
}
