import { Suspense } from "react";
import { HeroSection } from "@/components/storefront/HeroSection";
import { CategorySection } from "@/components/storefront/CategorySection";
import {
  NewArrivalsBanner,
  DualPromoBanners,
} from "@/components/storefront/PromoBanners";
import { InstagramGallery } from "@/components/storefront/InstagramGallery";
import { NewsletterSection } from "@/components/storefront/NewsletterSection";
import { Reveal } from "@/components/ui/Reveal";
import { CategorySectionSkeleton } from "@/components/ui/Skeleton";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <Suspense fallback={<CategorySectionSkeleton />}>
        <Reveal>
          <CategorySection />
        </Reveal>
      </Suspense>
      <Reveal>
        <NewArrivalsBanner />
      </Reveal>
      <Reveal>
        <DualPromoBanners />
      </Reveal>
      <Reveal>
        <InstagramGallery />
      </Reveal>
      <Reveal>
        <NewsletterSection />
      </Reveal>
    </>
  );
}
