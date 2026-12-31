"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  MessageCircle,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
  Truck,
} from "lucide-react";
import type { CatalogProduct } from "@/lib/catalog";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";
import type { SizeChartData } from "@/lib/size-chart";
import { useCart } from "@/components/storefront/CartProvider";
import { cn, formatMoney } from "@/lib/utils";

const SizeChartModal = dynamic(
  () =>
    import("@/components/storefront/SizeChartModal").then(
      (m) => m.SizeChartModal
    ),
  { ssr: false }
);

interface ProductDetailClientProps {
  product: CatalogProduct;
  whatsappNumber?: string | null;
  whatsappStoreNote?: string | null;
  sizeChart?: SizeChartData | null;
}

export function ProductDetailClient({
  product,
  sizeChart,
}: ProductDetailClientProps) {
  const router = useRouter();
  const { items, addItem, updateQuantity, openDrawer, shippingConfig } =
    useCart();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [sizeChartOpen, setSizeChartOpen] = useState(false);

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
  const [draftQuantity, setDraftQuantity] = useState(1);
  const [submitting, setSubmitting] = useState<"cart" | "buy" | "sync" | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);

  const selectedVariant = useMemo(
    () =>
      product.variants.find(
        (v) => v.color === selectedColor && v.size === selectedSize
      ) ?? null,
    [product.variants, selectedColor, selectedSize]
  );

  const cartItem = useMemo(
    () =>
      selectedVariant
        ? items.find((item) => item.variantId === selectedVariant.id)
        : undefined,
    [items, selectedVariant]
  );
  const cartQuantity = cartItem?.quantity ?? 0;
  const isInCart = cartQuantity > 0;

  const images = useMemo(() => {
    const commonImgs = (product.commonImages ?? product.images).filter(
      (img) => !img.cloudinary_url.trim().startsWith("/images/")
    );
    const directVariantImgs = (selectedVariant?.images ?? []).filter(
      (img) => !img.cloudinary_url.trim().startsWith("/images/")
    );
    const colorFallbackVariantImgs =
      directVariantImgs.length > 0
        ? directVariantImgs
        : (
            product.variants.find(
              (v) =>
                v.color === selectedColor &&
                (v.images ?? []).some(
                  (img) => !img.cloudinary_url.trim().startsWith("/images/")
                )
            )?.images ?? []
          ).filter((img) => !img.cloudinary_url.trim().startsWith("/images/"));

    const seenUrls = new Set<string>();
    const combined: typeof commonImgs = [];
    for (const img of [...colorFallbackVariantImgs, ...commonImgs]) {
      const url = img.cloudinary_url.trim();
      if (!url || seenUrls.has(url)) continue;
      seenUrls.add(url);
      combined.push(img);
    }

    return combined;
  }, [
    selectedVariant,
    selectedColor,
    product.variants,
    product.commonImages,
    product.images,
  ]);

  const safeActiveImageIndex =
    activeImageIndex < images.length ? activeImageIndex : 0;

  const isAvailable =
    selectedVariant !== null &&
    selectedVariant.is_active &&
    selectedVariant.stock_quantity > 0;

  const maxQuantity = selectedVariant
    ? Math.min(selectedVariant.stock_quantity, 20)
    : 1;

  // Always show the exact cart quantity when the variant is already in the cart
  const displayedQuantity = isInCart
    ? cartQuantity
    : Math.min(draftQuantity, maxQuantity);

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
  const discountPercent =
    hasDiscount && displayCompareAtPaise
      ? Math.round(
          ((displayCompareAtPaise - displayPricePaise) /
            displayCompareAtPaise) *
            100
        )
      : 0;

  async function handleStepQuantity(delta: number) {
    if (!selectedVariant || !isAvailable || submitting !== null) return;
    setError(null);

    if (isInCart) {
      const nextQty = cartQuantity + delta;
      if (nextQty > maxQuantity) return;

      setSubmitting("sync");
      try {
        await updateQuantity(selectedVariant.id, nextQty);
        if (nextQty <= 0) {
          setDraftQuantity(1);
        }
      } catch {
        setError("Unable to update bag quantity. Please try again.");
      } finally {
        setSubmitting(null);
      }
      return;
    }

    setDraftQuantity((prev) =>
      Math.max(1, Math.min(maxQuantity, prev + delta))
    );
  }

  async function handleAddToCart() {
    if (!selectedVariant || !isAvailable) {
      setError("Please select an available size and color.");
      return;
    }

    setError(null);

    // If this variant is already in the cart, just open the cart drawer
    if (isInCart) {
      openDrawer();
      return;
    }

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
      imageUrl:
        images[0]?.cloudinary_url ??
        product.images[0]?.cloudinary_url ??
        null,
      stockQuantity: selectedVariant.stock_quantity,
    };

    void addItem(
      selectedVariant.id,
      Math.min(draftQuantity, maxQuantity),
      optimisticItem
    );
    openDrawer();
  }

  function handleDirectWhatsAppOrder() {
    if (!selectedVariant || !isAvailable) {
      setError("Please select an available size and color.");
      return;
    }

    setError(null);
    setSubmitting("buy");

    if (!isInCart) {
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
        imageUrl:
          images[0]?.cloudinary_url ??
          product.images[0]?.cloudinary_url ??
          null,
        stockQuantity: selectedVariant.stock_quantity,
      };

      void addItem(
        selectedVariant.id,
        Math.min(draftQuantity, maxQuantity),
        optimisticItem
      );
    }

    router.push("/checkout");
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

  const colorThumbnailByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const v of product.variants) {
      if (map.has(v.color)) continue;
      const validImg = (v.images ?? []).find((img) => {
        const u = img.cloudinary_url.trim();
        return u.length > 0 && !u.startsWith("/images/");
      });
      if (validImg) {
        map.set(
          v.color,
          optimizeCloudinaryUrl(validImg.cloudinary_url, 200) ??
            validImg.cloudinary_url
        );
      }
    }
    return map;
  }, [product.variants]);

  const activeImage = images[safeActiveImageIndex] ?? images[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
      {/* Gallery: Left vertical thumbnails on desktop, centered bottom thumbnails on mobile */}
      <div className="lg:col-span-6 flex flex-col-reverse md:flex-row gap-3 lg:sticky lg:top-24">
        {images.length > 0 && (
          <div className="flex flex-row flex-wrap items-center justify-center gap-2.5 md:flex-col md:flex-nowrap md:items-stretch md:justify-start md:w-[78px] lg:w-[86px] md:shrink-0">
            {images.map((img, idx) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveImageIndex(idx)}
                className={cn(
                  "relative h-16 w-16 sm:h-[72px] sm:w-[72px] md:h-auto md:w-full md:aspect-square shrink-0 overflow-hidden rounded-[8px] bg-ivory transition-all cursor-pointer",
                  idx === safeActiveImageIndex
                    ? "ring-2 ring-chocolate ring-offset-2 ring-offset-background"
                    : "ring-1 ring-taupe/35 opacity-75 hover:opacity-100"
                )}
                aria-label={`View image ${idx + 1} of ${product.name}`}
              >
                <Image
                  src={
                    optimizeCloudinaryUrl(img.cloudinary_url, 200) ??
                    img.cloudinary_url
                  }
                  alt={img.alt_text || product.name}
                  fill
                  sizes="100px"
                  className="object-cover object-top"
                />
              </button>
            ))}
          </div>
        )}

        <div className="relative flex-1 aspect-[4/4.6] w-full overflow-hidden rounded-[12px] bg-ivory ring-1 ring-taupe/25">
          {activeImage ? (
            <Image
              src={
                optimizeCloudinaryUrl(activeImage.cloudinary_url, 1200) ??
                activeImage.cloudinary_url
              }
              alt={activeImage.alt_text || product.name}
              fill
              priority
              fetchPriority="high"
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover object-top"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-sm text-muted">
              No image available
            </div>
          )}
          {hasDiscount && (
            <span className="absolute top-3.5 left-3.5 rounded-full bg-chocolate px-3 py-1 text-[10.5px] font-medium uppercase tracking-wider text-cream-light shadow-xs">
              {discountPercent > 0 ? `Save ${discountPercent}%` : "Sale"}
            </span>
          )}
        </div>
      </div>

      {/* Details */}
      <div className="lg:col-span-6 flex flex-col justify-start space-y-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] uppercase tracking-[0.22em] text-muted">
              Zavia Casa
            </p>
            {product.product_code && (
              <span className="inline-flex items-center rounded-[5px] bg-ivory px-2.5 py-0.5 text-[11px] font-medium tracking-[0.06em] text-chocolate ring-1 ring-taupe/35">
                Code: {product.product_code}
              </span>
            )}
          </div>
          <h1 className="mt-1.5 font-serif text-[28px] sm:text-[36px] lg:text-[40px] leading-[1.12] font-normal text-foreground">
            {product.name}
          </h1>

          <div className="mt-3.5 flex flex-wrap items-baseline gap-2.5">
            <span className="text-2xl font-semibold text-foreground">
              {formatMoney(displayPricePaise, "INR")}
            </span>
            {hasDiscount && displayCompareAtPaise !== null && (
              <>
                <span className="text-sm text-muted line-through">
                  {formatMoney(displayCompareAtPaise, "INR")}
                </span>
                {discountPercent > 0 && (
                  <span className="rounded-full bg-ivory px-2.5 py-0.5 text-[11px] font-medium text-chocolate">
                    {discountPercent}% off
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        <div className="h-px w-full bg-sand/80" />

        <p className="text-[14px] leading-relaxed text-foreground/80">
          {product.description}
        </p>

        {/* Color Selector (One Variant Image Per Color) */}
        {colors.length > 0 && (
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted mb-2.5">
              Color: <span className="text-foreground">{selectedColor}</span>
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {colors.map((color) => {
                const hasStockForColor = product.variants.some(
                  (v) => v.color === color && v.is_active && v.stock_quantity > 0
                );
                const colorThumb = colorThumbnailByName.get(color);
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
                      setDraftQuantity(1);
                    }}
                    className={cn(
                      "relative h-16 w-[52px] sm:h-[72px] sm:w-[58px] overflow-hidden rounded-[8px] bg-ivory transition-all cursor-pointer shrink-0 flex items-center justify-center",
                      isSelected
                        ? "ring-2 ring-chocolate ring-offset-2 ring-offset-background"
                        : "ring-1 ring-taupe/40 hover:ring-chocolate/70",
                      !hasStockForColor && "opacity-45 cursor-not-allowed"
                    )}
                    style={
                      !colorThumb && swatchHex
                        ? { backgroundColor: swatchHex }
                        : undefined
                    }
                  >
                    {colorThumb ? (
                      <Image
                        src={colorThumb}
                        alt={color}
                        fill
                        sizes="64px"
                        className="object-cover object-top"
                      />
                    ) : (
                      !swatchHex && (
                        <span className="px-1 text-[10px] font-medium text-foreground truncate">
                          {color.slice(0, 3).toUpperCase()}
                        </span>
                      )
                    )}
                    {!hasStockForColor && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center justify-center bg-cream-light/30"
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
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted">
                Size: <span className="text-foreground">{selectedSize}</span>
              </p>
              {sizeChart && (
                <button
                  type="button"
                  onClick={() => setSizeChartOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-ivory px-3 py-1 text-[11px] font-medium text-chocolate ring-1 ring-taupe/35 hover:bg-beige/70 hover:text-espresso transition-colors cursor-pointer"
                >
                  <Ruler className="h-3.5 w-3.5" />
                  <span>Size Chart</span>
                </button>
              )}
            </div>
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
                      setDraftQuantity(1);
                    }}
                    className={cn(
                      "min-w-[48px] rounded-[7px] px-3.5 py-2 text-xs font-medium transition-all cursor-pointer",
                      selectedSize === size
                        ? "bg-chocolate text-cream-light ring-1 ring-chocolate shadow-2xs"
                        : "bg-cream-light text-foreground ring-1 ring-taupe/40 hover:ring-chocolate",
                      !variantInStock &&
                        "opacity-40 line-through cursor-not-allowed"
                    )}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quantity & Added-to-Cart Synced Card */}
        <div className="rounded-[10px] bg-ivory/75 p-4 ring-1 ring-taupe/25 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              Quantity
            </span>

            <span className="inline-flex items-center gap-1.5 text-xs">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  !selectedVariant || !isAvailable
                    ? "bg-[#8A2C2C]"
                    : selectedVariant.stock_quantity <= 5
                      ? "bg-[#B59963]"
                      : "bg-[#1B6B46]"
                )}
              />
              <span className="text-foreground/80">
                {!selectedVariant || !isAvailable
                  ? "Currently out of stock"
                  : selectedVariant.stock_quantity <= 5
                    ? `Only ${selectedVariant.stock_quantity} left`
                    : "In stock & ready to ship"}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center rounded-full bg-white p-1 ring-1 ring-taupe/35 shadow-2xs">
              <button
                type="button"
                disabled={
                  !isAvailable ||
                  submitting !== null ||
                  (!isInCart && displayedQuantity <= 1)
                }
                onClick={() => void handleStepQuantity(-1)}
                aria-label="Decrease quantity"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-foreground hover:bg-ivory hover:text-chocolate transition-colors disabled:opacity-35 cursor-pointer"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span
                aria-live="polite"
                className="min-w-[38px] px-2 text-center text-sm font-semibold tabular-nums text-foreground"
              >
                {displayedQuantity}
              </span>
              <button
                type="button"
                disabled={
                  !isAvailable ||
                  submitting !== null ||
                  displayedQuantity >= maxQuantity
                }
                onClick={() => void handleStepQuantity(1)}
                aria-label="Increase quantity"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full text-foreground hover:bg-ivory hover:text-chocolate transition-colors disabled:opacity-35 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            {isInCart ? (
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1B6B46]/12 px-3 py-1 text-xs font-medium text-[#1B6B46] ring-1 ring-[#1B6B46]/25">
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>
                    {submitting === "sync"
                      ? "Updating..."
                      : `${cartQuantity} in your bag`}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={openDrawer}
                  className="text-xs font-medium text-chocolate underline underline-offset-4 hover:text-espresso cursor-pointer"
                >
                  View Bag
                </button>
              </div>
            ) : (
              <span className="text-xs text-muted">
                Subtotal:{" "}
                <strong className="font-semibold text-foreground">
                  {formatMoney(displayPricePaise * displayedQuantity, "INR")}
                </strong>
              </span>
            )}
          </div>
        </div>

        {error && (
          <p className="text-xs text-[#8A2C2C]" role="alert">
            {error}
          </p>
        )}

        {/* Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <button
            type="button"
            disabled={!isAvailable || submitting === "cart"}
            onClick={() => void handleAddToCart()}
            className="inline-flex items-center justify-center gap-2 rounded-[7px] bg-chocolate px-6 py-3.5 text-sm font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isInCart ? (
              <Check className="h-4 w-4" strokeWidth={2} />
            ) : (
              <ShoppingBag className="h-4 w-4" />
            )}
            <span>
              {submitting === "cart"
                ? "Adding..."
                : !isAvailable
                  ? "Unavailable"
                  : isInCart
                    ? `In Bag (${cartQuantity}) · View`
                    : "Add to Cart"}
            </span>
          </button>

          <button
            type="button"
            disabled={!isAvailable || submitting !== null}
            onClick={handleDirectWhatsAppOrder}
            className="inline-flex items-center justify-center gap-2 rounded-[7px] bg-[#1B6B46] px-6 py-3.5 text-sm font-medium text-cream-light hover:bg-[#145335] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
            <span>
              {submitting === "buy" ? "Redirecting..." : "Order on WhatsApp"}
            </span>
          </button>
        </div>

        {shippingConfig && (
          <div className="flex items-center gap-2.5 rounded-[8px] bg-ivory/55 px-3.5 py-2.5 text-xs text-muted">
            <Truck className="h-4 w-4 shrink-0 text-chocolate" />
            <span>
              Complimentary shipping on orders over{" "}
              <strong className="font-medium text-foreground">
                {formatMoney(shippingConfig.freeShippingThresholdPaise, "INR")}
              </strong>
            </span>
          </div>
        )}

        {product.features && product.features.length > 0 && (
          <div className="pt-2">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted mb-3">
              Product Features
            </h2>
            <dl className="rounded-[10px] bg-ivory/55 ring-1 ring-taupe/25 overflow-hidden">
              {product.features.map((feat, idx) => (
                <div
                  key={feat.id}
                  className={cn(
                    "grid grid-cols-12 gap-2 px-4 py-2.5 text-xs",
                    idx % 2 === 1 && "bg-white/60"
                  )}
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
            <p className="truncate text-[11px] text-muted">
              {[selectedColor, selectedSize].filter(Boolean).join(" · ")}
              {isInCart ? ` · ${cartQuantity} in bag` : ""}
            </p>
          </div>

          <button
            type="button"
            disabled={!isAvailable || submitting !== null}
            onClick={handleDirectWhatsAppOrder}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[7px] bg-[#1B6B46] px-5 sm:px-7 py-2.5 sm:py-3 text-sm font-medium text-cream-light hover:bg-[#145335] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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

      {sizeChart && (
        <SizeChartModal
          open={sizeChartOpen}
          onClose={() => setSizeChartOpen(false)}
          sizeChart={sizeChart}
          productName={product.name}
          selectedSize={selectedSize}
          availableSizes={sizes}
          onSelectSize={(size) => {
            setSelectedSize(size);
            setActiveImageIndex(0);
            setDraftQuantity(1);
          }}
        />
      )}
    </div>
  );
}
