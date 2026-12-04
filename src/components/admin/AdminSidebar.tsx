"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  FolderTree,
  Boxes,
  Users,
  Mail,
  Settings,
  Menu,
  X,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";

const ADMIN_NAV = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard, exact: true },
  { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
  { label: "Products", href: "/admin/products", icon: Package },
  { label: "Categories", href: "/admin/categories", icon: FolderTree },
  { label: "Inventory", href: "/admin/inventory", icon: Boxes },
  { label: "Customers", href: "/admin/customers", icon: Users },
  { label: "Newsletter", href: "/admin/newsletter", icon: Mail },
  { label: "Settings", href: "/admin/settings", icon: Settings },
];

export function AdminSidebar({ adminEmail }: { adminEmail: string }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="px-2 pb-4 border-b border-border">
          <p className="font-serif text-lg tracking-wider uppercase text-foreground">
            ZAVIA CASA
          </p>
          <p className="text-[10px] uppercase tracking-[0.18em] text-muted">
            Admin Console
          </p>
        </div>

        <nav aria-label="Admin navigation" className="mt-4 space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const isActive = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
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
        </nav>
      </div>

      <div className="border-t border-border pt-4 space-y-2 px-2">
        <p className="text-[11px] text-muted truncate" title={adminEmail}>
          {adminEmail}
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-foreground/80 hover:text-chocolate"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Storefront</span>
        </Link>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden print:hidden sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-cream-light px-4">
        <span className="font-serif text-base uppercase tracking-wider text-foreground">
          ZAVIA CASA Admin
        </span>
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
          <aside className="relative z-10 w-64 h-full bg-cream-light border-r border-border">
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
