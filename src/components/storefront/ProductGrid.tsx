import type { CatalogProduct } from "@/lib/catalog";
import { ProductCard } from "@/components/storefront/ProductCard";
import { Reveal } from "@/components/ui/Reveal";

interface ProductGridProps {
  products: CatalogProduct[];
  emptyMessage?: string;
}

export function ProductGrid({
  products,
  emptyMessage = "No pieces found matching your selection.",
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="rounded-[8px] border border-border bg-cream-light px-6 py-14 text-center">
        <p className="font-serif text-xl text-foreground">{emptyMessage}</p>
        <p className="mt-2 text-sm text-muted">
          Try adjusting your filters or check back soon for new arrivals.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
      {products.map((product, index) => (
        <Reveal key={product.id} delay={(index % 4) * 90} className="h-full [&>*]:h-full">
          <ProductCard product={product} />
        </Reveal>
      ))}
    </div>
  );
}
