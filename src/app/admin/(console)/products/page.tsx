import { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";

async function AdminProductsContent() {
  await requireAdminPage();
  const admin = createAdminClient();

  const [
    { data: products },
    { data: categories },
    { data: images },
    { data: variants },
  ] = await Promise.all([
    admin
      .from("products")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50),
    admin
      .from("categories")
      .select("id, name")
      .order("display_order", { ascending: true }),
    admin
      .from("product_images")
      .select("id, product_id, cloudinary_url, alt_text, display_order")
      .order("display_order", { ascending: true }),
    admin
      .from("product_variants")
      .select("id, product_id, sku, size, color, stock_quantity"),
  ]);

  const enriched = (products ?? []).map((p) => ({
    ...p,
    images: (images ?? []).filter((i) => i.product_id === p.id),
    variants: (variants ?? []).filter((v) => v.product_id === p.id),
  }));

  return (
    <AdminProductsClient products={enriched} categories={categories ?? []} />
  );
}

export default function AdminProductsPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Catalog
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">Products</h1>
      </div>

      <Suspense
        fallback={
          <div className="py-12 text-sm text-muted">Loading products...</div>
        }
      >
        <AdminProductsContent />
      </Suspense>
    </div>
  );
}
