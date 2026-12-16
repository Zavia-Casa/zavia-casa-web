"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingBag, ArrowRight, MessageCircle } from "lucide-react";
import type { CatalogProduct } from "@/lib/catalog";
import { useCart } from "@/components/storefront/CartProvider";
import { formatMoney, cn } from "@/lib/utils";

interface ProductDetailClientProps {
  product: CatalogProduct;
}

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const router = useRouter();
  const { addItem, openDrawer, shippingConfig } = useCart();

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
    product.variants.find(
      (v) => v.is_active && v.stock_quantity > 0 && (v.images?.length ?? 0) > 0
    ) ??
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
    const variantImgs = (selectedVariant?.images ?? []).filter(
      (img) => !img.cloudinary_url.trim().startsWith("/images/")
    );
    if (variantImgs.length > 0) return variantImgs;
    return product.images.filter(
      (img) => !img.cloudinary_url.trim().startsWith("/images/")
    );
  }, [selectedVariant, product.images]);

  const safeActiveImageIndex =
    activeImageIndex < images.length ? activeImageIndex : 0;

  const isAvailable =
    selectedVariant !== null &&
    selectedVariant.is_active &&
    selectedVariant.stock_quantity > 0;

  const maxQuantity = selectedVariant
    ? Math.min(selectedVariant.stock_quantity, 20)
    : 1;

  const displayPricePaise =
    selectedVariant?.price_paise && selectedVariant.price_paise > 0
      ? selectedVariant.price_paise
      : product.price_paise;

  const displayCompareAtPaise =
    selectedVariant?.compare_at_price_paise !== undefined &&
    selectedVariant?.compare_at_price_paise !== null
      ? selectedVariant.compare_at_price_paise
      : product.compare_at_price_paise;

  const hasDiscount =
    displayCompareAtPaise !== null && displayCompareAtPaise > displayPricePaise;

  async function handleAddToCart(buyNow = false) {
    if (!selectedVariant || !isAvailable) {
      setError("Please select an available size and color.");
      return;
    }

    setError(null);

    const optimisticItem = {
      variantId: selectedVariant.id,
      productId: product.id,
      productName: product.name,
      productSlug: product.slug,
      size: selectedVariant.size,
      color: selectedVariant.color,
      sku: selectedVariant.sku,
      unitPricePaise: displayPricePaise,
      compareAtPricePaise: displayCompareAtPaise,
      imageUrl: galleryImages[0]?.cloudinary_url ?? product.images[0]?.cloudinary_url ?? null,
      stockQuantity: selectedVariant.stock_quantity,
    };

    if (!buyNow) {
      void addItem(
        selectedVariant.id,
        Math.min(quantity, maxQuantity),
        optimisticItem
      );
      openDrawer();
      return;
    }

    setSubmitting("buy");
    try {
      await addItem(
        selectedVariant.id,
        Math.min(quantity, maxQuantity),
        optimisticItem
      );
      router.push("/checkout");
    } catch {
      setError("Unable to add this piece to your bag. Please try again.");
    } finally {
      setSubmitting(null);
    }
  }

  const colorHexByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const v of product.variants) {
      if (v.color_hex && !map.has(v.color)) {
        map.set(v.color, v.color_hex);
      }
    }
    return map;
  }, [product.variants]);

  const activeImage = images[safeActiveImageIndex] ?? images[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
      {/* Gallery: Left vertical thumbnails on desktop, centered bottom thumbnails on mobile */}
      <div className="lg:col-span-6 flex flex-col-reverse md:flex-row gap-3">
        {images.length > 0 && (
          <div className="flex flex-row flex-wrap items-center justify-center gap-2.5 md:flex-col md:flex-nowrap md:items-stretch md:justify-start md:w-[78px] lg:w-[86px] md:shrink-0">
            {images.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveImageIndex(idx)}
                className={cn(
                  "relative h-16 w-16 sm:h-[72px] sm:w-[72px] md:h-auto md:w-full md:aspect-square shrink-0 overflow-hidden rounded-[6px] bg-ivory transition-all",
                  idx === safeActiveImageIndex
                    ? "ring-2 ring-chocolate ring-offset-1 ring-offset-background"
                    : "ring-1 ring-black/10 opacity-80 hover:opacity-100"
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

        <div className="relative flex-1 aspect-[4/4.6] w-full overflow-hidden rounded-[8px] bg-ivory">
          {activeImage ? (
            <Image
              src={activeImage.cloudinary_url}
              alt={activeImage.alt_text || product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-top"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-muted">
              No image available
            </div>
          )}
          {hasDiscount && (
            <span className="absolute top-3 left-3 rounded-[4px] bg-chocolate px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-cream-light">
              Sale
            </span>
          )}
        </div>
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
            {formatMoney(displayPricePaise, "INR")}
          </span>
          {hasDiscount && displayCompareAtPaise !== null && (
            <span className="text-sm text-muted line-through">
              {formatMoney(displayCompareAtPaise, "INR")}
            </span>
          )}
        </div>

        <p className="mt-5 text-sm leading-relaxed text-foreground/80">
          {product.description}
        </p>

        {/* Color Selector (Round Swatches) */}
        {colors.length > 0 && (
          <div className="mt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-muted mb-2.5">
              Color: <span className="text-foreground">{selectedColor}</span>
            </p>
            <div className="flex flex-wrap items-center gap-3">
              {colors.map((color) => {
                const hasStockForColor = product.variants.some(
                  (v) => v.color === color && v.is_active && v.stock_quantity > 0
                );
                const swatchHex = colorHexByName.get(color);
                const isSelected = selectedColor === color;

                return (
                  <button
                    key={color}
                    type="button"
                    disabled={!hasStockForColor}
                    title={color}
                    aria-label={`Select color ${color}${!hasStockForColor ? " (Out of stock)" : ""}`}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setSelectedColor(color);
                      const matchingCurrentSize = product.variants.find(
                        (v) =>
                          v.color === color &&
                          v.size === selectedSize &&
                          v.is_active &&
                          v.stock_quantity > 0
                      );
                      if (!matchingCurrentSize) {
                        const firstInStockForColor = product.variants.find(
                          (v) =>
                            v.color === color &&
                            v.is_active &&
                            v.stock_quantity > 0
                        );
                        if (firstInStockForColor) {
                          setSelectedSize(firstInStockForColor.size);
                        }
                      }
                      setActiveImageIndex(0);
                      setQuantity(1);
                    }}
                    className={cn(
                      "relative flex h-8 w-8 items-center justify-center rounded-full transition-all",
                      isSelected
                        ? "ring-2 ring-chocolate ring-offset-2 ring-offset-background scale-105"
                        : "ring-1 ring-black/20 hover:ring-chocolate/60",
                      !hasStockForColor && "opacity-40 cursor-not-allowed"
                    )}
                    style={
                      swatchHex ? { backgroundColor: swatchHex } : undefined
                    }
                  >
                    {!swatchHex && (
                      <span className="text-[10px] font-medium text-foreground">
                        {color.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    {!hasStockForColor && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center justify-center"
                      >
                        <span className="h-[1.5px] w-full -rotate-45 bg-foreground/70" />
                      </span>
                    )}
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
            className="inline-flex items-center justify-center gap-2 rounded-[5px] bg-[#1B6B46] px-6 py-3 text-sm font-medium text-cream-light hover:bg-[#145335] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
            <span>
              {submitting === "buy" ? "Redirecting..." : "Order on WhatsApp"}
            </span>
          </button>
        </div>

        {shippingConfig && (
          <p className="mt-4 text-xs text-muted">
            Free shipping on orders over{" "}
            {formatMoney(shippingConfig.freeShippingThresholdPaise, "INR")} •
            Easy 30-day returns
          </p>
        )}

        {product.features && product.features.length > 0 && (
          <div className="mt-7 border-t border-border pt-5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-muted mb-3">
              Product Features
            </h2>
            <dl className="divide-y divide-border/70 rounded-[6px] border border-border bg-cream-light">
              {product.features.map((feat) => (
                <div
                  key={feat.id}
                  className="grid grid-cols-12 gap-2 px-3.5 py-2.5 text-xs"
                >
                  <dt className="col-span-5 font-medium text-foreground">
                    {feat.feature_key}
                  </dt>
                  <dd className="col-span-7 text-muted">
                    {feat.feature_value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      {/* Fixed Bottom Purchase Bar (Mobile Only) */}
      <div
        role="region"
        aria-label="Quick purchase bar"
        className="fixed bottom-0 inset-x-0 z-40 lg:hidden bg-cream-light/95 backdrop-blur-md shadow-[0_-4px_20px_rgba(36,23,16,0.08)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto flex h-14 sm:h-[68px] max-w-[1320px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <span className="text-lg sm:text-xl font-semibold text-foreground">
                {formatMoney(displayPricePaise, "INR")}
              </span>
              {hasDiscount && displayCompareAtPaise !== null && (
                <span className="text-xs sm:text-sm text-muted line-through">
                  {formatMoney(displayCompareAtPaise, "INR")}
                </span>
              )}
            </div>
            {(selectedColor || selectedSize) && (
              <p className="truncate text-[11px] text-muted">
                {[selectedColor, selectedSize].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={!isAvailable || submitting !== null}
            onClick={() => void handleAddToCart(true)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[5px] bg-[#1B6B46] px-5 sm:px-7 py-2.5 sm:py-3 text-sm font-medium text-cream-light hover:bg-[#145335] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
            <span>
              {submitting === "buy"
                ? "Redirecting..."
                : isAvailable
                  ? "Order on WhatsApp"
                  : "Unavailable"}
            </span>
            {isAvailable && submitting !== "buy" && (
              <ArrowRight className="h-3.5 w-3.5 hidden sm:inline" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
