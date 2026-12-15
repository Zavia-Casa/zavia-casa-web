import type {
  CatalogCollection,
  CatalogProduct,
  FooterConfig,
} from "@/lib/catalog";
import { getSiteUrl } from "@/lib/env";

export function getOrganizationId(): string {
  return `${getSiteUrl()}/#organization`;
}

export function getWebsiteId(): string {
  return `${getSiteUrl()}/#website`;
}

export function buildOrganizationSchema(
  footerConfig?: FooterConfig | null
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const social = footerConfig?.socialLinks;
  const sameAs = [
    social?.instagram,
    social?.facebook,
    social?.pinterest,
    social?.tiktok,
    social?.youtube,
  ].filter(
    (url): url is string =>
      typeof url === "string" &&
      (url.startsWith("https://") || url.startsWith("http://"))
  );

  const business = footerConfig?.businessDetails;
  const hasContact = Boolean(business?.phone || business?.email);

  return {
    "@type": "Organization",
    "@id": getOrganizationId(),
    name: "Zavia Casa",
    url: siteUrl,
    logo: {
      "@type": "ImageObject",
      url: `${siteUrl}/logo/logo.png`,
    },
    ...(sameAs.length > 0 ? { sameAs } : {}),
    ...(hasContact
      ? {
          contactPoint: {
            "@type": "ContactPoint",
            contactType: "customer service",
            ...(business?.phone ? { telephone: business.phone } : {}),
            ...(business?.email ? { email: business.email } : {}),
          },
        }
      : {}),
  };
}

export function buildWebsiteSchema(): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  return {
    "@type": "WebSite",
    "@id": getWebsiteId(),
    name: "Zavia Casa",
    url: siteUrl,
    publisher: {
      "@id": getOrganizationId(),
    },
  };
}

export function buildStorefrontGraphSchema(
  footerConfig?: FooterConfig | null
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": [buildOrganizationSchema(footerConfig), buildWebsiteSchema()],
  };
}

export interface BreadcrumbItemInput {
  name: string;
  path: string;
}

export function buildBreadcrumbListSchema(
  items: ReadonlyArray<BreadcrumbItemInput>
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => {
      const normalizedPath =
        item.path === "/"
          ? "/"
          : item.path.startsWith("/")
            ? item.path
            : `/${item.path}`;
      return {
        "@type": "ListItem",
        position: idx + 1,
        name: item.name,
        item: `${siteUrl}${normalizedPath}`,
      };
    }),
  };
}

export function buildProductSchema(
  product: CatalogProduct
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const productUrl = `${siteUrl}/products/${product.slug}`;

  const activeVariants = product.variants.filter((v) => v.is_active);
  const inStockVariants = activeVariants.filter((v) => v.stock_quantity > 0);
  const inStock = inStockVariants.length > 0;
  const primaryVariant = inStockVariants[0] ?? activeVariants[0] ?? product.variants[0];

  const sellingPaise =
    primaryVariant?.price_paise && primaryVariant.price_paise > 0
      ? primaryVariant.price_paise
      : product.price_paise;

  const sku =
    product.product_code?.trim() || primaryVariant?.sku?.trim() || undefined;

  const images = product.images
    .map((img) => img.cloudinary_url?.trim())
    .filter(
      (url): url is string =>
        typeof url === "string" &&
        (url.startsWith("https://") || url.startsWith("http://"))
    );

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl}#product`,
    name: product.name,
    ...(product.description?.trim()
      ? { description: product.description.trim() }
      : {}),
    url: productUrl,
    ...(images.length > 0 ? { image: images } : {}),
    ...(sku ? { sku } : {}),
    brand: {
      "@type": "Brand",
      name: "Zavia Casa",
    },
    offers: {
      "@type": "Offer",
      url: productUrl,
      priceCurrency: "INR",
      price: (sellingPaise / 100).toFixed(2),
      itemCondition: "https://schema.org/NewCondition",
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      seller: {
        "@id": getOrganizationId(),
      },
    },
  };
}

export function buildCollectionPageSchema(
  collection: CatalogCollection,
  products: ReadonlyArray<CatalogProduct>
): Record<string, unknown> {
  const siteUrl = getSiteUrl();
  const collectionUrl = `${siteUrl}/collections/${collection.slug}`;

  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${collectionUrl}#collection`,
    name: collection.name,
    ...(collection.description?.trim()
      ? { description: collection.description.trim() }
      : {}),
    url: collectionUrl,
    isPartOf: {
      "@id": getWebsiteId(),
    },
    ...(products.length > 0
      ? {
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: products.length,
            itemListElement: products.map((product, idx) => ({
              "@type": "ListItem",
              position: idx + 1,
              name: product.name,
              url: `${siteUrl}/products/${product.slug}`,
            })),
          },
        }
      : {}),
  };
}
