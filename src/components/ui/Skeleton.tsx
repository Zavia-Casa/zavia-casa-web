import { cn } from "@/lib/utils";

interface SkeletonProps {
  className?: string;
}

/** Shimmering placeholder block. Size it with Tailwind classes. */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("zc-skeleton rounded-[6px]", className)}
    />
  );
}

/** Screen-reader announcement for loading states. */
export function LoadingLabel({ label = "Loading" }: { label?: string }) {
  return (
    <span role="status" className="sr-only">
      {label}…
    </span>
  );
}

/** Placeholder matching ProductCard's exact layout. */
export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-[8px] bg-cream-light">
      <Skeleton className="aspect-[4/4.6] w-full rounded-none" />
      <div className="space-y-2 p-3 sm:p-4">
        <Skeleton className="h-4 w-4/5" />
        <div className="flex items-center gap-2 pt-0.5">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="h-3 w-12" />
        </div>
      </div>
    </div>
  );
}

/** Grid of product card placeholders matching ProductGrid. */
export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <ProductCardSkeleton key={i} />
      ))}
    </div>
  );
}

/** 1. Homepage Hero Section skeleton matching HeroCarousel dimensions. */
export function HeroSectionSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-[1320px] px-0 sm:px-6 lg:px-8 pt-0 sm:pt-4"
    >
      <div className="relative overflow-hidden rounded-none sm:rounded-[8px] bg-[#EFE7DD] min-h-[300px] sm:min-h-[380px] lg:min-h-[430px] flex items-center">
        <div className="relative z-10 w-full px-5 py-10 sm:px-10 lg:px-14 max-w-[75%] sm:max-w-lg lg:max-w-xl space-y-4">
          <div className="space-y-2.5">
            <Skeleton className="h-8 sm:h-11 lg:h-12 w-3/4" />
            <Skeleton className="h-8 sm:h-11 lg:h-12 w-2/3" />
          </div>
          <div className="space-y-2 pt-1">
            <Skeleton className="h-3.5 sm:h-4 w-5/6 max-w-[320px]" />
            <Skeleton className="h-3.5 sm:h-4 w-2/3 max-w-[240px]" />
          </div>
          <div className="pt-2 sm:pt-3">
            <Skeleton className="h-10 sm:h-11 w-40 sm:w-44 rounded-[5px]" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** 2. Homepage Category Section skeleton matching CategorySection. */
export function CategorySectionSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8"
    >
      <div className="mb-3.5 sm:mb-4">
        <Skeleton className="h-7 sm:h-8 w-44 sm:w-52" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex flex-col overflow-hidden rounded-[8px]">
            <Skeleton className="aspect-[1/1.05] w-full rounded-none" />
            <div className="flex justify-center px-2 py-3">
              <Skeleton className="h-3.5 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 3. Homepage New Arrivals skeleton matching NewArrivalsBanner (left promo + 4 cards). */
export function NewArrivalsSectionSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-3 rounded-[8px] bg-[#EFE7DD] min-h-[210px] lg:min-h-full flex items-center px-6 py-8 sm:px-8 lg:px-7">
          <div className="w-full space-y-3">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-4/5" />
            <div className="pt-2">
              <Skeleton className="h-10 w-32 rounded-[5px]" />
            </div>
          </div>
        </div>
        <div className="lg:col-span-9 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** 4. Homepage Best Selling skeleton matching BestSellingSection. */
export function BestSellingSectionSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-8 sm:pt-10"
    >
      <div className="mb-4 sm:mb-5">
        <Skeleton className="h-7 sm:h-8 w-52" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
      <div className="mt-6 sm:mt-8 flex justify-center">
        <Skeleton className="h-10 w-44 rounded-[5px]" />
      </div>
    </div>
  );
}

/** 5. Homepage Dual Promo Banners skeleton matching DualPromoBanners. */
export function DualPromoBannersSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-4 sm:pt-5"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="rounded-[8px] bg-[#EFE7DD] min-h-[210px] sm:min-h-[250px] flex items-center px-6 py-8 sm:px-10"
          >
            <div className="w-full max-w-xs space-y-3">
              <Skeleton className="h-4 w-24 rounded-full" />
              <Skeleton className="h-8 w-3/4" />
              <Skeleton className="h-3.5 w-5/6" />
              <div className="pt-2">
                <Skeleton className="h-10 w-36 rounded-[5px]" />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 6. Homepage All Products skeleton matching AllProductsSection. */
export function AllProductsSectionSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-8 sm:pt-11 pb-8 sm:pb-10"
    >
      <div className="mb-4 sm:mb-6">
        <Skeleton className="h-7 sm:h-8 w-36" />
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {Array.from({ length: 10 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
      <div className="mt-6 sm:mt-8 flex justify-center">
        <Skeleton className="h-10 w-32 rounded-[5px]" />
      </div>
    </div>
  );
}

/** Full Home Page loading skeleton combining all homepage sections. */
export function HomePageSkeleton() {
  return (
    <div>
      <LoadingLabel label="Loading Zavia Casa" />
      <HeroSectionSkeleton />
      <CategorySectionSkeleton />
      <NewArrivalsSectionSkeleton />
      <BestSellingSectionSkeleton />
      <DualPromoBannersSkeleton />
      <AllProductsSectionSkeleton />
    </div>
  );
}

/** Generic page heading placeholder (title + subtitle). */
export function PageHeaderSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-3 w-28" />
      <Skeleton className="h-9 w-64 max-w-full" />
      <Skeleton className="h-4 w-96 max-w-full" />
    </div>
  );
}

/** Shop All page skeleton matching ShopCatalogClient (top banner + left filter sidebar + 4-col grid). */
export function ShopCatalogSkeleton() {
  return (
    <div className="space-y-6">
      <LoadingLabel label="Loading shop catalog" />

      {/* Top Banner */}
      <div className="rounded-[8px] bg-[#EFE7DD] h-[140px] sm:h-[180px] flex flex-col items-center justify-center px-6 space-y-2.5">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="h-8 sm:h-10 w-48 sm:w-64" />
        <Skeleton className="h-3.5 w-64 sm:w-80 max-w-full" />
      </div>

      {/* Mobile Filter Bar */}
      <div className="flex lg:hidden items-center justify-between gap-3">
        <Skeleton className="h-9 w-28 rounded-[6px]" />
        <Skeleton className="h-4 w-24" />
      </div>

      {/* Sidebar + Grid */}
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8 items-start">
        {/* Desktop Left Sticky Filter Sidebar */}
        <aside className="hidden lg:block w-[250px] shrink-0 rounded-[8px] bg-ivory p-5 space-y-6">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-3.5 w-14" />
          </div>

          {/* Categories */}
          <div className="space-y-2.5">
            <Skeleton className="h-3 w-24" />
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-7 w-full rounded-[5px]" />
            ))}
          </div>

          {/* Sort By */}
          <div className="space-y-2">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-9 w-full rounded-[5px]" />
          </div>

          {/* Highlights */}
          <div className="space-y-2.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-5 w-32" />
          </div>

          {/* Price Range */}
          <div className="space-y-2">
            <Skeleton className="h-3 w-24" />
            <div className="grid grid-cols-2 gap-2">
              <Skeleton className="h-9 w-full rounded-[5px]" />
              <Skeleton className="h-9 w-full rounded-[5px]" />
            </div>
          </div>

          {/* Size Grid */}
          <div className="space-y-2">
            <Skeleton className="h-3 w-12" />
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-full rounded-[5px]" />
              ))}
            </div>
          </div>
        </aside>

        {/* Right Product Grid */}
        <div className="flex-1 min-w-0 w-full space-y-4">
          <div className="hidden lg:flex items-center justify-between">
            <Skeleton className="h-4 w-32" />
          </div>
          <ProductGridSkeleton count={8} />
        </div>
      </div>
    </div>
  );
}

/** Search / general catalog skeleton. */
export function CatalogSkeleton({ withHeader = true }: { withHeader?: boolean }) {
  return (
    <div>
      <LoadingLabel label="Loading products" />
      {withHeader && (
        <div className="pb-6">
          <PageHeaderSkeleton />
        </div>
      )}
      <div className={withHeader ? "pt-6" : "pt-4"}>
        <ProductGridSkeleton />
      </div>
    </div>
  );
}

/** Collections listing: 2-column banner cards. */
export function CollectionsSkeleton() {
  return (
    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
      <LoadingLabel label="Loading collections" />
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="flex flex-col overflow-hidden rounded-[8px]">
          <Skeleton className="aspect-[16/10] w-full rounded-none" />
          <div className="space-y-2.5 p-5 sm:p-6">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-3/4" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Single collection: hero banner + product grid. */
export function CollectionDetailSkeleton() {
  return (
    <div>
      <LoadingLabel label="Loading collection" />
      <Skeleton className="h-[200px] sm:h-[250px] w-full rounded-[8px] mb-8 sm:mb-10" />
      <ProductGridSkeleton />
    </div>
  );
}

/** Product detail skeleton matching ProductDetailClient (left vertical thumbs on desktop, centered bottom thumbs on mobile, round color swatches, 2 buttons, features, related products). */
export function ProductDetailSkeleton() {
  return (
    <div>
      <LoadingLabel label="Loading product" />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Gallery */}
        <div className="lg:col-span-6 flex flex-col-reverse md:flex-row gap-3">
          <div className="flex flex-row flex-wrap items-center justify-center gap-2.5 md:flex-col md:flex-nowrap md:items-stretch md:justify-start md:w-[78px] lg:w-[86px] md:shrink-0">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton
                key={i}
                className="h-16 w-16 sm:h-[72px] sm:w-[72px] md:h-auto md:w-full md:aspect-square shrink-0 rounded-[6px]"
              />
            ))}
          </div>
          <Skeleton className="flex-1 aspect-[4/4.6] w-full rounded-[8px]" />
        </div>

        {/* Details */}
        <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
          <div className="space-y-2.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9 sm:h-10 w-4/5" />
          </div>

          <div className="flex items-baseline gap-3">
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-4 w-16" />
          </div>

          <div className="space-y-2">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-11/12" />
            <Skeleton className="h-3.5 w-2/3" />
          </div>

          {/* Round Color Swatches */}
          <div className="space-y-2.5 pt-1">
            <Skeleton className="h-3 w-28" />
            <div className="flex items-center gap-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-8 rounded-full" />
              ))}
            </div>
          </div>

          {/* Sizes */}
          <div className="space-y-2.5">
            <Skeleton className="h-3 w-20" />
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-12 rounded-[5px]" />
              ))}
            </div>
          </div>

          {/* Quantity + Stock */}
          <div className="flex items-center gap-4 pt-1">
            <Skeleton className="h-10 w-28 rounded-[5px]" />
            <Skeleton className="h-3.5 w-36" />
          </div>

          {/* Add to Cart + Buy Now */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <Skeleton className="h-11 w-full rounded-[5px]" />
            <Skeleton className="h-11 w-full rounded-[5px]" />
          </div>

          {/* Features */}
          <div className="pt-4 space-y-2.5">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-24 w-full rounded-[6px]" />
          </div>
        </div>
      </div>

      {/* Related Products */}
      <div className="mt-8 pt-5 sm:mt-14 sm:pt-10 space-y-5">
        <div className="flex items-end justify-between">
          <div className="space-y-2">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-8 w-48" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <ProductCardSkeleton key={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Checkout page skeleton matching CheckoutForm (shipping form + order summary). */
export function CheckoutSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <LoadingLabel label="Loading checkout" />

      <div className="lg:col-span-7 space-y-6">
        <div className="rounded-[8px] bg-ivory/60 p-5 sm:p-6 space-y-4">
          <Skeleton className="h-5 w-40" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Skeleton className="h-10 w-full rounded-[5px]" />
            <Skeleton className="h-10 w-full rounded-[5px]" />
          </div>
          <Skeleton className="h-10 w-full rounded-[5px]" />
        </div>

        <div className="rounded-[8px] bg-ivory/60 p-5 sm:p-6 space-y-4">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-10 w-full rounded-[5px]" />
          <Skeleton className="h-10 w-full rounded-[5px]" />
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-10 w-full rounded-[5px]" />
            <Skeleton className="h-10 w-full rounded-[5px]" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Skeleton className="h-10 w-full rounded-[5px]" />
            <Skeleton className="h-10 w-full rounded-[5px]" />
          </div>
        </div>
      </div>

      <div className="lg:col-span-5">
        <div className="rounded-[8px] bg-ivory/60 p-5 sm:p-6 space-y-4">
          <Skeleton className="h-5 w-32" />
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="h-16 w-14 shrink-0 rounded-[6px]" />
              <div className="flex-1 space-y-2 py-1">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
          <div className="space-y-2.5 pt-3">
            <div className="flex justify-between">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-3.5 w-16" />
            </div>
            <div className="flex justify-between">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-3.5 w-14" />
            </div>
            <div className="flex justify-between pt-2">
              <Skeleton className="h-5 w-16" />
              <Skeleton className="h-5 w-20" />
            </div>
          </div>
          <Skeleton className="h-12 w-full rounded-[5px]" />
        </div>
      </div>
    </div>
  );
}

/** Account dashboard skeleton matching /account (profile card + orders list). */
export function AccountSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      <LoadingLabel label="Loading account" />
      <div className="lg:col-span-4 rounded-[8px] bg-ivory/60 p-5 space-y-3 h-fit">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-9 w-28 rounded-[5px] mt-2" />
      </div>
      <div className="lg:col-span-8 space-y-4">
        <Skeleton className="h-6 w-36" />
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="rounded-[8px] bg-ivory/60 p-4 flex items-center justify-between gap-4"
          >
            <div className="space-y-2">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-28" />
            </div>
            <div className="space-y-2 text-right">
              <Skeleton className="h-4 w-20 ml-auto" />
              <Skeleton className="h-5 w-24 rounded-full ml-auto" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Order detail page skeleton matching /account/orders/[id]. */
export function OrderDetailSkeleton() {
  return (
    <div className="space-y-6">
      <LoadingLabel label="Loading order details" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-8 w-52" />
        </div>
        <Skeleton className="h-7 w-28 rounded-full" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="rounded-[8px] bg-ivory/60 p-4 flex items-center justify-between gap-4"
            >
              <div className="space-y-2">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>
        <div className="lg:col-span-4 rounded-[8px] bg-ivory/60 p-5 space-y-3">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-4/5" />
          <Skeleton className="h-5 w-24 pt-2" />
        </div>
      </div>
    </div>
  );
}

/** About page skeleton matching the 2-column story intro + 3-column pillars. */
export function AboutPageSkeleton() {
  return (
    <div className="space-y-12">
      <LoadingLabel label="Loading story" />
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-4">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 sm:h-12 w-4/5" />
          <div className="space-y-2.5 pt-1">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-3/4" />
          </div>
          <div className="pt-2">
            <Skeleton className="h-11 w-44 rounded-[5px]" />
          </div>
        </div>
        <div className="lg:col-span-6">
          <Skeleton className="aspect-[4/3] w-full rounded-[8px]" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-10">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="rounded-[8px] bg-ivory/60 p-6 space-y-3">
            <Skeleton className="h-7 w-36" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-5/6" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Generic content page: heading + a few content blocks. */
export function ContentSkeleton({ label = "Loading" }: { label?: string }) {
  return (
    <div className="space-y-8">
      <LoadingLabel label={label} />
      <PageHeaderSkeleton />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <Skeleton className="h-28 w-full rounded-[8px]" />
          <Skeleton className="h-28 w-full rounded-[8px]" />
          <Skeleton className="h-28 w-full rounded-[8px]" />
        </div>
        <Skeleton className="h-64 w-full rounded-[8px]" />
      </div>
    </div>
  );
}

/** Cart page: line items + summary. */
export function CartSkeleton() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 py-8">
      <LoadingLabel label="Loading your shopping bag" />
      <div className="lg:col-span-2 space-y-5">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex gap-4">
            <Skeleton className="h-28 w-24 shrink-0" />
            <div className="flex-1 space-y-2.5 py-1">
              <Skeleton className="h-5 w-1/2" />
              <Skeleton className="h-3.5 w-1/3" />
              <Skeleton className="h-8 w-28 mt-3" />
            </div>
          </div>
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-[8px]" />
    </div>
  );
}
