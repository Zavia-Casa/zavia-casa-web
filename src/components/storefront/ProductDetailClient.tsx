"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingBag, ArrowRight } from "lucide-react";
import type { CatalogProduct } from "@/lib/catalog";
import { useCart } from "@/components/storefront/CartProvider";
import { formatMoney, cn } from "@/lib/utils";

interface ProductDetailClientProps {
  product: CatalogProduct;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const router = useRouter();
  const { addItem, openDrawer } = useCart();

  const [activeImageIndex, setActiveImageIndex] = useState(0);

  const colors = useMemo(
    () => Array.from(new Set(product.variants.map((v) => v.color))),
    [product.variants]
  );
  const sizes = useMemo(
    () => Array.from(new Set(product.variants.map((v) => v.size))),
    [product.variants]
  );

  const firstAvailable =
    product.variants.find((v) => v.is_active && v.stock_quantity > 0) ??
    product.variants[0];

  const [selectedColor, setSelectedColor] = useState<string>(
    firstAvailable?.color ?? colors[0] ?? ""
  );
  const [selectedSize, setSelectedSize] = useState<string>(
    firstAvailable?.size ?? sizes[0] ?? ""
  );
  const [quantity, setQuantity] = useState(1);
  const [submitting, setSubmitting] = useState<"cart" | "buy" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selectedVariant = useMemo(
    () =>
      product.variants.find(
        (v) => v.color === selectedColor && v.size === selectedSize
      ) ?? null,
    [product.variants, selectedColor, selectedSize]
  );

  const images = useMemo(() => {
    const variantImgs = selectedVariant?.images ?? [];
    if (variantImgs.length > 0) return variantImgs;
    if (product.images.length > 0) return product.images;
    return [
      {
        id: "fallback",
        cloudinary_url: "/images/banner-new-arrivals.jpg",
        alt_text: product.name,
        display_order: 0,
      },
    ];
  }, [selectedVariant, product.images, product.name]);

  const safeActiveImageIndex =
    activeImageIndex < images.length ? activeImageIndex : 0;

  const isAvailable =
    selectedVariant !== null &&
    selectedVariant.is_active &&
    selectedVariant.stock_quantity > 0;

  const maxQuantity = selectedVariant
    ? Math.min(selectedVariant.stock_quantity, 20)
    : 1;

  const hasDiscount =
    product.compare_at_price_paise !== null &&
    product.compare_at_price_paise > product.price_paise;

  async function handleAddToCart(buyNow = false) {
    if (!selectedVariant || !isAvailable) {
      setError("Please select an available size and color.");
      return;
    }

    setError(null);
    setSubmitting(buyNow ? "buy" : "cart");
    try {
      await addItem(selectedVariant.id, Math.min(quantity, maxQuantity));
      if (buyNow) {
        router.push("/checkout");
      } else {
        openDrawer();
      }
    } catch {
      setError("Unable to add this piece to your bag. Please try again.");
    } finally {
      setSubmitting(null);
    }
  }

  const activeImage = images[safeActiveImageIndex] ?? images[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
      {/* Gallery */}
      <div className="lg:col-span-6 space-y-3">
        <div className="relative aspect-[4/4.6] w-full overflow-hidden rounded-[8px] border border-border bg-ivory">
          <Image
            src={activeImage.cloudinary_url}
            alt={activeImage.alt_text || product.name}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover object-top"
          />
          {hasDiscount && (
            <span className="absolute top-3 left-3 rounded-[4px] bg-chocolate px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-cream-light">
              Sale
            </span>
          )}
        </div>

        {images.length > 1 && (
          <div className="grid grid-cols-5 gap-2.5">
            {images.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveImageIndex(idx)}
                className={cn(
                  "relative aspect-square overflow-hidden rounded-[6px] border bg-ivory",
                  idx === safeActiveImageIndex
                    ? "border-chocolate ring-1 ring-chocolate"
                    : "border-border hover:border-border-strong"
                )}
                aria-label={`View image ${idx + 1} of ${product.name}`}
              >
                <Image
                  src={img.cloudinary_url}
                  alt={img.alt_text || product.name}
                  fill
                  sizes="100px"
                  className="object-cover object-top"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Details */}
      <div className="lg:col-span-6 flex flex-col justify-center">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Zavia Casa
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-normal text-foreground">
          {product.name}
        </h1>

        <div className="mt-4 flex items-baseline gap-3">
          <span className="text-xl font-medium text-foreground">
            {formatMoney(product.price_paise, "INR")}
          </span>
          {hasDiscount && product.compare_at_price_paise !== null && (
            <span className="text-sm text-muted line-through">
              {formatMoney(product.compare_at_price_paise, "INR")}
            </span>
          )}
        </div>

        <p className="mt-5 text-sm leading-relaxed text-foreground/80">
          {product.description}
        </p>

        {/* Color Selector */}
        {colors.length > 0 && (
          <div className="mt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted mb-2">
              Color: <span className="text-foreground">{selectedColor}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {colors.map((color) => {
                const hasStockForColor = product.variants.some(
                  (v) => v.color === color && v.is_active && v.stock_quantity > 0
                );
                return (
                  <button
                    key={color}
                    type="button"
                    disabled={!hasStockForColor}
                    onClick={() => {
                      setSelectedColor(color);
                      setActiveImageIndex(0);
                      setQuantity(1);
                    }}
                    className={cn(
                      "rounded-[5px] border px-3.5 py-1.5 text-xs transition-colors",
                      selectedColor === color
                        ? "border-chocolate bg-ivory font-medium text-foreground"
                        : "border-border bg-cream-light text-foreground/85 hover:border-border-strong",
                      !hasStockForColor && "opacity-45 line-through cursor-not-allowed"
                    )}
                  >
                    {color}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Size Selector */}
        {sizes.length > 0 && (
          <div className="mt-5">
            <p className="text-xs font-medium uppercase tracking-wider text-muted mb-2">
              Size: <span className="text-foreground">{selectedSize}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              {sizes.map((size) => {
                const matchingVariant = product.variants.find(
                  (v) => v.color === selectedColor && v.size === size
                );
                const variantInStock =
                  matchingVariant !== undefined &&
                  matchingVariant.is_active &&
                  matchingVariant.stock_quantity > 0;

                return (
                  <button
                    key={size}
                    type="button"
                    disabled={!variantInStock}
                    onClick={() => {
                      setSelectedSize(size);
                      setActiveImageIndex(0);
                      setQuantity(1);
                    }}
                    className={cn(
                      "min-w-[46px] rounded-[5px] border px-3 py-1.5 text-xs transition-colors",
                      selectedSize === size
                        ? "border-chocolate bg-chocolate font-medium text-cream-light"
                        : "border-border bg-cream-light text-foreground hover:border-border-strong",
                      !variantInStock && "opacity-40 line-through cursor-not-allowed"
                    )}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Stock Status & Quantity */}
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <div className="inline-flex items-center rounded-[5px] border border-border-strong/70 bg-cream-light">
            <button
              type="button"
              disabled={!isAvailable || quantity <= 1}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              aria-label="Decrease quantity"
              className="p-2.5 text-foreground hover:text-chocolate disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="px-4 text-sm font-medium text-foreground">
              {quantity}
            </span>
            <button
              type="button"
              disabled={!isAvailable || quantity >= maxQuantity}
              onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
              aria-label="Increase quantity"
              className="p-2.5 text-foreground hover:text-chocolate disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <p className="text-xs text-muted">
            {!selectedVariant || !isAvailable
              ? "Currently out of stock"
              : selectedVariant.stock_quantity <= 5
                ? `Only ${selectedVariant.stock_quantity} left in stock`
                : "In stock & ready to ship"}
          </p>
        </div>

        {error && (
          <p className="mt-3 text-xs text-[#8A2C2C]" role="alert">
            {error}
          </p>
        )}

        {/* Actions */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={!isAvailable || submitting !== null}
            onClick={() => void handleAddToCart(false)}
            className="inline-flex items-center justify-center gap-2 rounded-[5px] bg-chocolate px-6 py-3 text-sm font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>
              {submitting === "cart"
                ? "Adding..."
                : isAvailable
                  ? "Add to Cart"
                  : "Unavailable"}
            </span>
          </button>

          <button
            type="button"
            disabled={!isAvailable || submitting !== null}
            onClick={() => void handleAddToCart(true)}
            className="inline-flex items-center justify-center gap-2 rounded-[5px] border border-chocolate bg-transparent px-6 py-3 text-sm font-medium text-chocolate hover:bg-ivory transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span>{submitting === "buy" ? "Redirecting..." : "Buy Now"}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-4 text-xs text-muted">
          Free shipping on orders over ₹999 • Easy 30-day returns
        </p>
      </div>
    </div>
  );
}
