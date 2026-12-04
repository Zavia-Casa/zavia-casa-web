import Link from "next/link";

export function AnnouncementBar() {
  return (
    <div className="w-full bg-ivory border-b border-border text-foreground/90">
      <div className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 h-8 sm:h-9 flex items-center justify-center lg:justify-between text-[11px] sm:text-xs">
        {/* Left spacer on desktop so center text stays centered */}
        <div className="hidden lg:block w-36" aria-hidden="true" />

        {/* Center shipping & returns notice (visible on both mobile & desktop) */}
        <p className="flex items-center gap-2.5 sm:gap-3.5 text-center truncate font-normal tracking-wide">
          <span>Free Shipping on Orders Over ₹999</span>
          <span className="text-border-strong" aria-hidden="true">
            |
          </span>
          <span>Easy Returns within 30 Days</span>
        </p>

        {/* Right utility links (desktop only, matching reference) */}
        <div className="hidden lg:flex items-center gap-5 w-36 justify-end text-foreground/80">
          <Link
            href="/contact#track-order"
            className="hover:text-foreground transition-colors whitespace-nowrap"
          >
            Track Order
          </Link>
          <Link
            href="/contact"
            className="hover:text-foreground transition-colors whitespace-nowrap"
          >
            Help Center
          </Link>
        </div>
      </div>
    </div>
  );
}
