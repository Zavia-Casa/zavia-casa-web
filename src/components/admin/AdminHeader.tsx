"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ExternalLink, LogOut, User } from "lucide-react";
import { adminSignOutAction } from "@/actions/auth";
import { AdminConfirmModal } from "@/components/admin/AdminConfirmModal";
import { createClient } from "@/lib/supabase/client";

interface AdminRouteMeta {
  section: string;
  title: string;
}

function resolveAdminRouteMeta(pathname: string): AdminRouteMeta {
  if (pathname === "/admin") {
    return { section: "Main", title: "Overview" };
  }
  if (pathname.startsWith("/admin/orders/invoice")) {
    return { section: "Main", title: "Order Invoices" };
  }
  if (pathname.startsWith("/admin/orders/print")) {
    return { section: "Main", title: "Shipping Labels" };
  }
  if (pathname.startsWith("/admin/orders/")) {
    return { section: "Main", title: "Order Details" };
  }
  if (pathname.startsWith("/admin/orders")) {
    return { section: "Main", title: "Orders" };
  }
  if (pathname.startsWith("/admin/products")) {
    return { section: "Catalog", title: "Products" };
  }
  if (pathname.startsWith("/admin/categories")) {
    return { section: "Catalog", title: "Categories" };
  }
  if (pathname.startsWith("/admin/sizes")) {
    return { section: "Catalog", title: "Sizes" };
  }
  if (pathname.startsWith("/admin/colors")) {
    return { section: "Catalog", title: "Colors" };
  }
  if (pathname.startsWith("/admin/banners")) {
    return { section: "Storefront", title: "Banners" };
  }
  if (pathname.startsWith("/admin/customers")) {
    return { section: "Audience", title: "Customers" };
  }
  if (pathname.startsWith("/admin/newsletter")) {
    return { section: "Audience", title: "Newsletter" };
  }
  if (pathname.startsWith("/admin/settings")) {
    return { section: "System", title: "Settings" };
  }
  return { section: "Admin Console", title: "Dashboard" };
}

export interface AdminHeaderProps {
  adminEmail: string;
  section?: string;
  title?: string;
  actions?: React.ReactNode;
}

export function AdminHeader({
  adminEmail,
  section,
  title,
  actions,
}: AdminHeaderProps) {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const [isPending, startTransition] = useTransition();
  const inferred = resolveAdminRouteMeta(pathname);
  const resolvedSection = section ?? inferred.section;
  const resolvedTitle = title ?? inferred.title;

  function handleConfirmSignOut() {
    startTransition(async () => {
      try {
        await adminSignOutAction();
      } catch {
        // Ignore server action errors; client signOut and hard navigation still clear session.
      }
      try {
        queryClient.clear();
        await createClient().auth.signOut();
      } catch {
        // Ignore client sign-out error.
      }
      window.location.replace("/admin/login");
    });
  }

  return (
    <>
      <header className="sticky top-0 z-30 print:hidden h-20 shrink-0 border-b border-border bg-cream-light/95 backdrop-blur-sm px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted leading-none">
            {resolvedSection}
          </p>
          <h1 className="mt-1 font-serif text-xl sm:text-2xl leading-none text-foreground truncate">
            {resolvedTitle}
          </h1>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {actions}

          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-[5px] border border-border-strong/70 bg-background px-3 py-1.5 text-xs font-medium text-foreground/85 hover:border-chocolate hover:text-chocolate transition-colors"
          >
            <span>View Store</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>

          <div className="hidden sm:flex items-center gap-2 rounded-full border border-border bg-ivory px-3 py-1.5">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-chocolate text-cream-light">
              <User className="h-3 w-3" />
            </span>
            <span
              className="hidden md:inline max-w-[180px] truncate text-xs font-medium text-foreground"
              title={adminEmail}
            >
              {adminEmail}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setConfirmSignOut(true)}
            aria-label="Sign out of Admin Console"
            className="hidden lg:inline-flex items-center gap-1.5 rounded-[5px] border border-border-strong/70 bg-background px-3 py-1.5 text-xs font-medium text-foreground/85 hover:border-[#8A2C2C] hover:text-[#8A2C2C] transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <AdminConfirmModal
        open={confirmSignOut}
        title="Sign Out of Admin Console"
        description={
          <>
            Are you sure you want to sign out of{" "}
            <strong className="text-foreground">{adminEmail}</strong>?
          </>
        }
        confirmLabel="Sign Out"
        pendingLabel="Signing out..."
        variant="danger"
        isPending={isPending}
        onConfirm={handleConfirmSignOut}
        onCancel={() => setConfirmSignOut(false)}
      />
    </>
  );
}

