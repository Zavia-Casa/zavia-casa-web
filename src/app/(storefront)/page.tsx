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
      <CategorySection />
      <NewArrivalsBanner />
      <DualPromoBanners />
      <InstagramGallery />
      <NewsletterSection />
    </>
  );
}
