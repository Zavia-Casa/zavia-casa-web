import { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { AdminInventoryClient } from "@/components/admin/AdminInventoryClient";

async function AdminInventoryContent() {
  await requireAdminPage();
  const admin = createAdminClient();

  const [{ data: variants }, { data: products }] = await Promise.all([
    admin
      .from("product_variants")
      .select("id, product_id, sku, size, color, stock_quantity, is_active")
      .order("stock_quantity", { ascending: true })
      .limit(200),
    admin.from("products").select("id, name"),
  ]);

  const productMap = new Map((products ?? []).map((p) => [p.id, p.name]));
  const rows = (variants ?? []).map((v) => ({
    id: v.id,
    sku: v.sku,
    productName: productMap.get(v.product_id) ?? "Unknown Product",
    color: v.color,
    size: v.size,
    stockQuantity: v.stock_quantity,
    isActive: v.is_active,
  }));

  return <AdminInventoryClient rows={rows} />;
}

export default function AdminInventoryPage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-border pb-4">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Stock Control
        </p>
        <h1 className="mt-1 font-serif text-3xl text-foreground">Inventory</h1>
      </div>

      <Suspense
        fallback={
          <div className="py-12 text-sm text-muted">Loading inventory...</div>
        }
      >
        <AdminInventoryContent />
      </Suspense>
    </div>
  );
}
