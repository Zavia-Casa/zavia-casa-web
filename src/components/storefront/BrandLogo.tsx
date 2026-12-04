import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
  priority?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<BrandLogoProps["size"]>, string> = {
  sm: "h-11",
  md: "h-12 lg:h-[60px]",
  lg: "h-24 sm:h-28",
};

export function BrandLogo({ className, size = "md", priority = false }: BrandLogoProps) {
  return (
    <Link
      href="/"
      className={cn("inline-flex items-center shrink-0 focus:outline-none", className)}
      aria-label="ZAVIA CASA — Fashion & Intimates Home"
    >
      <Image
        src="/logo/logo.png"
        alt="ZAVIA CASA — Fashion & Intimates"
        width={1315}
        height={1197}
        priority={priority}
        sizes="(min-width: 640px) 160px, 120px"
        className={cn("w-auto object-contain", SIZE_CLASSES[size])}
      />
    </Link>
  );
}
