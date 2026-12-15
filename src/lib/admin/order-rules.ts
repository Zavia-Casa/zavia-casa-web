export type AdminOrderStatus =
  | "pending"
  | "confirmed"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded"
  | "reconciliation_required";

export const FIXED_COURIER_PARTNER = "India Post" as const;
export const FIXED_TRACKING_URL = "https://www.indiapost.gov.in/" as const;

export const COURIER_PARTNERS = [FIXED_COURIER_PARTNER] as const;

export type CourierPartner = (typeof COURIER_PARTNERS)[number];

const ALLOWED_TRANSITIONS: Record<AdminOrderStatus, AdminOrderStatus[]> = {
  pending: ["confirmed", "processing", "shipped", "cancelled"],
  confirmed: ["processing", "shipped", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["shipped", "delivered", "cancelled"],
  delivered: [],
  cancelled: [],
  refunded: [],
  reconciliation_required: ["confirmed", "shipped", "cancelled", "refunded"],
};

export function isValidOrderStatusTransition(
  fromStatus: AdminOrderStatus,
  toStatus: AdminOrderStatus
): boolean {
  if (fromStatus === toStatus) {
    return fromStatus === "shipped";
  }
  return ALLOWED_TRANSITIONS[fromStatus]?.includes(toStatus) ?? false;
}

export function normalizeIndianPhoneForWhatsApp(rawPhone: string): string {
  let digits = rawPhone.replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits;
  }
  if (/^[1-9]\d{9,14}$/.test(digits)) {
    return digits;
  }
  throw new Error("Invalid customer phone number for WhatsApp.");
}

export function buildAdminWhatsAppUrl(params: {
  customerName: string;
  customerPhone: string;
  orderNumber: string;
  orderStatus: string;
  courierName?: string | null;
  trackingId?: string | null;
  trackingUrl?: string | null;
}): string {
  const phoneDigits = normalizeIndianPhoneForWhatsApp(params.customerPhone);
  const name = params.customerName.trim() || "Customer";

  let message: string;
  if (params.orderStatus === "shipped") {
    const courier = params.courierName?.trim() || "our courier partner";
    const trackingId = params.trackingId?.trim() || "N/A";
    const trackingUrl = params.trackingUrl?.trim() || "";
    message = [
      `Hello ${name},`,
      "",
      `Your *ZAVIA CASA* order *#${params.orderNumber}* has been shipped!`,
      `Courier Partner: *${courier}*`,
      `Tracking ID: *${trackingId}*`,
      trackingUrl ? `Track your parcel: ${trackingUrl}` : "",
      "",
      "Thank you for shopping with ZAVIA CASA.",
    ]
      .filter((line, idx, arr) => line !== "" || (idx > 0 && arr[idx - 1] !== ""))
      .join("\n");
  } else if (params.orderStatus === "delivered") {
    message = [
      `Hello ${name},`,
      `Your ZAVIA CASA order #${params.orderNumber} has been delivered.`,
      "We hope you love your pieces. Please reach out if you need any assistance.",
    ].join("\n");
  } else if (params.orderStatus === "pending") {
    message = [
      `Hello ${name},`,
      `Thank you for your ZAVIA CASA WhatsApp order #${params.orderNumber}.`,
      "Your items are reserved and we are ready to confirm your order and share payment details.",
    ].join("\n");
  } else if (params.orderStatus === "confirmed") {
    message = [
      `Hello ${name},`,
      `Your ZAVIA CASA order #${params.orderNumber} is confirmed!`,
      "We are preparing your pieces for dispatch and will share tracking details once shipped.",
    ].join("\n");
  } else {
    message = [
      `Hello ${name},`,
      `Update on your ZAVIA CASA order #${params.orderNumber}: current status is ${params.orderStatus}.`,
    ].join("\n");
  }

  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`;
}

/**
 * Chunks orders into pages of 8 slips (2 columns x 4 rows per A4 sheet).
 */
export function chunkAddressSlips<T>(items: T[], perPage = 8): T[][] {
  if (items.length === 0) return [];
  const pages: T[][] = [];
  for (let i = 0; i < items.length; i += perPage) {
    pages.push(items.slice(i, i + perPage));
  }
  return pages;
}
