import { Suspense } from "react";
import { requireAdminPage } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { AdminProductsClient } from "@/components/admin/AdminProductsClient";
import { LOW_STOCK_THRESHOLD } from "@/lib/admin/product-utils";

export type AdminProductSort =
  | "newest"
  | "oldest"
  | "price_asc"
  | "price_desc"
  | "name_asc";

interface AdminProductsSearchParams {
  q?: string;
  category?: string;
  status?: string;
  stock?: string;
  sort?: string;
  page?: string;
}

const VALID_SORTS: readonly AdminProductSort[] = [
  "newest",
  "oldest",
  "price_asc",
  "price_desc",
  "name_asc",
];

function parseSort(value?: string): AdminProductSort {
  if (value && (VALID_SORTS as readonly string[]).includes(value)) {
    return value as AdminProductSort;
  }
  return "newest";
}

async function AdminProductsContent({
  searchParams,
}: {
  searchParams: Promise<AdminProductsSearchParams>;
}) {
  await requireAdminPage();
  const params = await searchParams;

  const q = params.q?.trim() || "";
  const category = params.category?.trim() || "all";
  const status =
    params.status === "active" || params.status === "draft"
      ? params.status
      : "all";
  const stock =
    params.stock === "in_stock" ||
    params.stock === "low_stock" ||
    params.stock === "out_of_stock"
      ? params.stock
      : "all";
  const sort = parseSort(params.sort);
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const pageSize = 15;

  const admin = createAdminClient();

  const [
    { data: allProductsMeta },
    { data: allVariantsMeta },
    { data: categories },
  ] = await Promise.all([
    admin.from("products").select("id, is_active"),
    admin
      .from("product_variants")
      .select("product_id, stock_quantity, is_active, sku"),
    admin
      .from("categories")
      .select("id, name")
      .order("display_order", { ascending: true }),
  ]);

  const stockByProduct = new Map<string, number>();
  for (const v of allVariantsMeta ?? []) {
    const prev = stockByProduct.get(v.product_id) ?? 0;
    if (v.is_active) {
      stockByProduct.set(v.product_id, prev + v.stock_quantity);
    } else if (!stockByProduct.has(v.product_id)) {
      stockByProduct.set(v.product_id, 0);
    }
  }

  const allMeta = allProductsMeta ?? [];
  const totalProducts = allMeta.length;
  const activeProducts = allMeta.filter((p) => p.is_active).length;
  const draftProducts = totalProducts - activeProducts;
  const lowStockProducts = allMeta.filter((p) => {
    const qty = stockByProduct.get(p.id) ?? 0;
    return qty <= LOW_STOCK_THRESHOLD;
  }).length;

  let query = admin.from("products").select("*", { count: "exact" });

  if (category !== "all") {
    query = query.eq("category_id", category);
  }
  if (status === "active") {
    query = query.eq("is_active", true);
  } else if (status === "draft") {
    query = query.eq("is_active", false);
  }

  if (stock !== "all") {
    const matchingStockIds = allMeta
      .filter((p) => {
        const qty = stockByProduct.get(p.id) ?? 0;
        if (stock === "out_of_stock") return qty === 0;
        if (stock === "low_stock") return qty > 0 && qty <= LOW_STOCK_THRESHOLD;
        return qty > LOW_STOCK_THRESHOLD;
      })
      .map((p) => p.id);

    if (matchingStockIds.length === 0) {
      return (
        <AdminProductsClient
          products={[]}
          categories={categories ?? []}
          summary={{
            totalProducts,
            activeProducts,
            draftProducts,
            lowStockProducts,
          }}
          pagination={{ page: 1, pageSize, total: 0, totalPages: 1 }}
          filters={{ q, category, status, stock, sort }}
        />
      );
    }
    query = query.in("id", matchingStockIds);
  }

  if (q) {
    const safeQ = q.replace(/[%_,]/g, " ").slice(0, 80);
    const lowerQ = safeQ.toLowerCase();
    const skuMatchIds = Array.from(
      new Set(
        (allVariantsMeta ?? [])
          .filter((v) => v.sku.toLowerCase().includes(lowerQ))
          .map((v) => v.product_id)
      )
    );

    if (skuMatchIds.length > 0) {
      query = query.or(
        `name.ilike.%${safeQ}%,slug.ilike.%${safeQ}%,id.in.(${skuMatchIds.join(",")})`
      );
    } else {
      query = query.or(`name.ilike.%${safeQ}%,slug.ilike.%${safeQ}%`);
    }
  }

  if (sort === "oldest") {
    query = query.order("created_at", { ascending: true });
  } else if (sort === "price_asc") {
    query = query.order("price_paise", { ascending: true });
  } else if (sort === "price_desc") {
    query = query.order("price_paise", { ascending: false });
  } else if (sort === "name_asc") {
    query = query.order("name", { ascending: true });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  query = query.range(from, to);

  const { data: products, count } = await query;
  const filteredTotal = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(filteredTotal / pageSize));

  const productIds = (products ?? []).map((p) => p.id);
  const [{ data: images }, { data: variants }] =
    productIds.length > 0
      ? await Promise.all([
          admin
            .from("product_images")
            .select(
              "id, product_id, variant_id, cloudinary_url, alt_text, display_order"
            )
            .in("product_id", productIds)
            .order("display_order", { ascending: true }),
          admin
            .from("product_variants")
            .select("id, product_id, sku, size, color, stock_quantity, is_active")
            .in("product_id", productIds),
        ])
      : [{ data: [] }, { data: [] }];

  const enriched = (products ?? []).map((p) => ({
    ...p,
    images: (images ?? []).filter(
      (i) => i.product_id === p.id && i.variant_id === null
    ),
    variants: (variants ?? [])
      .filter((v) => v.product_id === p.id)
      .map((v) => ({
        ...v,
        images: (images ?? []).filter(
          (i) => i.product_id === p.id && i.variant_id === v.id
        ),
      })),
  }));

  return (
    <AdminProductsClient
      products={enriched}
      categories={categories ?? []}
      summary={{
        totalProducts,
        activeProducts,
        draftProducts,
        lowStockProducts,
      }}
      pagination={{
        page: Math.min(page, totalPages),
        pageSize,
        total: filteredTotal,
        totalPages,
      }}
      filters={{ q, category, status, stock, sort }}
    />
  );
}

export default function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<AdminProductsSearchParams>;
}) {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-sm text-muted">Loading product catalog...</div>
      }
    >
      <AdminProductsContent searchParams={searchParams} />
    </Suspense>
  );
}
