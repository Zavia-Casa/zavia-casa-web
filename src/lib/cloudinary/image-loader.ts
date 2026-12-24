import type { ImageLoaderProps } from "next/image";

/**
 * Custom Next.js Image loader that delegates Cloudinary-hosted URLs directly
 * to Cloudinary's CDN with responsive width, f_auto, and q_auto transformations,
 * avoiding an extra /_next/image server proxy hop while generating full srcsets.
 */
export default function cloudinaryImageLoader({
  src,
  width,
  quality,
}: ImageLoaderProps): string {
  const trimmed = src.trim();
  if (
    trimmed.includes("res.cloudinary.com") &&
    trimmed.includes("/image/upload/")
  ) {
    const q = quality ? `q_${quality}` : "q_auto";
    // Strip any pre-injected f_auto,q_auto,w_...,c_limit/ segment so srcset widths apply cleanly
    const normalized = trimmed.replace(
      /\/image\/upload\/f_auto,[^/]+\//,
      "/image/upload/"
    );
    return normalized.replace(
      "/image/upload/",
      `/image/upload/f_auto,${q},w_${width},c_limit/`
    );
  }

  return trimmed;
}

