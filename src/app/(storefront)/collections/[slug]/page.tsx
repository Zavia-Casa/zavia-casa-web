import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";
import {
  buildBreadcrumbListSchema,
  buildCollectionPageSchema,
} from "@/lib/schema";
import { buildPageMetadata } from "@/lib/seo";
import { CollectionDetailSkeleton } from "@/components/ui/Skeleton";
import { ArrowLeft } from "lucide-react";
import { getCollectionBySlug, queryActiveProducts } from "@/lib/catalog";
import { ProductGrid } from "@/components/storefront/ProductGrid";

interface CollectionPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: CollectionPageProps): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);
  if (!collection) {
    return {
      title: "Collection Not Found",
      robots: { index: false, follow: false },
    };
  }

  const image = optimizeCloudinaryUrl(collection.image_url, 1200);
  const description =
    collection.description?.trim() ||
    `Explore the ${collection.name} collection from Zavia Casa.`;

  return buildPageMetadata({
    title: collection.name,
    description,
    path: `/collections/${collection.slug}`,
    image: image
      ? {
          url: image,
          alt: collection.name,
          width: 1200,
          height: 750,
        }
      : null,
  });
}

async function CollectionContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);

  if (!collection) {
    notFound();
  }

  const productsResult = await queryActiveProducts({
    collectionSlug: collection.slug,
    page: 1,
    pageSize: 24,
  });

  return (
    <>
      <JsonLd
        data={buildBreadcrumbListSchema([
          { name: "Home", path: "/" },
          { name: "Collections", path: "/collections" },
          { name: collection.name, path: `/collections/${collection.slug}` },
        ])}
      />
      <JsonLd data={buildCollectionPageSchema(collection, productsResult.items)} />
      <div className="relative overflow-hidden rounded-[8px] border border-border bg-[#EFE7DD] min-h-[200px] sm:min-h-[250px] flex items-center mb-8 sm:mb-10">
        {collection.image_url && (
          <div className="absolute inset-0">
            <Image
              src={
                optimizeCloudinaryUrl(collection.image_url, 1200) ??
                collection.image_url
              }
              alt={collection.name}
              fill
              priority
              fetchPriority="high"
              sizes="(max-width: 768px) 100vw, 1320px"
              className="object-cover object-right"
            />
            <div
              className="absolute inset-0 bg-gradient-to-r from-[#EFE7DD] via-[#EFE7DD]/92 via-50% to-transparent"
              aria-hidden="true"
            />
          </div>
        )}
        <div className="relative z-10 px-6 py-8 sm:px-10 max-w-lg">
          {collection.subtitle && (
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
              {collection.subtitle}
            </p>
          )}
          <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-normal text-foreground">
            {collection.name}
          </h1>
          {collection.description && (
            <p className="mt-2.5 text-sm leading-relaxed text-foreground/80">
              {collection.description}
            </p>
          )}
        </div>
      </div>

      <ProductGrid products={productsResult.items} />
    </>
  );
}

export default function IndividualCollectionPage({
  params,
}: CollectionPageProps) {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <Link
        href="/collections"
        className="inline-flex items-center gap-1.5 text-xs text-muted hover:text-chocolate transition-colors mb-5"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to Collections</span>
      </Link>

      <Suspense
        fallback={
          <CollectionDetailSkeleton />
        }
      >
        <CollectionContent params={params} />
      </Suspense>
    </div>
  );
}
