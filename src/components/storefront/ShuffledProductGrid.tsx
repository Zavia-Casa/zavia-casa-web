"use client";

import { useEffect, useState } from "react";
import type { CatalogProduct } from "@/lib/catalog";
import { ProductCard } from "@/components/storefront/ProductCard";

function shuffleProducts(list: CatalogProduct[]): CatalogProduct[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function ShuffledProductGrid({
  products,
  limit = 10,
}: {
  products: CatalogProduct[];
  limit?: number;
}) {
  const [displayed, setDisplayed] = useState<CatalogProduct[]>(() =>
    products.slice(0, limit)
  );

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setDisplayed(shuffleProducts(products).slice(0, limit));
    });
    return () => window.cancelAnimationFrame(frame);
  }, [products, limit]);

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
      {displayed.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
