import crypto from "crypto";

export const MIN_CRON_SECRET_LENGTH = 16;

export type CronAuthResult =
  | { ok: true }
  | {
      ok: false;
      status: 503 | 401;
      code: "SERVICE_UNAVAILABLE" | "UNAUTHORIZED";
      message: string;
    };

/**
 * Validates cron configuration and Bearer token using constant-time comparison.
 * Never exposes secret values or internal environment details.
 */
export function authenticateCronRequest(
  authHeader: string | null,
  cronSecret: string | undefined
): CronAuthResult {
  const secret = cronSecret?.trim();
  if (!secret || secret.length < MIN_CRON_SECRET_LENGTH) {
    return {
      ok: false,
      status: 503,
      code: "SERVICE_UNAVAILABLE",
      message: "Cron service is not configured.",
    };
  }

  if (!authHeader) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHORIZED",
      message: "Unauthorized cron invocation.",
    };
  }

  const expectedBuf = Buffer.from(`Bearer ${secret}`, "utf8");
  const actualBuf = Buffer.from(authHeader, "utf8");

  if (
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, actualBuf)
  ) {
    return {
      ok: false,
      status: 401,
      code: "UNAUTHORIZED",
      message: "Unauthorized cron invocation.",
    };
  }

  return { ok: true };
}
