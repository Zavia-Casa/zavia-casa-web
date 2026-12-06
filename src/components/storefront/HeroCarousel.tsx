"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { HeroBannerConfig } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const AUTO_SLIDE_INTERVAL_MS = 5000;

export function HeroCarousel({ slides }: { slides: HeroBannerConfig[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const count = slides.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, AUTO_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [count, isPaused]);

  if (count === 0) return null;

  function goPrev() {
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }

  function goNext() {
    setActiveIndex((prev) => (prev + 1) % count);
  }

  return (
    <section
      aria-label="Featured collection"
      aria-roledescription={count > 1 ? "carousel" : undefined}
      className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 pt-2 sm:pt-4"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="zc-page-enter relative overflow-hidden rounded-[8px] border border-border bg-[#EFE7DD]">
        {/* Slides Track */}
        <div
          className="flex transition-transform duration-700 ease-out"
          style={{ transform: `translateX(-${safeIndex * 100}%)` }}
        >
          {slides.map((slide, slideIdx) => (
            <div
              key={slide.id}
              aria-hidden={slideIdx !== safeIndex}
              className="relative w-full shrink-0 min-h-[300px] sm:min-h-[380px] lg:min-h-[430px] flex items-center"
            >
              {slide.imageUrl && (
                <div className="absolute inset-0">
                  <Image
                    src={slide.imageUrl}
                    alt={slide.imageAlt || slide.titleLines.join(" ") || "Featured banner"}
                    fill
                    priority={slideIdx === 0}
                    sizes="(max-width: 768px) 100vw, 1320px"
                    className="object-cover object-[72%_20%] sm:object-right-top"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-r from-[#EFE7DD] via-[#EFE7DD]/85 via-45% to-transparent"
                    aria-hidden="true"
                  />
                </div>
              )}

              <div className="relative z-10 px-5 py-10 sm:px-10 lg:px-14 max-w-[68%] sm:max-w-lg lg:max-w-xl">
                {slide.titleLines.length > 0 && (
                  slideIdx === 0 ? (
                    <h1 className="font-serif text-[30px] leading-[1.12] sm:text-[44px] lg:text-[52px] font-normal tracking-[-0.01em] text-foreground">
                      {slide.titleLines.map((line, idx) => (
                        <span key={`${line}-${idx}`}>
                          {idx > 0 && <br />}
                          {line}
                        </span>
                      ))}
                    </h1>
                  ) : (
                    <h2 className="font-serif text-[30px] leading-[1.12] sm:text-[44px] lg:text-[52px] font-normal tracking-[-0.01em] text-foreground">
                      {slide.titleLines.map((line, idx) => (
                        <span key={`${line}-${idx}`}>
                          {idx > 0 && <br />}
                          {line}
                        </span>
                      ))}
                    </h2>
                  )
                )}

                {slide.subtitle && (
                  <p className="mt-3 sm:mt-4 text-[12.5px] sm:text-[15px] leading-relaxed text-foreground/80 max-w-[230px] sm:max-w-[340px]">
                    {slide.subtitle}
                  </p>
                )}

                {slide.ctaLabel && slide.ctaHref && (
                  <div className="mt-5 sm:mt-7">
                    <Link
                      href={slide.ctaHref}
                      tabIndex={slideIdx === safeIndex ? 0 : -1}
                      className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-4 py-2.5 sm:px-6 sm:py-3 text-[12px] sm:text-[13px] font-medium text-cream-light hover:bg-espresso transition-colors"
                    >
                      <span>{slide.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Navigation Controls (shown only when 2+ banners exist) */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous banner"
              className="hidden sm:inline-flex absolute left-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 items-center justify-center rounded-full border border-border/80 bg-cream-light/80 text-foreground backdrop-blur-[2px] hover:bg-cream-light hover:text-chocolate transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next banner"
              className="hidden sm:inline-flex absolute right-3 top-1/2 -translate-y-1/2 z-20 h-9 w-9 items-center justify-center rounded-full border border-border/80 bg-cream-light/80 text-foreground backdrop-blur-[2px] hover:bg-cream-light hover:text-chocolate transition-colors"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div
              role="tablist"
              aria-label="Banner slides"
              className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2"
            >
              {slides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeIndex}
                  aria-label={`Show banner ${idx + 1}`}
                  onClick={() => setActiveIndex(idx)}
                  className={cn(
                    "h-2 rounded-full transition-all",
                    idx === safeIndex
                      ? "w-6 bg-chocolate"
                      : "w-2 bg-foreground/30 hover:bg-foreground/55"
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

