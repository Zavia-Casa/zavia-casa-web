"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart } from "lucide-react";
import type { CatalogProduct } from "@/lib/catalog";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";
import { formatMoney, cn } from "@/lib/utils";

interface ProductCardProps {
  product: CatalogProduct;
}

export function ProductCard({ product }: ProductCardProps) {
  const [wishlisted, setWishlisted] = useState(false);
  const hasDiscount =
    product.compare_at_price_paise !== null &&
    product.compare_at_price_paise > product.price_paise;

  const primaryImage = optimizeCloudinaryUrl(
    product.images[0]?.cloudinary_url,
    700
  );
  const altText = product.images[0]?.alt_text || product.name;

  return (
    <article className="group flex flex-col overflow-hidden rounded-[8px] border border-border bg-cream-light transition-colors hover:border-border-strong">
      <div className="relative aspect-[4/4.6] w-full overflow-hidden bg-ivory">
        <Link
          href={`/products/${product.slug}`}
          className="relative block h-full w-full"
          aria-label={`View ${product.name}`}
        >
          {primaryImage ? (
            <Image
              src={primaryImage}
              alt={altText}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center px-4 text-center text-xs text-muted">
              No image available
            </div>
          )}
        </Link>

        {hasDiscount && (
          <span className="absolute top-2.5 left-2.5 rounded-[4px] bg-chocolate px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-cream-light">
            Sale
          </span>
        )}

        <button
          type="button"
          onClick={() => setWishlisted((prev) => !prev)}
          aria-label={
            wishlisted
              ? `Remove ${product.name} from wishlist`
              : `Save ${product.name} to wishlist`
          }
          aria-pressed={wishlisted}
          className="absolute top-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-border/80 bg-cream-light/90 text-foreground transition-colors hover:border-chocolate hover:text-chocolate"
        >
          <Heart
            className={cn(
              "h-4 w-4 transition-colors",
              wishlisted ? "fill-chocolate text-chocolate" : "text-foreground/80"
            )}
            strokeWidth={1.6}
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-3 sm:p-4 bg-cream-light">
        <div>
          <Link
            href={`/products/${product.slug}`}
            className="font-serif text-[16px] sm:text-[17px] leading-snug text-foreground hover:text-chocolate transition-colors line-clamp-2"
          >
            {product.name}
          </Link>
        </div>

        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-[13.5px] sm:text-[14px] font-medium text-foreground">
            {formatMoney(product.price_paise, "INR")}
          </span>
          {hasDiscount && product.compare_at_price_paise !== null && (
            <span className="text-[12px] text-muted line-through">
              {formatMoney(product.compare_at_price_paise, "INR")}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
