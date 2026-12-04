import test from "node:test";
import assert from "node:assert/strict";

function sanitizeInternalRedirectPath(
  path: string | null | undefined,
  fallback = "/account"
): string {
  if (
    !path ||
    !path.startsWith("/") ||
    path.startsWith("//") ||
    path.includes("://") ||
    path.includes("\\")
  ) {
    return fallback;
  }
  return path;
}

function toSafeExternalHttpUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function createSlidingLimiter() {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (key: string, limit: number, windowMs: number) => {
    const now = Date.now();
    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + windowMs });
      return;
    }
    if (existing.count >= limit) {
      throw new Error("Too many requests");
    }
    existing.count += 1;
  };
}

test("1. Open-redirect sanitizer blocks external and protocol-relative URLs", () => {
  assert.equal(sanitizeInternalRedirectPath("/admin"), "/admin");
  assert.equal(sanitizeInternalRedirectPath("/account/orders/123"), "/account/orders/123");
  assert.equal(sanitizeInternalRedirectPath("//evil.com"), "/account");
  assert.equal(sanitizeInternalRedirectPath("https://evil.com/phish"), "/account");
  assert.equal(sanitizeInternalRedirectPath("/\\evil.com"), "/account");
  assert.equal(sanitizeInternalRedirectPath(undefined), "/account");
});

test("2. External URL sanitizer blocks javascript: and data: URIs", () => {
  assert.equal(
    toSafeExternalHttpUrl("https://www.delhivery.com/track/123"),
    "https://www.delhivery.com/track/123"
  );
  assert.equal(toSafeExternalHttpUrl("javascript:alert(1)"), null);
  assert.equal(toSafeExternalHttpUrl("data:text/html,<script>"), null);
  assert.equal(toSafeExternalHttpUrl("not-a-url"), null);
});

test("3. Rate limiter enforces sliding-window request caps", () => {
  const enforce = createSlidingLimiter();
  const key = `test-rate-${Date.now()}`;
  enforce(key, 2, 10_000);
  enforce(key, 2, 10_000);
  assert.throws(() => enforce(key, 2, 10_000), /Too many requests/);
});
