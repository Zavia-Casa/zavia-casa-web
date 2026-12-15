import type { Metadata } from "next";
import { Suspense } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { getHeroBannersConfig } from "@/lib/catalog";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";
import { buildBreadcrumbListSchema } from "@/lib/schema";
import { buildPageMetadata } from "@/lib/seo";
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

export async function generateMetadata(): Promise<Metadata> {
  const banners = await getHeroBannersConfig();
  const heroImage = optimizeCloudinaryUrl(banners[0]?.imageUrl, 1200);

  return buildPageMetadata({
    absoluteTitle: "ZAVIA CASA — Fashion & Intimates",
    description:
      "Explore Zavia Casa hijabs, shawls, innerwear, nightwear, tops, and co-ord sets crafted in warm neutrals and breathable fabrics.",
    path: "/",
    image: heroImage
      ? {
          url: heroImage,
          alt: banners[0]?.imageAlt || "ZAVIA CASA — Fashion & Intimates",
        }
      : null,
  });
}

export default function HomePage() {
  return (
    <>
      <JsonLd data={buildBreadcrumbListSchema([{ name: "Home", path: "/" }])} />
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
