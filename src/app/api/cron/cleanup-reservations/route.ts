import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { requireServerVar } from "@/lib/env";
import { AuthenticationError, toSafeErrorPayload } from "@/lib/errors";

function verifyCronBearer(authHeader: string | null): boolean {
  const secret = requireServerVar("CRON_SECRET");
  const expected = `Bearer ${secret}`;
  if (!authHeader || authHeader.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(
    Buffer.from(expected, "utf8"),
    Buffer.from(authHeader, "utf8")
  );
}

async function handleCleanup(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization");
    if (!verifyCronBearer(authHeader)) {
      throw new AuthenticationError("Unauthorized cron invocation.");
    }

    const admin = createAdminClient();
    const { data, error } = await admin.rpc("release_expired_reservations");
    if (error) {
      throw error;
    }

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
