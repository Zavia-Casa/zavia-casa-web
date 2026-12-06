import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { queryActiveProducts } from "@/lib/catalog";
import { ProductCard } from "@/components/storefront/ProductCard";

export async function BestSellingSection() {
  let { items: products } = await queryActiveProducts({
    featuredOnly: true,
    sort: "featured",
    page: 1,
    pageSize: 4,
  });

  if (products.length === 0) {
    const fallbackResult = await queryActiveProducts({
      sort: "featured",
      page: 1,
      pageSize: 4,
    });
    products = fallbackResult.items;
  }

  if (products.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="best-selling-heading"
      className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-8 sm:pt-10"
    >
      <div className="mb-4 sm:mb-5 text-left">
        <h2
          id="best-selling-heading"
          className="font-serif text-[22px] sm:text-[26px] leading-[1.15] font-normal tracking-[-0.01em] text-foreground"
        >
          Best Selling Products
        </h2>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {products.slice(0, 4).map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      <div className="mt-6 sm:mt-8 flex justify-center">
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-6 py-2.5 text-[12.5px] sm:text-[13px] font-medium text-cream-light hover:bg-espresso transition-colors"
        >
          <span>View All Products</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}

