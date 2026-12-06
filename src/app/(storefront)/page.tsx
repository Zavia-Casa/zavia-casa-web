import { Suspense } from "react";
import { HeroSection } from "@/components/storefront/HeroSection";
import { CategorySection } from "@/components/storefront/CategorySection";
import {
  NewArrivalsBanner,
  DualPromoBanners,
} from "@/components/storefront/PromoBanners";
import { BestSellingSection } from "@/components/storefront/BestSellingSection";
import { AllProductsSection } from "@/components/storefront/AllProductsSection";
import { NewsletterSection } from "@/components/storefront/NewsletterSection";
import { Reveal } from "@/components/ui/Reveal";
import {
  AllProductsSectionSkeleton,
  BestSellingSectionSkeleton,
  CategorySectionSkeleton,
  DualPromoBannersSkeleton,
  HeroSectionSkeleton,
  NewArrivalsSectionSkeleton,
} from "@/components/ui/Skeleton";

export default function HomePage() {
  return (
    <>
      <Suspense fallback={<HeroSectionSkeleton />}>
        <HeroSection />
      </Suspense>
      <Suspense fallback={<CategorySectionSkeleton />}>
        <Reveal>
          <CategorySection />
        </Reveal>
      </Suspense>
      <Suspense fallback={<NewArrivalsSectionSkeleton />}>
        <Reveal>
          <NewArrivalsBanner />
        </Reveal>
      </Suspense>
      <Suspense fallback={<BestSellingSectionSkeleton />}>
        <Reveal>
          <BestSellingSection />
        </Reveal>
      </Suspense>
      <Suspense fallback={<DualPromoBannersSkeleton />}>
        <Reveal>
          <DualPromoBanners />
        </Reveal>
      </Suspense>
      <Suspense fallback={<AllProductsSectionSkeleton />}>
        <Reveal>
          <AllProductsSection />
        </Reveal>
      </Suspense>
      <Reveal>
        <NewsletterSection />
      </Reveal>
    </>
  );
}
