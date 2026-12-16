import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth";
import { createSignedCloudinaryUpload } from "@/lib/cloudinary";
import { toSafeErrorPayload } from "@/lib/errors";

const signRequestSchema = z.object({
  folder: z.enum([
    "zavia-casa/products",
    "zavia-casa/variants",
    "zavia-casa/categories",
    "zavia-casa/banners",
  ]),
  mimeType: z.string().min(1),
  fileSizeBytes: z.number().int().positive(),
});

export async function POST(request: NextRequest) {
  try {
    await requireAdminUser();
    const body = await request.json();
    const parsed = signRequestSchema.parse(body);

    const signed = createSignedCloudinaryUpload(parsed);
    return NextResponse.json({ success: true, data: signed });
  } catch (error) {
    const { status, payload } = toSafeErrorPayload(error);
    return NextResponse.json({ success: false, error: payload }, { status });
  }
}
