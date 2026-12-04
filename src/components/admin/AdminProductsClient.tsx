"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addProductImageAction,
  addProductVariantAction,
  archiveProductAction,
  deleteProductImageAction,
  safeDeleteProductAction,
  updateProductImageOrderAction,
  upsertProductAction,
} from "@/actions/admin-catalog";
import { CloudinaryImageUpload } from "@/components/admin/CloudinaryImageUpload";
import { formatMoney } from "@/lib/utils";

interface CategoryOption {
  id: string;
  name: string;
}

interface AdminProductRow {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string;
  price_paise: number;
  compare_at_price_paise: number | null;
  is_active: boolean;
  is_featured: boolean;
  images: {
    id: string;
    cloudinary_url: string;
    alt_text: string;
    display_order: number;
  }[];
  variants: {
    id: string;
    sku: string;
    size: string;
    color: string;
    stock_quantity: number;
  }[];
}

export function AdminProductsClient({
  products,
  categories,
}: {
  products: AdminProductRow[];
  categories: CategoryOption[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  // Create Product form
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [priceInr, setPriceInr] = useState("1499");
  const [compareInr, setCompareInr] = useState("");
  const [description, setDescription] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);

  // Variant quick-add per product
  const [variantDrafts, setVariantDrafts] = useState<
    Record<string, { sku: string; size: string; color: string; stock: string }>
  >({});

  function handleCreateProduct(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    const pricePaise = Math.round((Number.parseFloat(priceInr) || 0) * 100);
    const comparePaise = compareInr.trim()
      ? Math.round((Number.parseFloat(compareInr) || 0) * 100)
      : null;

    startTransition(async () => {
      const res = await upsertProductAction({
        categoryId: categoryId || null,
        name,
        slug:
          slug.trim() ||
          name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/(^-|-$)/g, ""),
        description,
        pricePaise,
        compareAtPricePaise: comparePaise,
        isActive: true,
        isFeatured,
      });

      if (!res.success) {
        setFeedback(res.error.message);
        return;
      }

      setName("");
      setSlug("");
      setDescription("");
      setCompareInr("");
      setFeedback("Product created.");
      router.refresh();
    });
  }

  function handleAddVariant(productId: string) {
    const draft = variantDrafts[productId];
    if (!draft) return;
    setFeedback(null);

    startTransition(async () => {
      const res = await addProductVariantAction({
        productId,
        sku: draft.sku,
        size: draft.size,
        color: draft.color,
        stockQuantity: Number.parseInt(draft.stock || "0", 10) || 0,
        isActive: true,
      });

      if (!res.success) {
        setFeedback(res.error.message);
        return;
      }

      setVariantDrafts((prev) => ({
        ...prev,
        [productId]: { sku: "", size: "", color: "", stock: "0" },
      }));
      setFeedback("Variant added.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-8">
      {/* Create Product */}
      <form
        onSubmit={handleCreateProduct}
        className="rounded-[8px] border border-border bg-cream-light p-5 space-y-4"
      >
        <h2 className="font-serif text-xl text-foreground">Add New Product</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Product name"
            className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2"
          />
          <input
            type="text"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="Slug (auto if blank)"
            className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2"
          />
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2"
          >
            <option value="">Uncategorized</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min="0"
            step="1"
            required
            value={priceInr}
            onChange={(e) => setPriceInr(e.target.value)}
            placeholder="Price (INR)"
            className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2"
          />
          <input
            type="number"
            min="0"
            step="1"
            value={compareInr}
            onChange={(e) => setCompareInr(e.target.value)}
            placeholder="Compare-at price (INR, optional)"
            className="rounded-[5px] border border-border-strong/70 bg-background px-3 py-2"
          />
          <label className="inline-flex items-center gap-2 px-2">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
            />
            <span>Featured product</span>
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Product description"
            className="sm:col-span-2 lg:col-span-3 rounded-[5px] border border-border-strong/70 bg-background px-3 py-2"
          />
        </div>

        {feedback && <p className="text-xs text-foreground">{feedback}</p>}

        <button
          type="submit"
          disabled={isPending}
          className="rounded-[5px] bg-chocolate px-5 py-2 text-xs font-medium text-cream-light hover:bg-espresso disabled:opacity-60"
        >
          {isPending ? "Saving..." : "Create Product"}
        </button>
      </form>

      {/* Product List */}
      <div className="space-y-4">
        {products.map((product) => {
          const draft = variantDrafts[product.id] ?? {
            sku: "",
            size: "",
            color: "",
            stock: "10",
          };

          return (
            <div
              key={product.id}
              className="rounded-[8px] border border-border bg-cream-light p-5 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="font-serif text-xl text-foreground">
                    {product.name}
                  </h3>
                  <p className="text-xs text-muted">
                    /{product.slug} • {formatMoney(product.price_paise, "INR")}
                    {product.compare_at_price_paise
                      ? ` (Compare: ${formatMoney(product.compare_at_price_paise, "INR")})`
                      : ""}
                    {" • "}
                    {product.is_active ? "Active" : "Archived"}
                    {product.is_featured ? " • Featured" : ""}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      startTransition(async () => {
                        await upsertProductAction({
                          id: product.id,
                          categoryId: product.category_id,
                          name: product.name,
                          slug: product.slug,
                          description: product.description,
                          pricePaise: product.price_paise,
                          compareAtPricePaise: product.compare_at_price_paise,
                          isActive: product.is_active,
                          isFeatured: !product.is_featured,
                        });
                        router.refresh();
                      })
                    }
                    className="rounded-[5px] border border-border-strong px-3 py-1.5"
                  >
                    {product.is_featured ? "Unfeature" : "Set Featured"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      startTransition(async () => {
                        await archiveProductAction(
                          product.id,
                          !product.is_active
                        );
                        router.refresh();
                      })
                    }
                    className="rounded-[5px] border border-border-strong px-3 py-1.5"
                  >
                    {product.is_active ? "Archive" : "Restore"}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      startTransition(async () => {
                        const res = await safeDeleteProductAction(product.id);
                        if (!res.success) {
                          setFeedback(res.error.message);
                          return;
                        }
                        setFeedback("Product deleted.");
                        router.refresh();
                      })
                    }
                    className="rounded-[5px] border border-[#8A2C2C]/40 px-3 py-1.5 text-[#8A2C2C]"
                  >
                    Delete
                  </button>
                </div>
              </div>

              {/* Images */}
              <div className="border-t border-border pt-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-medium text-foreground">
                    Images ({product.images.length})
                  </p>
                  <CloudinaryImageUpload
                    folder="zavia-casa/products"
                    onUploaded={(url) =>
                      startTransition(async () => {
                        await addProductImageAction({
                          productId: product.id,
                          cloudinaryUrl: url,
                          altText: product.name,
                          displayOrder: product.images.length,
                        });
                        router.refresh();
                      })
                    }
                  />
                </div>
                {product.images.length > 0 && (
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    {product.images.map((img, idx) => (
                      <div
                        key={img.id}
                        className="flex items-center gap-2 rounded border border-border bg-background px-2.5 py-1"
                      >
                        <span className="truncate max-w-[140px]">
                          #{idx + 1} {img.cloudinary_url}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            startTransition(async () => {
                              await updateProductImageOrderAction(
                                img.id,
                                Math.max(0, img.display_order - 1)
                              );
                              router.refresh();
                            })
                          }
                          className="text-chocolate underline"
                        >
                          Up
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            startTransition(async () => {
                              await deleteProductImageAction(img.id);
                              router.refresh();
                            })
                          }
                          className="text-[#8A2C2C]"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Variants */}
              <div className="border-t border-border pt-3 space-y-2">
                <p className="text-xs font-medium text-foreground">
                  Variants ({product.variants.length})
                </p>
                {product.variants.length > 0 && (
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    {product.variants.map((v) => (
                      <span
                        key={v.id}
                        className="rounded border border-border bg-ivory px-2.5 py-1"
                      >
                        {v.sku}: {v.color} / {v.size} (Stock: {v.stock_quantity})
                      </span>
                    ))}
                  </div>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs pt-1">
                  <input
                    type="text"
                    placeholder="SKU"
                    value={draft.sku}
                    onChange={(e) =>
                      setVariantDrafts((p) => ({
                        ...p,
                        [product.id]: { ...draft, sku: e.target.value },
                      }))
                    }
                    className="rounded border border-border-strong/70 bg-background px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    placeholder="Color"
                    value={draft.color}
                    onChange={(e) =>
                      setVariantDrafts((p) => ({
                        ...p,
                        [product.id]: { ...draft, color: e.target.value },
                      }))
                    }
                    className="rounded border border-border-strong/70 bg-background px-2.5 py-1.5"
                  />
                  <input
                    type="text"
                    placeholder="Size"
                    value={draft.size}
                    onChange={(e) =>
                      setVariantDrafts((p) => ({
                        ...p,
                        [product.id]: { ...draft, size: e.target.value },
                      }))
                    }
                    className="rounded border border-border-strong/70 bg-background px-2.5 py-1.5"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Stock"
                    value={draft.stock}
                    onChange={(e) =>
                      setVariantDrafts((p) => ({
                        ...p,
                        [product.id]: { ...draft, stock: e.target.value },
                      }))
                    }
                    className="rounded border border-border-strong/70 bg-background px-2.5 py-1.5"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddVariant(product.id)}
                    className="rounded bg-chocolate px-3 py-1.5 text-cream-light"
                  >
                    Add Variant
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
