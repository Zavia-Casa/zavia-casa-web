import { Suspense } from "react";
import { HeroSection } from "@/components/storefront/HeroSection";
import { CategorySection } from "@/components/storefront/CategorySection";
import {
  NewArrivalsBanner,
  DualPromoBanners,
} from "@/components/storefront/PromoBanners";
import { InstagramGallery } from "@/components/storefront/InstagramGallery";
import { NewsletterSection } from "@/components/storefront/NewsletterSection";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <Suspense fallback={<div className="h-48" />}>
        <CategorySection />
      </Suspense>
      <NewArrivalsBanner />
      <DualPromoBanners />
      <InstagramGallery />
      <NewsletterSection />
    </>
  );
}
