import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function HeroSection() {
  return (
    <section aria-label="Featured collection" className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-2 sm:pt-4">
      <div className="zc-page-enter relative overflow-hidden rounded-[8px] border border-border bg-[#EFE7DD] min-h-[300px] sm:min-h-[380px] lg:min-h-[430px] flex items-center">
        {/* Background Editorial Image */}
        <div className="absolute inset-0">
          <Image
            src="/images/hero-model.jpg"
            alt="Model wearing Zavia Casa draped taupe hijab and cream silk blouse"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 1320px"
            className="object-cover object-[72%_20%] sm:object-right-top"
          />
          {/* Soft cream gradient fade on the left for crisp text contrast */}
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#EFE7DD] via-[#EFE7DD]/85 via-45% to-transparent"
            aria-hidden="true"
          />
        </div>

        {/* Left Editorial Copy */}
        <div className="relative z-10 px-5 py-10 sm:px-10 lg:px-14 max-w-[68%] sm:max-w-lg lg:max-w-xl">
          <h1 className="zc-fade-up font-serif text-[30px] leading-[1.12] sm:text-[44px] lg:text-[52px] font-normal tracking-[-0.01em] text-foreground">
            Timeless Style.
            <br />
            Modern Elegance.
          </h1>
          <p className="zc-fade-up zc-delay-1 mt-3 sm:mt-4 text-[12.5px] sm:text-[15px] leading-relaxed text-foreground/80 max-w-[230px] sm:max-w-[340px]">
            Elegant, everyday pieces, designed to make you feel confident.
          </p>
          <div className="zc-fade-up zc-delay-2 mt-5 sm:mt-7">
            <Link
              href="/collections/new-arrivals"
              className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-4 py-2.5 sm:px-6 sm:py-3 text-[12px] sm:text-[13px] font-medium text-cream-light hover:bg-espresso transition-colors"
            >
              <span>Shop New Arrivals</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
