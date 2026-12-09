export interface WhatsAppConfig {
  number: string;
  enabled: boolean;
  storeNote: string;
}

export interface WhatsAppOrderItemSummary {
  productName: string;
  variantColor: string;
  variantSize: string;
  quantity: number;
  lineTotalPaise: number;
}

export interface WhatsAppOrderMessageInput {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  addressLine1: string;
  landmark?: string | null;
  city: string;
  district?: string | null;
  state: string;
  postalCode: string;
  subtotalPaise: number;
  shippingPaise: number;
  totalPaise: number;
  items: WhatsAppOrderItemSummary[];
  trackingUrl?: string | null;
  storeNote?: string | null;
}

/**
 * Normalizes a WhatsApp business number into pure E.164 digits (without leading "+").
 * 10-digit Indian mobile numbers starting with 6-9 automatically receive the "91" prefix.
 */
export function normalizeWhatsAppNumber(raw: string): string {
  const cleaned = raw.trim().replace(/[^\d+]/g, "");
  let digits = cleaned.startsWith("+") ? cleaned.slice(1) : cleaned;

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  }

  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    digits = `91${digits}`;
  }

  if (!/^[1-9]\d{9,14}$/.test(digits)) {
    throw new Error(
      "Enter a valid WhatsApp number with country code (e.g. +91 98765 43210)."
    );
  }

  return digits;
}

export function tryNormalizeWhatsAppNumber(raw: string): string | null {
  try {
    return normalizeWhatsAppNumber(raw);
  } catch {
    return null;
  }
}

export function formatWhatsAppDisplay(digits: string): string {
  const clean = digits.replace(/\D/g, "");
  if (clean.length === 12 && clean.startsWith("91")) {
    return `+91 ${clean.slice(2, 7)} ${clean.slice(7)}`;
  }
  return clean ? `+${clean}` : "";
}

function formatInr(paise: number): string {
  return (paise / 100).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
}

export function buildWhatsAppOrderMessage(
  input: WhatsAppOrderMessageInput
): string {
  const itemLines = input.items.map(
    (item, index) =>
      `${index + 1}. ${item.productName} (${item.variantColor} / ${item.variantSize}) x ${item.quantity} - ${formatInr(item.lineTotalPaise)}`
  );

  const addressParts = [
    input.addressLine1,
    input.landmark ? `Landmark: ${input.landmark}` : "",
    [input.city, input.district].filter(Boolean).join(", "),
    `${input.state} - ${input.postalCode}`,
  ].filter(Boolean);

  const lines: string[] = [
    "*NEW ORDER - ZAVIA CASA*",
    `Order ID: *#${input.orderNumber}*`,
    "",
    "*Items:*",
    ...itemLines,
    "",
    `Subtotal: ${formatInr(input.subtotalPaise)}`,
    `Shipping: ${input.shippingPaise === 0 ? "Free" : formatInr(input.shippingPaise)}`,
    `*Order Total: ${formatInr(input.totalPaise)}*`,
    "",
    "*Delivery Details:*",
    `Name: ${input.customerName}`,
    `Phone: ${input.customerPhone}`,
    `Address: ${addressParts.join(", ")}`,
  ];

  if (input.trackingUrl) {
    lines.push("", `Track Order: ${input.trackingUrl}`);
  }

  if (input.storeNote?.trim()) {
    lines.push("", `Note: ${input.storeNote.trim()}`);
  }

  lines.push("", "Please confirm my order and share payment details.");

  return lines.join("\n");
}

export function buildWhatsAppOrderUrl(
  storeNumberDigits: string,
  message: string
): string {
  const digits = normalizeWhatsAppNumber(storeNumberDigits);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
