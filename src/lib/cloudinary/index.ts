import crypto from "crypto";
import { AppError, ValidationError } from "@/lib/errors";

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_IMAGE_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export type CloudinaryUploadFolder =
  | "zavia-casa/products"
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

  if (
    !Number.isFinite(params.fileSizeBytes) ||
    params.fileSizeBytes <= 0 ||
    params.fileSizeBytes > MAX_IMAGE_FILE_SIZE_BYTES
  ) {
    throw new ValidationError("Image size must be between 1 byte and 5 MB.");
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
