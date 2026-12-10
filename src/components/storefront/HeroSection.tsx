import { getHeroBannersConfig } from "@/lib/catalog";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";
import { HeroCarousel } from "@/components/storefront/HeroCarousel";

export async function HeroSection() {
  const banners = await getHeroBannersConfig();
  if (banners.length === 0) return null;

  const optimizedSlides = banners.map((banner) => ({
    ...banner,
    imageUrl: optimizeCloudinaryUrl(banner.imageUrl, 1600),
    mobileImageUrl: optimizeCloudinaryUrl(banner.mobileImageUrl, 900),
  }));

  return <HeroCarousel slides={optimizedSlides} />;
}
