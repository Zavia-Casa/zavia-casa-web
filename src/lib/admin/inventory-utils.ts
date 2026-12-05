/**
 * Pure validation and state-transition helpers for admin inventory updates.
 */

export const MAX_STOCK_QUANTITY = 2_147_483_647;

export function parseStockQuantityInput(
  raw: string
): { valid: true; value: number } | { valid: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, error: "Stock quantity is required." };
  }
  if (!/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      error: "Stock quantity must be a non-negative whole number.",
    };
  }
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 0 || parsed > MAX_STOCK_QUANTITY) {
    return {
      valid: false,
      error: "Stock quantity is out of valid range.",
    };
  }
  return { valid: true, value: parsed };
}
