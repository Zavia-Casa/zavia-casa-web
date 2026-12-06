import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { getAboutPageConfig } from "@/lib/catalog";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";

export const metadata: Metadata = {
  title: "About",
  description:
    "The story, craftsmanship, and warm-neutral philosophy behind Zavia Casa.",
};

async function AboutContent() {
  const about = await getAboutPageConfig();

  if (!about) {
    return (
      <div className="rounded-[8px] border border-border bg-cream-light px-6 py-14 text-center">
        <p className="font-serif text-xl text-foreground">
          Story content is not configured yet.
        </p>
        <p className="mt-2 text-sm text-muted">
          Add the <code>about_page</code> entry to <code>site_settings</code> in
          Supabase to display this page.
        </p>
      </div>
    );
  }

  const imageUrl = optimizeCloudinaryUrl(about.imageUrl, 1200);

  return (
    <>
      {/* Intro */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-4">
          {about.eyebrow && (
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
              {about.eyebrow}
            </p>
          )}
          <h1 className="font-serif text-3xl sm:text-5xl font-normal text-foreground leading-tight">
            {about.headline}
          </h1>
          {about.body && (
            <p className="text-sm sm:text-base leading-relaxed text-foreground/80">
              {about.body}
            </p>
          )}
          {about.ctaLabel && about.ctaHref && (
            <div className="pt-2">
              <Link
                href={about.ctaHref}
                className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-6 py-3 text-xs sm:text-sm font-medium text-cream-light hover:bg-espresso transition-colors"
              >
                <span>{about.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </div>

        {imageUrl && (
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[8px] border border-border bg-ivory">
              <Image
                src={imageUrl}
                alt={about.imageAlt || about.headline}
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        )}
      </section>

      {/* Pillars */}
      {about.pillars.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5 border-t border-border pt-10">
          {about.pillars.map((pillar) => (
            <div
              key={pillar.id}
              id={pillar.id}
              className="rounded-[8px] border border-border bg-cream-light p-6"
            >
              <h2 className="font-serif text-2xl text-foreground">
                {pillar.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {pillar.description}
              </p>
            </div>
          ))}
        </section>
      )}
    </>
  );
}

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      <Suspense
        fallback={
          <div className="py-12 text-sm text-muted">Loading story...</div>
        }
      >
        <AboutContent />
      </Suspense>
    </div>
  );
}
