import crypto from "crypto";
import { AppError, ValidationError } from "@/lib/errors";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (banners/categories)
export const MAX_PRODUCT_IMAGE_FILE_SIZE_BYTES = 1 * 1024 * 1024; // 1 MB (products/variants)

export type CloudinaryUploadFolder =
  | "zavia-casa/products"
  | "zavia-casa/variants"
  | "zavia-casa/categories"
  | "zavia-casa/banners";

export interface SignedCloudinaryUploadParams {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: CloudinaryUploadFolder;
  signature: string;
}

/**
 * Validates upload metadata and signs a Cloudinary direct-upload payload
 * strictly on the server without exposing CLOUDINARY_API_SECRET.
 */
export function createSignedCloudinaryUpload(params: {
  folder: CloudinaryUploadFolder;
  mimeType: string;
  fileSizeBytes: number;
}): SignedCloudinaryUploadParams {
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      params.mimeType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    throw new ValidationError(
      "Unsupported file type. Only JPEG, PNG, and WebP images are allowed."
    );
  }

  const isProductFolder =
    params.folder === "zavia-casa/products" ||
    params.folder === "zavia-casa/variants";
  const maxAllowedBytes = isProductFolder
    ? MAX_PRODUCT_IMAGE_FILE_SIZE_BYTES
    : MAX_IMAGE_FILE_SIZE_BYTES;
  const maxAllowedLabel = isProductFolder ? "1 MB" : "5 MB";

  if (
    !Number.isFinite(params.fileSizeBytes) ||
    params.fileSizeBytes <= 0 ||
    params.fileSizeBytes > maxAllowedBytes
  ) {
    throw new ValidationError(
      `Image size must be between 1 byte and ${maxAllowedLabel}.`
    );
  }

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError(
      "INTERNAL_ERROR",
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env.local and restart the dev server.",
      503
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = `folder=${params.folder}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(toSign).digest("hex");

  return {
    cloudName,
    apiKey,
    timestamp,
    folder: params.folder,
    signature,
  };
}

/**
 * Extracts the Cloudinary public_id from a res.cloudinary.com delivery URL.
 * Returns null for non-Cloudinary URLs or unparseable paths.
 */
export function extractCloudinaryPublicId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed.includes("res.cloudinary.com") || !trimmed.includes("/image/upload/")) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    const marker = "/image/upload/";
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;

    let rest = parsed.pathname.slice(idx + marker.length);
    const segments = rest.split("/").filter(Boolean);
    if (segments.length === 0) return null;

    // Strip optional transformation segment(s) before version (v123456) or folder
    const versionIdx = segments.findIndex((seg) => /^v\d+$/.test(seg));
    if (versionIdx !== -1) {
      rest = segments.slice(versionIdx + 1).join("/");
    } else if (segments[0].includes(",") || segments[0].includes("_")) {
      // Single transformation segment without version
      const firstFolderIdx = segments.findIndex(
        (seg) => !seg.includes(",") && !/^[a-z]{1,3}_/.test(seg)
      );
      rest =
        firstFolderIdx !== -1
          ? segments.slice(firstFolderIdx).join("/")
          : segments.join("/");
    } else {
      rest = segments.join("/");
    }

    if (!rest) return null;
    // Strip file extension
    return rest.replace(/\.[^/.]+$/, "");
  } catch {
    return null;
  }
}

/**
 * Deletes a single image from Cloudinary by its delivery URL.
 * Silently ignores non-Cloudinary URLs or missing credentials.
 */
export async function deleteCloudinaryImageByUrl(url: string): Promise<void> {
  const publicId = extractCloudinaryPublicId(url);
  if (!publicId) return;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  if (!cloudName || !apiKey || !apiSecret) return;

  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
  const signature = crypto.createHash("sha1").update(toSign).digest("hex");

  const body = new URLSearchParams({
    public_id: publicId,
    api_key: apiKey,
    timestamp: String(timestamp),
    signature,
  });

  try {
    await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
      method: "POST",
      body,
      cache: "no-store",
    });
  } catch {
    // Best-effort cleanup so DB mutations never fail due to transient network errors
  }
}

/**
 * Deletes multiple unique Cloudinary images in parallel (best-effort).
 */
export async function deleteCloudinaryImagesByUrls(
  urls: ReadonlyArray<string>
): Promise<void> {
  const unique = Array.from(
    new Set(urls.map((u) => u.trim()).filter((u) => u.includes("res.cloudinary.com")))
  );
  if (unique.length === 0) return;
  await Promise.allSettled(unique.map((u) => deleteCloudinaryImageByUrl(u)));
}
