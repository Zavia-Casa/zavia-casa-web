import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { queryActiveProducts } from "@/lib/catalog";
import { ShuffledProductGrid } from "@/components/storefront/ShuffledProductGrid";

export async function AllProductsSection() {
  const { items: products } = await queryActiveProducts({
    sort: "newest",
    page: 1,
    pageSize: 48,
  });

  if (products.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="all-products-heading"
      className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-8 sm:pt-11 pb-8 sm:pb-10"
    >
      <div className="mb-4 sm:mb-6 text-left">
        <h2
          id="all-products-heading"
          className="font-serif text-[22px] sm:text-[26px] leading-[1.15] font-normal tracking-[-0.01em] text-foreground"
        >
          All Products
        </h2>
      </div>

      <ShuffledProductGrid products={products} limit={10} />

      <div className="mt-6 sm:mt-8 flex justify-center">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-6 py-2.5 text-[12.5px] sm:text-[13px] font-medium text-cream-light hover:bg-espresso transition-colors"
        >
          <span>View All</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}
