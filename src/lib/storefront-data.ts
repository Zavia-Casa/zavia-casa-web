/**
 * Stage 1 UI preview catalog & editorial asset manifest.
 * In subsequent database/Cloudinary stages, these shapes map directly
 * to Supabase catalog tables and Cloudinary-hosted media URLs.
 */

export interface StorefrontCategory {
  id: string;
  name: string;
  slug: string;
  image: string;
  description: string;
}

export interface StorefrontCollection {
  id: string;
  name: string;
  slug: string;
  subtitle: string;
  description: string;
  image: string;
  featuredCount: number;
}

export interface StorefrontProduct {
  id: string;
  name: string;
  slug: string;
  categorySlug: string;
  collectionSlug: string;
  priceMinor: number;
  compareAtPriceMinor?: number;
  isOnSale?: boolean;
  isNewArrival?: boolean;
  image: string;
  secondaryImage?: string;
  colors: string[];
  sizes: string[];
  description: string;
}

export interface InstagramGalleryItem {
  id: string;
  image: string;
  alt: string;
  href: string;
}

export const STOREFRONT_INSTAGRAM_HANDLE = "@elanora.style";
export const STOREFRONT_INSTAGRAM_URL = "https://instagram.com/elanora.style";

export const STOREFRONT_CATEGORIES: StorefrontCategory[] = [
  {
    id: "cat-hijabs",
    name: "Hijabs & Shawls",
    slug: "hijabs-shawls",
    image: "/images/cat-hijabs.jpg",
    description: "Breathable modal, silk-blend, and everyday draped hijabs and shawls.",
  },
  {
    id: "cat-innerwear",
    name: "Innerwear",
    slug: "innerwear",
    image: "/images/cat-innerwear.jpg",
    description: "Seamless, supportive, and whisper-soft intimates in warm neutrals.",
  },
  {
    id: "cat-nightwear",
    name: "Nightwear",
    slug: "nightwear",
    image: "/images/cat-nightwear.jpg",
    description: "Lustrous satin and organic cotton sleepwear designed for quiet comfort.",
  },
  {
    id: "cat-tops",
    name: "Tops & Tunics",
    slug: "tops-tunics",
    image: "/images/cat-tops.jpg",
    description: "Tailored linen shirts, relaxed tunics, and elevated everyday separates.",
  },
  {
    id: "cat-coords",
    name: "Co-ord Sets",
    slug: "co-ord-sets",
    image: "/images/cat-coords.jpg",
    description: "Effortlessly paired blazers, wide-leg trousers, and matching sets.",
  },
  {
    id: "cat-churidars",
    name: "Churidars & Sets",
    slug: "churidars-sets",
    image: "/images/cat-churidars.jpg",
    description: "Graceful kurtas, churidars, and flowing dupattas in earthy palettes.",
  },
];

export const STOREFRONT_COLLECTIONS: StorefrontCollection[] = [
  {
    id: "col-new-arrivals",
    name: "New Arrivals",
    slug: "new-arrivals",
    subtitle: "Fresh styles just in",
    description: "Be the first to explore our latest warm-neutral silhouettes and refined everyday essentials.",
    image: "/images/banner-new-arrivals.jpg",
    featuredCount: 6,
  },
  {
    id: "col-summer-essentials",
    name: "Summer Essentials",
    slug: "summer-essentials",
    subtitle: "Light. Effortless. Essential.",
    description: "Airy linens, breathable modal weaves, and sunlit tones crafted for warm-weather ease.",
    image: "/images/banner-summer.jpg",
    featuredCount: 4,
  },
  {
    id: "col-accessory-edit",
    name: "Accessory Edit",
    slug: "accessories",
    subtitle: "The finishing touch you deserve",
    description: "Structured top-handle bags, woven footwear, and understated accents in cream and travertine.",
    image: "/images/banner-accessories.svg",
    featuredCount: 4,
  },
  {
    id: "col-everyday-intimates",
    name: "Everyday Intimates",
    slug: "everyday-intimates",
    subtitle: "Second-skin comfort",
    description: "Wire-free silhouettes and satin nightwear designed to move gently with you.",
    image: "/images/cat-innerwear.jpg",
    featuredCount: 4,
  },
];

export const STOREFRONT_PRODUCTS: StorefrontProduct[] = [
  {
    id: "prod-1",
    name: "Mocha Modal Draped Hijab",
    slug: "mocha-modal-draped-hijab",
    categorySlug: "hijabs-shawls",
    collectionSlug: "new-arrivals",
    priceMinor: 129900,
    compareAtPriceMinor: 159900,
    isOnSale: true,
    isNewArrival: true,
    image: "/images/cat-hijabs.jpg",
    colors: ["Mocha", "Sand", "Espresso"],
    sizes: ["Standard"],
    description: "Featherlight modal-viscose hijab with a fluid drape and matte finish.",
  },
  {
    id: "prod-2",
    name: "Champagne Seamless Lace Bralette",
    slug: "champagne-seamless-lace-bralette",
    categorySlug: "innerwear",
    collectionSlug: "everyday-intimates",
    priceMinor: 149900,
    isNewArrival: true,
    image: "/images/cat-innerwear.jpg",
    colors: ["Champagne", "Taupe", "Cocoa"],
    sizes: ["XS", "S", "M", "L", "XL"],
    description: "Soft-cup lace bralette with wide supportive band and invisible seams.",
  },
  {
    id: "prod-3",
    name: "Rose Taupe Satin Pajama Set",
    slug: "rose-taupe-satin-pajama-set",
    categorySlug: "nightwear",
    collectionSlug: "everyday-intimates",
    priceMinor: 289900,
    compareAtPriceMinor: 349900,
    isOnSale: true,
    isNewArrival: true,
    image: "/images/cat-nightwear.jpg",
    colors: ["Rose Taupe", "Ivory"],
    sizes: ["S", "M", "L", "XL"],
    description: "Relaxed button-down satin shirt paired with drawstring lounge trousers.",
  },
  {
    id: "prod-4",
    name: "Ivory Tailored Linen Tunic",
    slug: "ivory-tailored-linen-tunic",
    categorySlug: "tops-tunics",
    collectionSlug: "summer-essentials",
    priceMinor: 219900,
    compareAtPriceMinor: 279900,
    isOnSale: true,
    isNewArrival: true,
    image: "/images/cat-tops.jpg",
    colors: ["Ivory", "Oatmeal"],
    sizes: ["XS", "S", "M", "L", "XL"],
    description: "Crisp European linen-cotton tunic with concealed placket and relaxed cuffs.",
  },
  {
    id: "prod-5",
    name: "Oatmeal Structured Co-ord Set",
    slug: "oatmeal-structured-co-ord-set",
    categorySlug: "co-ord-sets",
    collectionSlug: "new-arrivals",
    priceMinor: 449900,
    isNewArrival: true,
    image: "/images/cat-coords.jpg",
    colors: ["Oatmeal", "Warm Taupe"],
    sizes: ["S", "M", "L"],
    description: "Single-breasted relaxed blazer and matching high-rise pleated trousers.",
  },
  {
    id: "prod-6",
    name: "Earth Taupe Churidar & Dupatta Set",
    slug: "earth-taupe-churidar-dupatta-set",
    categorySlug: "churidars-sets",
    collectionSlug: "new-arrivals",
    priceMinor: 369900,
    compareAtPriceMinor: 429900,
    isOnSale: true,
    isNewArrival: true,
    image: "/images/cat-churidars.jpg",
    colors: ["Earth Taupe", "Sandstone"],
    sizes: ["S", "M", "L", "XL"],
    description: "Three-piece breathable viscose kurta, churidar, and sheer chiffon dupatta.",
  },
  {
    id: "prod-7",
    name: "Sleeveless Mock-Neck Summer Top",
    slug: "sleeveless-mock-neck-summer-top",
    categorySlug: "tops-tunics",
    collectionSlug: "summer-essentials",
    priceMinor: 169900,
    compareAtPriceMinor: 229900,
    isOnSale: true,
    image: "/images/banner-summer.jpg",
    colors: ["Cream", "Stone"],
    sizes: ["XS", "S", "M", "L"],
    description: "Minimalist sleeveless linen-blend top with subtle front seam detailing.",
  },
  {
    id: "prod-8",
    name: "Travertine Top-Handle Handbag",
    slug: "travertine-top-handle-handbag",
    categorySlug: "accessories",
    collectionSlug: "accessories",
    priceMinor: 329900,
    image: "/images/banner-accessories.svg",
    colors: ["Cream", "Espresso"],
    sizes: ["One Size"],
    description: "Structured vegan pebble leather satchel with brushed brass clasp.",
  },
  {
    id: "prod-9",
    name: "Natural Jute Espadrille Wedges",
    slug: "natural-jute-espadrille-wedges",
    categorySlug: "accessories",
    collectionSlug: "accessories",
    priceMinor: 249900,
    compareAtPriceMinor: 299900,
    isOnSale: true,
    image: "/images/ig-shoes.jpg",
    colors: ["Natural Cream"],
    sizes: ["36", "37", "38", "39", "40"],
    description: "Hand-braided jute sole with soft organic canvas upper and ankle tie.",
  },
];

export const STOREFRONT_INSTAGRAM_GALLERY: InstagramGalleryItem[] = [
  {
    id: "ig-1",
    image: "/images/cat-hijabs.jpg",
    alt: "Draped mocha hijab editorial look",
    href: STOREFRONT_INSTAGRAM_URL,
  },
  {
    id: "ig-2",
    image: "/images/ig-fabric.svg",
    alt: "Warm champagne silk and modal fabric drape",
    href: STOREFRONT_INSTAGRAM_URL,
  },
  {
    id: "ig-3",
    image: "/images/banner-new-arrivals.jpg",
    alt: "Neutral capsule wardrobe rack at Zavia Casa",
    href: STOREFRONT_INSTAGRAM_URL,
  },
  {
    id: "ig-4",
    image: "/images/cat-tops.jpg",
    alt: "Ivory tailored linen tunic",
    href: STOREFRONT_INSTAGRAM_URL,
  },
  {
    id: "ig-5",
    image: "/images/ig-flowers.jpg",
    alt: "Dried botanicals on cream studio table",
    href: STOREFRONT_INSTAGRAM_URL,
  },
  {
    id: "ig-6",
    image: "/images/ig-shoes.jpg",
    alt: "Cream canvas and jute espadrille wedges",
    href: STOREFRONT_INSTAGRAM_URL,
  },
];
