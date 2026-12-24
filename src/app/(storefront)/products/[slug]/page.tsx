import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { ProductDetailSkeleton } from "@/components/ui/Skeleton";
import {
  buildBreadcrumbListSchema,
  buildProductSchema,
} from "@/lib/schema";
import { buildPageMetadata } from "@/lib/seo";
import {
  getActiveProductBySlug,
  getRelatedProductsByCategory,
} from "@/lib/catalog";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";
import { getWhatsAppConfig } from "@/lib/whatsapp-server";
import { getSizeChartForProduct } from "@/lib/size-chart-server";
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

  const [product, whatsappConfig] = await Promise.all([
    getActiveProductBySlug(slug),
    getWhatsAppConfig(),
  ]);

  if (!product) {
    notFound();
  }

  const hasNonOneSize = product.variants.some(
    (v) => v.size.trim().toLowerCase() !== "one size"
  );

  const [relatedProducts, sizeChart] = await Promise.all([
    product.category_id
      ? getRelatedProductsByCategory(product.category_id, product.id, 4)
      : Promise.resolve([]),
    getSizeChartForProduct(product.id, hasNonOneSize),
  ]);

  return (
    <>
      <JsonLd
        data={buildBreadcrumbListSchema([
          { name: "Home", path: "/" },
          { name: "Shop", path: "/shop" },
          { name: product.name, path: `/products/${product.slug}` },
        ])}
      />
      <JsonLd data={buildProductSchema(product)} />
      <ProductDetailClient
        product={product}
        whatsappNumber={whatsappConfig?.enabled ? whatsappConfig.number : null}
        whatsappStoreNote={whatsappConfig?.storeNote ?? null}
        sizeChart={sizeChart}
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
