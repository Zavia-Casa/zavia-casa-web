import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth";
import { deleteCloudinaryImageByUrl } from "@/lib/cloudinary";
import { toSafeErrorPayload } from "@/lib/errors";

const deleteRequestSchema = z.object({
  url: z.string().trim().min(1).max(1000),
});

export async function POST(request: NextRequest) {
  try {
    await requireAdminUser();
    const body = await request.json();
    const { url } = deleteRequestSchema.parse(body);

    await deleteCloudinaryImageByUrl(url);
    return NextResponse.json({ success: true });
  } catch (error) {
    const { status, payload } = toSafeErrorPayload(error);
    return NextResponse.json({ success: false, error: payload }, { status });
  }
}
