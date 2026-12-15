import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductDetailSkeleton } from "@/components/ui/Skeleton";
import { getSiteUrl } from "@/lib/env";
import { buildPageMetadata } from "@/lib/seo";
import {
  getActiveProductBySlug,
  getRelatedProductsByCategory,
} from "@/lib/catalog";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";
import { getWhatsAppConfig } from "@/lib/whatsapp-server";
import { ProductDetailClient } from "@/components/storefront/ProductDetailClient";
import { ProductCard } from "@/components/storefront/ProductCard";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getActiveProductBySlug(slug);

  if (!product) {
    return {
      title: "Product Not Found",
      robots: { index: false, follow: false },
    };
  }

  const image = optimizeCloudinaryUrl(product.images[0]?.cloudinary_url, 1200);
  const description =
    product.description?.trim() ||
    `Shop ${product.name} at Zavia Casa. Crafted in warm neutrals and breathable fabrics.`;

  return buildPageMetadata({
    title: product.name,
    description,
    path: `/products/${product.slug}`,
    image: image
      ? {
          url: image,
          alt: product.images[0]?.alt_text || product.name,
          width: 1200,
          height: 1500,
        }
      : null,
  });
}

async function ProductDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = await getActiveProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const [relatedProducts, whatsappConfig] = await Promise.all([
    product.category_id
      ? getRelatedProductsByCategory(product.category_id, product.id, 4)
      : Promise.resolve([]),
    getWhatsAppConfig(),
  ]);

  const inStock = product.variants.some(
    (v) => v.is_active && v.stock_quantity > 0
  );
  const siteUrl = getSiteUrl();

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: product.images.map((i) => i.cloudinary_url),
    offers: {
      "@type": "Offer",
      url: `${siteUrl}/products/${product.slug}`,
      priceCurrency: "INR",
      price: (product.price_paise / 100).toFixed(2),
      availability: inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ProductDetailClient
        product={product}
        whatsappNumber={whatsappConfig?.enabled ? whatsappConfig.number : null}
        whatsappStoreNote={whatsappConfig?.storeNote ?? null}
      />

      {relatedProducts.length > 0 && (
        <section
          aria-labelledby="related-products-heading"
          className="mt-8 pt-5 sm:mt-14 sm:pt-10 border-t border-border"
        >
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
                You May Also Like
              </p>
              <h2
                id="related-products-heading"
                className="mt-1 font-serif text-2xl sm:text-3xl font-normal text-foreground"
              >
                Related Products
              </h2>
            </div>
            <Link
              href="/shop"
              className="text-xs font-medium text-chocolate hover:underline"
            >
              View All
            </Link>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {relatedProducts.map((related) => (
              <ProductCard key={related.id} product={related} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 pt-6 sm:pt-12 pb-14 lg:pb-12">
      <Suspense
        fallback={
          <ProductDetailSkeleton />
        }
      >
        <ProductDetailContent params={params} />
      </Suspense>
    </div>
  );
}
