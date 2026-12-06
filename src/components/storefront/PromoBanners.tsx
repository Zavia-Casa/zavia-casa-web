import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  getPromoBannersConfig,
  queryActiveProducts,
} from "@/lib/catalog";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";
import { ProductCard } from "@/components/storefront/ProductCard";

export async function NewArrivalsBanner() {
  const [promos, collectionResult] = await Promise.all([
    getPromoBannersConfig(),
    queryActiveProducts({
      collectionSlug: "new-arrivals",
      sort: "newest",
      page: 1,
      pageSize: 4,
    }),
  ]);

  const featured = promos?.featured;
  let products = collectionResult.items;
  if (products.length === 0) {
    const newestResult = await queryActiveProducts({
      sort: "newest",
      page: 1,
      pageSize: 4,
    });
    products = newestResult.items;
  }

  if (!featured && products.length === 0) return null;

  const imageUrl = featured
    ? optimizeCloudinaryUrl(featured.imageUrl, 900)
    : null;

  return (
    <section
      aria-label={featured?.title || "New Arrivals"}
      className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* Left (Desktop) / Top (Mobile): Compact New Arrivals Card */}
        {featured && (
          <div className="lg:col-span-3 relative overflow-hidden rounded-[8px] border border-border bg-[#EFE7DD] min-h-[210px] lg:min-h-full flex items-center">
            {imageUrl && (
              <div className="absolute inset-0">
                <Image
                  src={imageUrl}
                  alt={featured.imageAlt || featured.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 340px"
                  className="object-cover object-right opacity-95"
                />
                <div
                  className="absolute inset-0 bg-gradient-to-r from-[#EFE7DD] via-[#EFE7DD]/92 via-65% to-[#EFE7DD]/55"
                  aria-hidden="true"
                />
              </div>
            )}

            <div className="relative z-10 px-6 py-8 sm:px-8 lg:px-7">
              <h2 className="font-serif text-[28px] sm:text-[34px] lg:text-[32px] leading-[1.12] font-normal text-foreground">
                {featured.title}
              </h2>
              {featured.subtitle && (
                <p className="mt-2.5 text-[13px] sm:text-[14px] leading-relaxed text-foreground/80 max-w-xs">
                  {featured.subtitle}
                </p>
              )}
              {featured.ctaLabel && featured.ctaHref && (
                <div className="mt-5">
                  <Link
                    href={featured.ctaHref}
                    className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-5 py-2.5 text-[12.5px] sm:text-[13px] font-medium text-cream-light hover:bg-espresso transition-colors"
                  >
                    <span>{featured.ctaLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Right (Desktop) / Bottom (Mobile): 4 New Arrival Product Cards */}
        {products.length > 0 && (
          <div
            className={
              featured
                ? "lg:col-span-9 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4"
                : "lg:col-span-12 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4"
            }
          >
            {products.slice(0, 4).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export async function DualPromoBanners() {
  const promos = await getPromoBannersConfig();
  const dual = promos?.dual ?? [];
  if (dual.length === 0) return null;

  return (
    <section
      aria-label="Featured promotions"
      className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-4 sm:pt-5"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {dual.map((banner, idx) => {
          const imageUrl = optimizeCloudinaryUrl(banner.imageUrl, 1000);
          const flipOnMobile = idx === 1;
          return (
            <div
              key={banner.id}
              className="relative overflow-hidden rounded-[8px] border border-border bg-[#EFE7DD] min-h-[195px] sm:min-h-[250px] flex items-center"
            >
              {imageUrl && (
                <div className="absolute inset-0">
                  <Image
                    src={imageUrl}
                    alt={banner.imageAlt || banner.titleLines.join(" ")}
                    fill
                    sizes="(max-width: 1024px) 100vw, 640px"
                    className={
                      idx === 0
                        ? "object-cover object-[80%_20%]"
                        : "object-cover object-right -scale-x-100 lg:scale-x-100"
                    }
                  />
                  <div
                    className={
                      flipOnMobile
                        ? "absolute inset-0 bg-gradient-to-l lg:bg-gradient-to-r from-[#EFE7DD] via-[#EFE7DD]/90 via-50% to-transparent"
                        : "absolute inset-0 bg-gradient-to-r from-[#EFE7DD] via-[#EFE7DD]/90 via-50% to-transparent"
                    }
                    aria-hidden="true"
                  />
                </div>
              )}

              <div
                className={
                  flipOnMobile
                    ? "relative z-10 px-5 py-6 sm:px-8 lg:px-10 max-w-[60%] ml-auto text-right lg:ml-0 lg:text-left"
                    : "relative z-10 px-5 py-6 sm:px-8 lg:px-10 max-w-[60%]"
                }
              >
                <h2 className="font-serif text-[24px] sm:text-[32px] leading-[1.15] font-normal text-foreground">
                  {banner.titleLines.map((line, lineIdx) => (
                    <span key={`${line}-${lineIdx}`}>
                      {lineIdx > 0 && <br />}
                      {line}
                    </span>
                  ))}
                </h2>
                {banner.subtitle && (
                  <p className="mt-2 text-[12px] sm:text-[13.5px] leading-relaxed text-foreground/80">
                    {banner.subtitle}
                  </p>
                )}
                {banner.badge && (
                  <p className="mt-2 text-[12px] sm:text-[13px] font-semibold tracking-wide text-foreground">
                    {banner.badge}
                  </p>
                )}
                {banner.ctaLabel && banner.ctaHref && (
                  <div className="mt-4">
                    <Link
                      href={banner.ctaHref}
                      aria-label={banner.ctaLabel}
                      className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-4 py-2 sm:px-5 sm:py-2.5 text-[12px] sm:text-[13px] font-medium text-cream-light hover:bg-espresso transition-colors"
                    >
                      <span>{banner.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
