/**
 * Applies Cloudinary delivery optimizations (f_auto, q_auto, width cap)
 * for Cloudinary-hosted URLs while returning null when no URL is stored in the database.
 */
export function optimizeCloudinaryUrl(
  url: string | null | undefined,
  width = 800
): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed || trimmed.startsWith("/images/")) {
    return null;
  }
  if (!trimmed.includes("res.cloudinary.com") || !trimmed.includes("/image/upload/")) {
    return trimmed;
  }

  // Avoid double-injecting transformations if already present
  if (trimmed.includes("/image/upload/f_auto")) {
    return trimmed;
  }

  return trimmed.replace(
    "/image/upload/",
    `/image/upload/f_auto,q_auto,w_${width},c_limit/`
  );
}
