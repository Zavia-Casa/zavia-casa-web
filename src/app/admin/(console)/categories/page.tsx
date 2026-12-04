import { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { AdminCategoriesClient } from "@/components/admin/AdminCategoriesClient";

async function AdminCategoriesContent() {
  await requireAdminPage();
  const admin = createAdminClient();
  const { data: categories } = await admin
    .from("categories")
    .select("*")
    .order("display_order", { ascending: true });

  return <AdminCategoriesClient categories={categories ?? []} />;
}

export default function AdminCategoriesPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Catalog
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">Categories</h1>
      </div>

      <Suspense
        fallback={
          <div className="py-12 text-sm text-muted">Loading categories...</div>
        }
      >
        <AdminCategoriesContent />
      </Suspense>
    </div>
  );
}
