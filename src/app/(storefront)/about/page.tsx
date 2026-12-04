import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const metadata: Metadata = {
  title: "About",
  description: "The story, craftsmanship, and warm-neutral philosophy behind Zavia Casa.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      {/* Intro */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
            Our Story
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-normal text-foreground leading-tight">
            Quiet luxury for everyday moments.
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-foreground/80">
            Zavia Casa was founded on a simple belief: what you wear closest to
            your skin and through your daily rituals should feel effortless,
            considered, and enduring. From breathable modal hijabs and seamless
            intimates to tailored linen separates, every piece is designed in
            warm, grounding neutrals.
          </p>
          <div className="pt-2">
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-6 py-3 text-xs sm:text-sm font-medium text-cream-light hover:bg-espresso transition-colors"
            >
              <span>Explore the Collection</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[8px] border border-border bg-ivory">
            <Image
              src="/images/banner-new-arrivals.jpg"
              alt="Zavia Casa curated neutral wardrobe rack"
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* Pillars */}
      <section
        id="sustainability"
        className="grid grid-cols-1 md:grid-cols-3 gap-5 border-t border-border pt-10"
      >
        <div className="rounded-[8px] border border-border bg-cream-light p-6">
          <h2 className="font-serif text-2xl text-foreground">
            Natural Fibres
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            We prioritize European linen, beechwood modal, organic cotton, and
            soft-touch satin selected for breathability in warm climates.
          </p>
        </div>
        <div
          id="careers"
          className="rounded-[8px] border border-border bg-cream-light p-6"
        >
          <h2 className="font-serif text-2xl text-foreground">
            Thoughtful Fit
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Every silhouette is wear-tested across sizes to ensure comfort,
            modesty, and clean drape without restrictive tailoring.
          </p>
        </div>
        <div
          id="press"
          className="rounded-[8px] border border-border bg-cream-light p-6"
        >
          <h2 className="font-serif text-2xl text-foreground">
            Small-Batch Craft
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            We produce in mindful quantities with trusted atelier partners,
            minimizing excess inventory and honoring garment longevity.
          </p>
        </div>
      </section>
    </div>
  );
}
