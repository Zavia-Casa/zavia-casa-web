import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function NewArrivalsBanner() {
  return (
    <section
      aria-label="New Arrivals"
      className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-6 sm:pt-8"
    >
      <div className="relative overflow-hidden rounded-[8px] border border-border bg-[#EFE7DD] min-h-[190px] sm:min-h-[240px] flex items-center">
        {/* Right-aligned rack image */}
        <div className="absolute inset-0">
          <Image
            src="/images/banner-new-arrivals.jpg"
            alt="New Arrivals curated neutral garment rack"
            fill
            sizes="(max-width: 768px) 100vw, 1320px"
            className="object-cover object-right"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#EFE7DD] via-[#EFE7DD]/90 via-45% to-transparent"
            aria-hidden="true"
          />
        </div>

        {/* Left Copy */}
        <div className="relative z-10 px-5 py-7 sm:px-10 lg:px-12 max-w-[65%] sm:max-w-md">
          <h2 className="font-serif text-[26px] sm:text-[36px] leading-[1.15] font-normal text-foreground">
            New Arrivals
          </h2>
          <p className="mt-2 text-[12px] sm:text-[14px] leading-relaxed text-foreground/80">
            Fresh styles just in. Be the first to shop our latest drops.
          </p>
          <div className="mt-4 sm:mt-5">
            <Link
              href="/collections/new-arrivals"
              className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-4 py-2 sm:px-5 sm:py-2.5 text-[12px] sm:text-[13px] font-medium text-cream-light hover:bg-espresso transition-colors"
            >
              <span>Shop All</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function DualPromoBanners() {
  return (
    <section
      aria-label="Featured promotions"
      className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-4 sm:pt-5"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Summer Essentials */}
        <div className="relative overflow-hidden rounded-[8px] border border-border bg-[#EFE7DD] min-h-[195px] sm:min-h-[250px] flex items-center">
          <div className="absolute inset-0">
            <Image
              src="/images/banner-summer.jpg"
              alt="Summer Essentials collection"
              fill
              sizes="(max-width: 1024px) 100vw, 640px"
              className="object-cover object-[80%_20%]"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#EFE7DD] via-[#EFE7DD]/90 via-50% to-transparent"
              aria-hidden="true"
            />
          </div>

          <div className="relative z-10 px-5 py-6 sm:px-8 lg:px-10 max-w-[60%]">
            <h2 className="font-serif text-[24px] sm:text-[32px] leading-[1.15] font-normal text-foreground">
              Summer
              <br />
              Essentials
            </h2>
            <p className="hidden sm:block mt-2 text-[13.5px] text-foreground/80">
              Light. Effortless. Essential.
            </p>
            <p className="mt-2 text-[12px] sm:text-[13px] font-semibold tracking-wide text-foreground">
              UP TO 30% OFF
            </p>
            <div className="mt-4">
              <Link
                href="/collections/summer-essentials"
                aria-label="Shop Summer Essentials"
                className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-4 py-2 sm:px-5 sm:py-2.5 text-[12px] sm:text-[13px] font-medium text-cream-light hover:bg-espresso transition-colors"
              >
                <span className="hidden sm:inline">Shop All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Accessory Edit */}
        <div className="relative overflow-hidden rounded-[8px] border border-border bg-[#EFE7DD] min-h-[195px] sm:min-h-[250px] flex items-center">
          <div className="absolute inset-0">
            <Image
              src="/images/banner-accessories.svg"
              alt="Accessory Edit structured cream handbag"
              fill
              sizes="(max-width: 1024px) 100vw, 640px"
              className="object-cover object-right"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#EFE7DD] via-[#EFE7DD]/90 via-48% to-transparent"
              aria-hidden="true"
            />
          </div>

          <div className="relative z-10 px-5 py-6 sm:px-8 lg:px-10 max-w-[60%]">
            <h2 className="font-serif text-[24px] sm:text-[32px] leading-[1.15] font-normal text-foreground">
              Accessory
              <br />
              Edit
            </h2>
            <p className="mt-2 text-[12px] sm:text-[13.5px] leading-relaxed text-foreground/80">
              The finishing touch you deserve.
            </p>
            <div className="mt-4">
              <Link
                href="/collections/accessories"
                className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-4 py-2 sm:px-5 sm:py-2.5 text-[12px] sm:text-[13px] font-medium text-cream-light hover:bg-espresso transition-colors"
              >
                <span>Shop Accessories</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
