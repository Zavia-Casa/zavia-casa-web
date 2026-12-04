import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  size?: "sm" | "md";
}

export function BrandLogo({ className, size = "md" }: BrandLogoProps) {
  return (
    <Link
      href="/"
      className={cn("inline-flex items-center gap-2.5 group focus:outline-none", className)}
      aria-label="ZAVIA CASA — Fashion & Intimates Home"
    >
      {/* Circular ZC Monogram */}
      <span
        className={cn(
          "inline-flex items-center justify-center rounded-full border border-[#B59963] text-[#9A7E48] font-serif tracking-tight shrink-0 transition-colors group-hover:border-[#8F733E]",
          size === "sm" ? "h-8 w-8 text-sm" : "h-9 w-9 sm:h-10 sm:w-10 text-base sm:text-lg"
        )}
      >
        ZC
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            "font-serif uppercase tracking-[0.09em] text-foreground font-medium",
            size === "sm" ? "text-base" : "text-lg sm:text-[21px]"
          )}
        >
          ZAVIA CASA
        </span>
        <span className="mt-0.5 text-[8.5px] sm:text-[9.5px] uppercase tracking-[0.18em] text-muted font-sans">
          Fashion &amp; Intimates
        </span>
      </span>
    </Link>
  );
}
