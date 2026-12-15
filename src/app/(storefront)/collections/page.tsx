import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbListSchema } from "@/lib/schema";
import { buildPageMetadata } from "@/lib/seo";
import { CollectionsSkeleton } from "@/components/ui/Skeleton";
import { ArrowRight } from "lucide-react";
import { getActiveCollections } from "@/lib/catalog";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";

export const metadata: Metadata = buildPageMetadata({
  title: "Collections",
  description:
    "Explore curated seasonal edits and signature capsule collections from Zavia Casa.",
  path: "/collections",
});

async function CollectionsList() {
  const collections = await getActiveCollections();

  if (collections.length === 0) {
    return (
      <div className="mt-8 rounded-[8px] border border-border bg-cream-light px-6 py-14 text-center">
        <p className="font-serif text-xl text-foreground">
          Collections are being curated.
        </p>
        <p className="mt-2 text-sm text-muted">
          Once active collections are published in Supabase, they will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
      {collections.map((collection) => (
        <Link
          key={collection.id}
          href={`/collections/${collection.slug}`}
          className="group flex flex-col overflow-hidden rounded-[8px] border border-border bg-cream-light transition-colors hover:border-border-strong"
        >
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-ivory">
            {collection.image_url ? (
              <Image
                src={
                  optimizeCloudinaryUrl(collection.image_url, 1200) ??
                  collection.image_url
                }
                alt={collection.name}
                fill
                sizes="(max-width: 768px) 100vw, 640px"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs text-muted">
                {collection.name}
              </div>
            )}
          </div>
          <div className="p-5 sm:p-6 flex items-end justify-between gap-4">
            <div>
              {collection.subtitle && (
                <p className="text-[11px] uppercase tracking-[0.16em] text-muted">
                  {collection.subtitle}
                </p>
              )}
              <h2 className="mt-1 font-serif text-2xl font-normal text-foreground">
                {collection.name}
              </h2>
              {collection.description && (
                <p className="mt-1.5 text-sm text-muted line-clamp-2">
                  {collection.description}
                </p>
              )}
            </div>
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[5px] bg-chocolate text-cream-light group-hover:bg-espresso transition-colors">
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default function CollectionsPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <JsonLd
        data={buildBreadcrumbListSchema([
          { name: "Home", path: "/" },
          { name: "Collections", path: "/collections" },
        ])}
      />
      <div className="border-b border-border pb-6">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Curated Edits
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-normal text-foreground">
          Collections
        </h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          Seasonal capsules crafted around warm earth tones, fluid silhouettes,
          and effortless daily dressing.
        </p>
      </div>

      <Suspense
        fallback={
          <CollectionsSkeleton />
        }
      >
        <CollectionsList />
      </Suspense>
    </div>
  );
}
