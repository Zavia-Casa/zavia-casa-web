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
      className="mx-auto max-w-[1320px] px-0 sm:px-6 lg:px-8 pt-0 sm:pt-4"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="zc-page-enter relative overflow-hidden rounded-none sm:rounded-[8px] border border-border bg-[#EFE7DD]">
        {/* Slides Track */}
        <div
          className="flex transition-transform duration-700 ease-out"
          style={{ transform: `translateX(-${safeIndex * 100}%)` }}
        >
          {slides.map((slide, slideIdx) => {
            const hasMobileImage = Boolean(slide.mobileImageUrl);
            const hasMobileTitle = (slide.mobileTitleLines?.length ?? 0) > 0;
            const hasMobileSubtitle = Boolean(slide.mobileSubtitle?.trim());
            const hasMobileCta = Boolean(slide.mobileCtaLabel?.trim());
            const hasMobileConfig =
              hasMobileImage ||
              hasMobileTitle ||
              hasMobileSubtitle ||
              hasMobileCta;

            const desktopTitle = slide.titleLines;
            const desktopSubtitle = slide.subtitle;
            const desktopCta = slide.ctaLabel;
            const hasDesktopContent =
              desktopTitle.length > 0 ||
              Boolean(desktopSubtitle) ||
              Boolean(desktopCta && slide.ctaHref);
            const hasMobileContent =
              hasMobileTitle ||
              hasMobileSubtitle ||
              Boolean(hasMobileCta && slide.ctaHref);

            const renderLines = (lines: string[]) =>
              lines.map((line, idx) => (
                <span key={`${line}-${idx}`}>
                  {idx > 0 && <br />}
                  {line}
                </span>
              ));

            return (
              <div
                key={slide.id}
                aria-hidden={slideIdx !== safeIndex}
                className="relative w-full shrink-0 min-h-[460px] sm:min-h-[400px] lg:min-h-[430px] flex items-center"
              >
                {(slide.imageUrl || slide.mobileImageUrl) && (
                  <div className="absolute inset-0">
                    {slide.mobileImageUrl && (
                      <Image
                        src={slide.mobileImageUrl}
                        alt={
                          slide.imageAlt ||
                          (hasMobileTitle
                            ? slide.mobileTitleLines!.join(" ")
                            : desktopTitle.join(" ")) ||
                          "Featured mobile banner"
                        }
                        fill
                        priority={slideIdx === 0}
                        fetchPriority={slideIdx === 0 ? "high" : "auto"}
                        sizes="100vw"
                        className={cn(
                          "object-cover object-center",
                          slide.imageUrl ? "sm:hidden" : ""
                        )}
                      />
                    )}
                    {slide.imageUrl && (
                      <Image
                        src={slide.imageUrl}
                        alt={
                          slide.imageAlt ||
                          desktopTitle.join(" ") ||
                          "Featured banner"
                        }
                        fill
                        priority={slideIdx === 0}
                        fetchPriority={slideIdx === 0 ? "high" : "auto"}
                        sizes="(max-width: 768px) 100vw, 1320px"
                        className={cn(
                          "object-cover object-[72%_20%] sm:object-right-top",
                          slide.mobileImageUrl ? "hidden sm:block" : ""
                        )}
                      />
                    )}
                  </div>
                )}

                {/* Mobile-specific content when Mobile Responsive tab is configured */}
                {hasMobileConfig ? (
                  <>
                    {hasMobileContent && (
                      <div className="sm:hidden relative z-10 px-5 py-10 max-w-[72%]">
                        {hasMobileTitle &&
                          (slideIdx === 0 &&
                          (!hasDesktopContent || desktopTitle.length === 0) ? (
                            <h1 className="font-serif text-[30px] leading-[1.12] font-normal tracking-[-0.01em] text-foreground">
                              {renderLines(slide.mobileTitleLines!)}
                            </h1>
                          ) : (
                            <h2 className="font-serif text-[30px] leading-[1.12] font-normal tracking-[-0.01em] text-foreground">
                              {renderLines(slide.mobileTitleLines!)}
                            </h2>
                          ))}

                        {hasMobileSubtitle && (
                          <p className="mt-3 text-[12.5px] leading-relaxed text-foreground/80 max-w-[230px]">
                            {slide.mobileSubtitle}
                          </p>
                        )}

                        {hasMobileCta && slide.ctaHref && (
                          <div className="mt-5">
                            <Link
                              href={slide.ctaHref}
                              tabIndex={slideIdx === safeIndex ? 0 : -1}
                              className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-4 py-2.5 text-[12px] font-medium text-cream-light hover:bg-espresso transition-colors"
                            >
                              <span>{slide.mobileCtaLabel}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        )}
                      </div>
                    )}

                    {hasDesktopContent && (
                      <div className="hidden sm:block relative z-10 px-10 lg:px-14 max-w-lg lg:max-w-xl py-10">
                        {desktopTitle.length > 0 &&
                          (slideIdx === 0 ? (
                            <h1 className="font-serif text-[44px] lg:text-[52px] leading-[1.12] font-normal tracking-[-0.01em] text-foreground">
                              {renderLines(desktopTitle)}
                            </h1>
                          ) : (
                            <h2 className="font-serif text-[44px] lg:text-[52px] leading-[1.12] font-normal tracking-[-0.01em] text-foreground">
                              {renderLines(desktopTitle)}
                            </h2>
                          ))}

                        {desktopSubtitle && (
                          <p className="mt-4 text-[15px] leading-relaxed text-foreground/80 max-w-[340px]">
                            {desktopSubtitle}
                          </p>
                        )}

                        {desktopCta && slide.ctaHref && (
                          <div className="mt-7">
                            <Link
                              href={slide.ctaHref}
                              tabIndex={slideIdx === safeIndex ? 0 : -1}
                              className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-6 py-3 text-[13px] font-medium text-cream-light hover:bg-espresso transition-colors"
                            >
                              <span>{desktopCta}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  hasDesktopContent && (
                    <div className="relative z-10 px-5 py-10 sm:px-10 lg:px-14 max-w-[68%] sm:max-w-lg lg:max-w-xl">
                      {desktopTitle.length > 0 &&
                        (slideIdx === 0 ? (
                          <h1 className="font-serif text-[30px] leading-[1.12] sm:text-[44px] lg:text-[52px] font-normal tracking-[-0.01em] text-foreground">
                            {renderLines(desktopTitle)}
                          </h1>
                        ) : (
                          <h2 className="font-serif text-[30px] leading-[1.12] sm:text-[44px] lg:text-[52px] font-normal tracking-[-0.01em] text-foreground">
                            {renderLines(desktopTitle)}
                          </h2>
                        ))}

                      {desktopSubtitle && (
                        <p className="mt-3 sm:mt-4 text-[12.5px] sm:text-[15px] leading-relaxed text-foreground/80 max-w-[230px] sm:max-w-[340px]">
                          {desktopSubtitle}
                        </p>
                      )}

                      {desktopCta && slide.ctaHref && (
                        <div className="mt-5 sm:mt-7">
                          <Link
                            href={slide.ctaHref}
                            tabIndex={slideIdx === safeIndex ? 0 : -1}
                            className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-4 py-2.5 sm:px-6 sm:py-3 text-[12px] sm:text-[13px] font-medium text-cream-light hover:bg-espresso transition-colors"
                          >
                            <span>{desktopCta}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
            );
          })}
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

