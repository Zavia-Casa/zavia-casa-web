"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import {
  adminQueryKeys,
  type AdminColorOption,
  type AdminSizeOption,
} from "@/lib/admin/queries";
import {
  Archive,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import {
  archiveProductAction,
  safeDeleteProductAction,
} from "@/actions/admin-catalog";
import {
  ProductFormModal,
  type AdminProductRecord,
  type CategoryOption,
} from "@/components/admin/ProductFormModal";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";
import { LOW_STOCK_THRESHOLD } from "@/lib/admin/product-utils";
import { cn, formatMoney } from "@/lib/utils";
import type { AdminProductSort } from "@/app/admin/(console)/products/page";

interface AdminProductsClientProps {
  products: AdminProductRecord[];
  categories: CategoryOption[];
  sizes: AdminSizeOption[];
  colors: AdminColorOption[];
  summary: {
    totalProducts: number;
    activeProducts: number;
    draftProducts: number;
    lowStockProducts: number;
  };
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  filters: {
    q: string;
    category: string;
    status: "all" | "active" | "draft";
    stock: "all" | "in_stock" | "low_stock" | "out_of_stock";
    sort: AdminProductSort;
  };
}

function getProductStock(product: AdminProductRecord): number {
  if (product.variants.length === 0) return 0;
  return product.variants.reduce(
    (sum, v) => (v.is_active ? sum + v.stock_quantity : sum),
    0
  );
}

function getPrimarySku(product: AdminProductRecord): string {
  if (product.variants.length === 0) return "No SKU";
  if (product.variants.length === 1) return product.variants[0].sku;
  return `${product.variants[0].sku} (+${product.variants.length - 1})`;
}

export function AdminProductsClient({
  products,
  categories,
  sizes,
  colors,
  summary,
  pagination,
  filters,
}: AdminProductsClientProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  // Search input controlled state (submitted on Enter or Search button)
  const [searchText, setSearchText] = useState(filters.q);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] =
    useState<AdminProductRecord | null>(null);

  // Confirmation dialog state
  const [confirmAction, setConfirmAction] = useState<{
    type: "delete" | "archive";
    product: AdminProductRecord;
  } | null>(null);

  // Feedback toast
  const [toast, setToast] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  function buildFilterUrl(
    overrides: Partial<AdminProductsClientProps["filters"]> & { page?: number }
  ) {
    const next = {
      q: overrides.q !== undefined ? overrides.q : filters.q,
      category:
        overrides.category !== undefined ? overrides.category : filters.category,
      status: overrides.status !== undefined ? overrides.status : filters.status,
      stock: overrides.stock !== undefined ? overrides.stock : filters.stock,
      sort: overrides.sort !== undefined ? overrides.sort : filters.sort,
      page: overrides.page !== undefined ? overrides.page : 1,
    };

    const sp = new URLSearchParams();
    if (next.q.trim()) sp.set("q", next.q.trim());
    if (next.category && next.category !== "all") sp.set("category", next.category);
    if (next.status && next.status !== "all") sp.set("status", next.status);
    if (next.stock && next.stock !== "all") sp.set("stock", next.stock);
    if (next.sort && next.sort !== "newest") sp.set("sort", next.sort);
    if (next.page > 1) sp.set("page", String(next.page));

    const qs = sp.toString();
    return qs ? `/admin/products?${qs}` : "/admin/products";
  }

  function applyFilter(
    overrides: Partial<AdminProductsClientProps["filters"]> & { page?: number }
  ) {
    router.push(buildFilterUrl(overrides));
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    applyFilter({ q: searchText, page: 1 });
  }

  function openAddModal() {
    setEditingProduct(null);
    setModalOpen(true);
  }

  function openEditModal(product: AdminProductRecord) {
    setEditingProduct(product);
    setModalOpen(true);
  }

  function handleConfirmExecute() {
    if (!confirmAction) return;
    const { type, product } = confirmAction;

    startTransition(async () => {
      if (type === "delete") {
        const res = await safeDeleteProductAction(product.id);
        setConfirmAction(null);
        if (!res.success) {
          setToast({ kind: "error", message: res.error.message });
          return;
        }
        setToast({
          kind: "success",
          message: `"${product.name}" permanently deleted.`,
        });
        void queryClient.invalidateQueries({
          queryKey: adminQueryKeys.productsAll(),
        });
        void queryClient.invalidateQueries({
          queryKey: adminQueryKeys.overview(),
        });
      } else {
        const nextActive = !product.is_active;
        const res = await archiveProductAction(product.id, nextActive);
        setConfirmAction(null);
        if (!res.success) {
          setToast({ kind: "error", message: res.error.message });
          return;
        }
        setToast({
          kind: "success",
          message: nextActive
            ? `"${product.name}" restored to Active.`
            : `"${product.name}" archived.`,
        });
        void queryClient.invalidateQueries({
          queryKey: adminQueryKeys.productsAll(),
        });
        void queryClient.invalidateQueries({
          queryKey: adminQueryKeys.overview(),
        });
      }
    });
  }

  const hasActiveFilters =
    Boolean(filters.q) ||
    filters.category !== "all" ||
    filters.status !== "all" ||
    filters.stock !== "all" ||
    filters.sort !== "newest";

  return (
    <div className="space-y-6">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full bg-ivory px-2.5 py-0.5 text-xs font-medium text-muted-brown">
            {summary.totalProducts}{" "}
            {summary.totalProducts === 1 ? "product" : "products"}
          </span>
          <p className="text-xs text-muted">
            Manage your product catalog and inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 rounded-[6px] bg-chocolate px-4 py-2.5 text-xs font-medium text-cream-light hover:bg-espresso transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Feedback Banner */}
      {toast && (
        <div
          role="status"
          className={cn(
            "flex items-center justify-between gap-3 rounded-[8px] px-4 py-3 text-xs",
            toast.kind === "success"
              ? "bg-[#E8EFE6] text-[#2F5233]"
              : "bg-[#F6EAE7] text-[#5E1E1E]"
          )}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="rounded p-1 hover:bg-black/5"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-[8px] bg-cream-light p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.15em] text-muted">
            Total Products
          </p>
          <p className="mt-2 font-serif text-2xl sm:text-3xl text-foreground">
            {summary.totalProducts}
          </p>
        </div>
        <div className="rounded-[8px] bg-cream-light p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.15em] text-muted">
            Active Products
          </p>
          <p className="mt-2 font-serif text-2xl sm:text-3xl text-[#2F5233]">
            {summary.activeProducts}
          </p>
        </div>
        <div className="rounded-[8px] bg-cream-light p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.15em] text-muted">
            Draft / Archived
          </p>
          <p className="mt-2 font-serif text-2xl sm:text-3xl text-muted-brown">
            {summary.draftProducts}
          </p>
        </div>
        <div className="rounded-[8px] bg-cream-light p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-[0.15em] text-muted">
            Low Stock
          </p>
          <p
            className={cn(
              "mt-2 font-serif text-2xl sm:text-3xl",
              summary.lowStockProducts > 0 ? "text-[#8A2C2C]" : "text-foreground"
            )}
          >
            {summary.lowStockProducts}
          </p>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="rounded-[8px] bg-cream-light p-4 space-y-3">
        <form
          onSubmit={handleSearchSubmit}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
        >
          <div className="lg:col-span-4 relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-3.5 w-3.5 text-muted" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search by product name or SKU..."
              aria-label="Search products by name or SKU"
              className="w-full rounded-[6px] bg-background pl-9 pr-3 py-2 text-xs text-foreground ring-1 ring-border-strong/50 focus:outline-none focus:ring-2 focus:ring-chocolate"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={filters.category}
              onChange={(e) => applyFilter({ category: e.target.value, page: 1 })}
              aria-label="Filter by category"
              className="w-full rounded-[6px] bg-background px-3 py-2 text-xs text-foreground ring-1 ring-border-strong/50 focus:outline-none focus:ring-2 focus:ring-chocolate"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={filters.status}
              onChange={(e) =>
                applyFilter({
                  status: e.target.value as "all" | "active" | "draft",
                  page: 1,
                })
              }
              aria-label="Filter by product status"
              className="w-full rounded-[6px] bg-background px-3 py-2 text-xs text-foreground ring-1 ring-border-strong/50 focus:outline-none focus:ring-2 focus:ring-chocolate"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="draft">Draft / Archived</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={filters.stock}
              onChange={(e) =>
                applyFilter({
                  stock: e.target.value as
                    | "all"
                    | "in_stock"
                    | "low_stock"
                    | "out_of_stock",
                  page: 1,
                })
              }
              aria-label="Filter by stock status"
              className="w-full rounded-[6px] bg-background px-3 py-2 text-xs text-foreground ring-1 ring-border-strong/50 focus:outline-none focus:ring-2 focus:ring-chocolate"
            >
              <option value="all">All Stock</option>
              <option value="in_stock">In Stock (&gt;{LOW_STOCK_THRESHOLD})</option>
              <option value="low_stock">Low Stock (1–{LOW_STOCK_THRESHOLD})</option>
              <option value="out_of_stock">Out of Stock (0)</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={filters.sort}
              onChange={(e) =>
                applyFilter({
                  sort: e.target.value as AdminProductSort,
                  page: 1,
                })
              }
              aria-label="Sort products"
              className="w-full rounded-[6px] bg-background px-3 py-2 text-xs text-foreground ring-1 ring-border-strong/50 focus:outline-none focus:ring-2 focus:ring-chocolate"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A–Z</option>
            </select>
          </div>
        </form>

        {hasActiveFilters && (
          <div className="flex items-center justify-between text-[11px] text-muted">
            <span>
              Showing {products.length} of {pagination.total} matching{" "}
              {pagination.total === 1 ? "product" : "products"}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchText("");
                router.push("/admin/products");
              }}
              className="font-medium text-chocolate hover:underline"
            >
              Clear all filters
            </button>
          </div>
        )}
      </div>

      {/* Empty State */}
      {products.length === 0 ? (
        <div className="rounded-[8px] bg-cream-light px-6 py-16 text-center">
          <Package className="mx-auto h-8 w-8 text-muted" />
          <h2 className="mt-3 font-serif text-xl text-foreground">
            {hasActiveFilters ? "No matching products" : "No products yet"}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {hasActiveFilters
              ? "Try adjusting your search query or filters."
              : "Add your first product to start building the ZAVIA CASA catalog."}
          </p>
          <div className="mt-5">
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={() => {
                  setSearchText("");
                  router.push("/admin/products");
                }}
                className="rounded-[6px] bg-ivory px-4 py-2 text-xs font-medium text-foreground hover:bg-beige"
              >
                Reset Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 rounded-[6px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Product</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-[8px] bg-cream-light">
            <table className="w-full text-left text-xs">
              <thead className="bg-ivory/80 text-[11px] uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Inventory</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Featured</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product, index) => {
                  const totalStock = getProductStock(product);
                  const primaryImg =
                    product.variants.find(
                      (v) =>
                        v.is_active &&
                        v.stock_quantity > 0 &&
                        (v.images ?? []).some(
                          (img) => !img.cloudinary_url.trim().startsWith("/images/")
                        )
                    )?.images?.find(
                      (img) => !img.cloudinary_url.trim().startsWith("/images/")
                    )?.cloudinary_url ??
                    product.images.find(
                      (img) => !img.cloudinary_url.trim().startsWith("/images/")
                    )?.cloudinary_url ??
                    product.variants
                      .flatMap((v) => v.images ?? [])
                      .find(
                        (img) => !img.cloudinary_url.trim().startsWith("/images/")
                      )?.cloudinary_url;
                  const categoryName =
                    (product.category_id &&
                      categoryMap.get(product.category_id)) ||
                    "Uncategorized";
                  const primarySku = getPrimarySku(product);

                  return (
                    <tr
                      key={product.id}
                      className={cn(
                        "transition-colors hover:bg-ivory/60",
                        index % 2 === 1 && "bg-background/40"
                      )}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-10 shrink-0 overflow-hidden rounded-[5px] bg-ivory">
                            {primaryImg ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={optimizeCloudinaryUrl(primaryImg, 120) ?? primaryImg}
                                alt={product.name}
                                className="h-full w-full object-cover object-top"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-muted">
                                <Package className="h-4 w-4" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => openEditModal(product)}
                              className="block truncate max-w-[240px] text-left font-medium text-foreground hover:text-chocolate hover:underline"
                            >
                              {product.name}
                            </button>
                            <p className="mt-0.5 text-[11px] text-muted truncate">
                              {product.product_code
                                ? `${product.product_code} · ${primarySku}`
                                : primarySku}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-muted-brown whitespace-nowrap">
                        {categoryName}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="font-medium text-foreground">
                          {formatMoney(product.price_paise, "INR")}
                        </span>
                        {product.compare_at_price_paise &&
                          product.compare_at_price_paise > product.price_paise && (
                            <span className="ml-1.5 text-[11px] text-muted line-through">
                              {formatMoney(
                                product.compare_at_price_paise,
                                "INR"
                              )}
                            </span>
                          )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                            totalStock === 0
                              ? "bg-[#F6EAE7] text-[#8A2C2C]"
                              : totalStock <= LOW_STOCK_THRESHOLD
                                ? "bg-[#F8F1E1] text-[#8A5A19]"
                                : "bg-ivory text-foreground"
                          )}
                        >
                          {totalStock === 0
                            ? "Out of stock"
                            : `${totalStock} in stock`}
                        </span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium",
                            product.is_active
                              ? "bg-[#E8EFE6] text-[#2F5233]"
                              : "bg-beige text-muted-brown"
                          )}
                        >
                          {product.is_active ? "Active" : "Draft"}
                        </span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        {product.is_featured ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-ivory px-2 py-0.5 text-[11px] font-medium text-chocolate">
                            <Star className="h-3 w-3 fill-gold text-gold" />
                            Featured
                          </span>
                        ) : (
                          <span className="text-[11px] text-muted">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Link
                            href={`/products/${product.slug}`}
                            target="_blank"
                            title="View on storefront"
                            className="rounded p-1.5 text-muted hover:bg-ivory hover:text-foreground"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => openEditModal(product)}
                            title="Edit product"
                            className="rounded p-1.5 text-foreground hover:bg-ivory"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({ type: "archive", product })
                            }
                            title={
                              product.is_active
                                ? "Archive product"
                                : "Restore product"
                            }
                            className="rounded p-1.5 text-muted-brown hover:bg-ivory"
                          >
                            {product.is_active ? (
                              <Archive className="h-3.5 w-3.5" />
                            ) : (
                              <RotateCcw className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmAction({ type: "delete", product })
                            }
                            title="Delete product"
                            className="rounded p-1.5 text-[#8A2C2C] hover:bg-[#F6EAE7]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive Cards */}
          <div className="md:hidden space-y-3">
            {products.map((product) => {
              const totalStock = getProductStock(product);
              const primaryImg =
                    product.variants.find(
                      (v) =>
                        v.is_active &&
                        v.stock_quantity > 0 &&
                        (v.images ?? []).some(
                          (img) => !img.cloudinary_url.trim().startsWith("/images/")
                        )
                    )?.images?.find(
                      (img) => !img.cloudinary_url.trim().startsWith("/images/")
                    )?.cloudinary_url ??
                    product.images.find(
                      (img) => !img.cloudinary_url.trim().startsWith("/images/")
                    )?.cloudinary_url ??
                    product.variants
                      .flatMap((v) => v.images ?? [])
                      .find(
                        (img) => !img.cloudinary_url.trim().startsWith("/images/")
                      )?.cloudinary_url;
              const categoryName =
                (product.category_id && categoryMap.get(product.category_id)) ||
                "Uncategorized";

              return (
                <div
                  key={product.id}
                  className="rounded-[8px] bg-cream-light p-4 space-y-3"
                >
                  <div className="flex items-start gap-3">
                    <div className="h-16 w-12 shrink-0 overflow-hidden rounded-[6px] bg-ivory">
                      {primaryImg ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={optimizeCloudinaryUrl(primaryImg, 160) ?? primaryImg}
                          alt={product.name}
                          className="h-full w-full object-cover object-top"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-muted">
                          <Package className="h-4 w-4" />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(product)}
                          className="text-left font-serif text-base text-foreground leading-snug"
                        >
                          {product.name}
                        </button>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium",
                            product.is_active
                              ? "bg-[#E8EFE6] text-[#2F5233]"
                              : "bg-beige text-muted-brown"
                          )}
                        >
                          {product.is_active ? "Active" : "Draft"}
                        </span>
                      </div>

                      <p className="mt-0.5 text-[11px] text-muted">
                        {categoryName} • {getPrimarySku(product)}
                      </p>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-medium text-foreground">
                          {formatMoney(product.price_paise, "INR")}
                        </span>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-medium",
                            totalStock === 0
                              ? "bg-[#F6EAE7] text-[#8A2C2C]"
                              : totalStock <= LOW_STOCK_THRESHOLD
                                ? "bg-[#F8F1E1] text-[#8A5A19]"
                                : "bg-ivory text-foreground"
                          )}
                        >
                          {totalStock === 0
                            ? "Out of stock"
                            : `${totalStock} in stock`}
                        </span>
                        {product.is_featured && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-medium text-chocolate">
                            <Star className="h-3 w-3 fill-gold text-gold" />
                            Featured
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 bg-background/40 -mx-4 -mb-4 px-4 py-2.5 rounded-b-[8px] text-xs">
                    <button
                      type="button"
                      onClick={() => openEditModal(product)}
                      className="inline-flex items-center gap-1.5 font-medium text-chocolate"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/products/${product.slug}`}
                        target="_blank"
                        className="text-muted hover:text-foreground"
                      >
                        View
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({ type: "archive", product })
                        }
                        className="text-muted-brown"
                      >
                        {product.is_active ? "Archive" : "Restore"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmAction({ type: "delete", product })
                        }
                        className="text-[#8A2C2C]"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-muted">
              <span>
                Page {pagination.page} of {pagination.totalPages} (
                {pagination.total} total)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pagination.page <= 1}
                  onClick={() => applyFilter({ page: pagination.page - 1 })}
                  className="inline-flex items-center gap-1 rounded-[6px] bg-cream-light px-3 py-1.5 text-foreground hover:bg-ivory disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => applyFilter({ page: pagination.page + 1 })}
                  className="inline-flex items-center gap-1 rounded-[6px] bg-cream-light px-3 py-1.5 text-foreground hover:bg-ivory disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Add / Edit Product Modal */}
      <ProductFormModal
        open={modalOpen}
        product={editingProduct}
        categories={categories}
        sizes={sizes}
        colors={colors}
        onClose={() => setModalOpen(false)}
        onSaved={(msg) => {
          setModalOpen(false);
          setToast({ kind: "success", message: msg });
          void queryClient.invalidateQueries({
            queryKey: adminQueryKeys.productsAll(),
          });
          void queryClient.invalidateQueries({
            queryKey: adminQueryKeys.sizes(),
          });
          void queryClient.invalidateQueries({
            queryKey: adminQueryKeys.colors(),
          });
          void queryClient.invalidateQueries({
            queryKey: adminQueryKeys.overview(),
          });
        }}
      />

      {/* Confirmation Dialog for Destructive / Archive Operations */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-action-title"
        >
          <div className="w-full max-w-md rounded-[10px] bg-background p-6 shadow-xl space-y-4">
            <h3
              id="confirm-action-title"
              className="font-serif text-xl text-foreground"
            >
              {confirmAction.type === "delete"
                ? "Delete Product?"
                : confirmAction.product.is_active
                  ? "Archive Product?"
                  : "Restore Product?"}
            </h3>
            <p className="text-xs leading-relaxed text-muted">
              {confirmAction.type === "delete"
                ? `Are you sure you want to permanently delete "${confirmAction.product.name}"? If this product has historical order references, deletion will be blocked and you should archive it instead.`
                : confirmAction.product.is_active
                  ? `"${confirmAction.product.name}" will be hidden from the storefront while preserving all order history.`
                  : `"${confirmAction.product.name}" will become visible on the storefront again.`}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setConfirmAction(null)}
                className="rounded-[6px] bg-ivory px-4 py-2 text-xs font-medium text-foreground hover:bg-beige"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleConfirmExecute}
                className={cn(
                  "rounded-[6px] px-4 py-2 text-xs font-medium text-cream-light",
                  confirmAction.type === "delete"
                    ? "bg-[#8A2C2C] hover:bg-[#6E2020]"
                    : "bg-chocolate hover:bg-espresso"
                )}
              >
                {isPending
                  ? "Processing..."
                  : confirmAction.type === "delete"
                    ? "Delete Permanently"
                    : confirmAction.product.is_active
                      ? "Archive Product"
                      : "Restore Product"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
