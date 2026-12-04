import { RateLimitError } from "@/lib/errors";

interface WindowBucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, WindowBucket>();

/**
 * In-memory sliding-window rate limiter for sensitive public endpoints
 * (e.g., guest order tracking and checkout submission).
 */
export function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number
): void {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return;
  }

  if (existing.count >= limit) {
    throw new RateLimitError(
      "Too many requests. Please wait a moment and try again."
    );
  }

  existing.count += 1;
}
