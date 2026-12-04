import crypto from "crypto";

/**
 * Timing-safe comparison of two hex-encoded HMAC digests.
 */
export function safeCompareHexDigest(
  expectedHex: string,
  actualHex: string
): boolean {
  if (
    typeof expectedHex !== "string" ||
    typeof actualHex !== "string" ||
    !/^[0-9a-fA-F]+$/.test(actualHex) ||
    expectedHex.length !== actualHex.length
  ) {
    return false;
  }

  const expectedBuf = Buffer.from(expectedHex.toLowerCase(), "utf8");
  const actualBuf = Buffer.from(actualHex.toLowerCase(), "utf8");
  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * Verifies Razorpay checkout callback signature:
 * HMAC-SHA256(razorpay_order_id + "|" + razorpay_payment_id, secret)
 */
export function verifyRazorpayPaymentSignatureWithSecret(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  secret: string;
}): boolean {
  const payload = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expected = crypto
    .createHmac("sha256", params.secret)
    .update(payload)
    .digest("hex");

  return safeCompareHexDigest(expected, params.razorpaySignature);
}

/**
 * Verifies Razorpay webhook signature over the exact raw request body.
 */
export function verifyRazorpayWebhookSignatureWithSecret(params: {
  rawBody: string;
  signature: string;
  secret: string;
}): boolean {
  const expected = crypto
    .createHmac("sha256", params.secret)
    .update(params.rawBody)
    .digest("hex");

  return safeCompareHexDigest(expected, params.signature);
}
