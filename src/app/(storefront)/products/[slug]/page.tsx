import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ProductDetailSkeleton } from "@/components/ui/Skeleton";
import { ArrowLeft } from "lucide-react";
import { getActiveProductBySlug } from "@/lib/catalog";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";
import { ProductDetailClient } from "@/components/storefront/ProductDetailClient";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProductDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getActiveProductBySlug(slug);

  if (!product) {
    return { title: "Product Not Found" };
  }

  const image = optimizeCloudinaryUrl(product.images[0]?.cloudinary_url, 1200);

  return {
    title: product.name,
    description: product.description,
    alternates: {
      canonical: `/products/${product.slug}`,
    },
    openGraph: {
      type: "website",
      title: product.name,
      description: product.description,
      url: `/products/${product.slug}`,
      images: image ? [{ url: image, alt: product.name }] : undefined,
    },
  };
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

  const inStock = product.variants.some(
    (v) => v.is_active && v.stock_quantity > 0
  );
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "https://zaviacasa.com";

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
      <ProductDetailClient product={product} />
    </>
  );
}

export default function ProductDetailPage({ params }: ProductDetailPageProps) {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <Link
        href="/shop"
        className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-chocolate transition-colors mb-6"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Shop</span>
      </Link>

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
