import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { releaseExpiredReservations } from "@/lib/orders/operations";
import { authenticateCronRequest } from "@/lib/cron/auth";
import { toSafeErrorPayload } from "@/lib/errors";

async function handleCleanup(request: NextRequest) {
  try {
    const auth = authenticateCronRequest(
      request.headers.get("authorization"),
      process.env.CRON_SECRET
    );

    if (!auth.ok) {
      return NextResponse.json(
        {
          success: false,
          error: {
            code: auth.code,
            message: auth.message,
          },
        },
        { status: auth.status }
      );
    }

    const admin = createAdminClient();
    const data = await releaseExpiredReservations(admin);

    return NextResponse.json({ success: true, data });
  } catch (error) {
    const { status, payload } = toSafeErrorPayload(error);
    return NextResponse.json({ success: false, error: payload }, { status });
  }
}

export async function GET(request: NextRequest) {
  return handleCleanup(request);
}

export async function POST(request: NextRequest) {
  return handleCleanup(request);
}
