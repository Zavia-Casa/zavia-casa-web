/**
 * Applies Cloudinary delivery optimizations (f_auto, q_auto, width cap)
 * for Cloudinary-hosted URLs while leaving local /images/* assets untouched.
 */
export function optimizeCloudinaryUrl(
  url: string | null | undefined,
  width = 800
): string {
  if (!url) return "/images/banner-new-arrivals.jpg";
  if (!url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) {
    return url;
  }

  // Avoid double-injecting transformations if already present
  if (url.includes("/image/upload/f_auto")) {
    return url;
  }

  return url.replace(
    "/image/upload/",
    `/image/upload/f_auto,q_auto,w_${width},c_limit/`
  );
}
