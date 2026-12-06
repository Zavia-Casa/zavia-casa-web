import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { toSafeErrorPayload, ValidationError } from "@/lib/errors";

const BUCKET_NAME = "product-images";
const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(request: NextRequest) {
  try {
    await requireAdminUser();

    const formData = await request.formData();
    const file = formData.get("file");
    const folderRaw = String(formData.get("folder") ?? "products")
      .trim()
      .toLowerCase();
    const folder = folderRaw === "variants" ? "variants" : "products";

    if (!(file instanceof File)) {
      throw new ValidationError("Please choose an image file to upload.");
    }

    const ext = ALLOWED_MIME_TYPES[file.type];
    if (!ext) {
      throw new ValidationError(
        "Unsupported file type. Only JPEG, PNG, and WebP images are allowed."
      );
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
      throw new ValidationError("Image must be between 1 byte and 5 MB.");
    }

    const admin = createAdminClient();

    // Ensure the public bucket exists (idempotent)
    const { data: buckets } = await admin.storage.listBuckets();
    const hasBucket = (buckets ?? []).some((b) => b.id === BUCKET_NAME);
    if (!hasBucket) {
      const { error: bucketErr } = await admin.storage.createBucket(
        BUCKET_NAME,
        {
          public: true,
          fileSizeLimit: MAX_FILE_SIZE_BYTES,
          allowedMimeTypes: Object.keys(ALLOWED_MIME_TYPES),
        }
      );
      if (
        bucketErr &&
        !bucketErr.message.toLowerCase().includes("already exists")
      ) {
        throw new ValidationError(
          `Unable to initialize storage bucket: ${bucketErr.message}`
        );
      }
    }

    const objectPath = `${folder}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadErr } = await admin.storage
      .from(BUCKET_NAME)
      .upload(objectPath, arrayBuffer, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadErr) {
      throw new ValidationError(
        `Failed to upload image to Supabase Storage: ${uploadErr.message}`
      );
    }

    const {
      data: { publicUrl },
    } = admin.storage.from(BUCKET_NAME).getPublicUrl(objectPath);

    return NextResponse.json({
      success: true,
      data: {
        url: publicUrl,
        path: objectPath,
      },
    });
  } catch (error) {
    const { status, payload } = toSafeErrorPayload(error);
    return NextResponse.json({ success: false, error: payload }, { status });
  }
}

