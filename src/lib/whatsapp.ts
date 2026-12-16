export interface WhatsAppConfig {
  number: string;
  enabled: boolean;
  storeNote: string;
}

export interface WhatsAppOrderItemSummary {
  productName: string;
  productCode?: string | null;
  variantColor: string;
  variantSize: string;
  quantity: number;
  lineTotalPaise: number;
}

export interface WhatsAppOrderMessageInput {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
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
  storeNote?: string | null;
}

export interface DirectWhatsAppProductInput {
  productName: string;
  productCode?: string | null;
  variantColor: string;
  variantSize: string;
  quantity: number;
  unitPricePaise: number;
  totalPaise: number;
  productUrl?: string | null;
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
  const itemLines = input.items.flatMap((item, index) => [
    `${index + 1}. *${item.productName}*`,
    ...(item.productCode?.trim() ? [`   Product Code: ${item.productCode.trim()}`] : []),
    `   Color: ${item.variantColor} | Size: ${item.variantSize} | Qty: ${item.quantity}`,
    `   Amount: ${formatInr(item.lineTotalPaise)}`,
  ]);

  const lines: string[] = [
    "*ZAVIA CASA — NEW WHATSAPP ORDER*",
    `Order ID: *#${input.orderNumber}*`,
    "",
    "*Product Details:*",
    ...itemLines,
    "",
    "*Order Summary:*",
    `Subtotal: ${formatInr(input.subtotalPaise)}`,
    `Shipping: ${input.shippingPaise === 0 ? "Free" : formatInr(input.shippingPaise)}`,
    `*Total Payable: ${formatInr(input.totalPaise)}*`,
    "",
    "*Client Details:*",
    `Name: ${input.customerName}`,
    `Mobile: ${input.customerPhone}`,
  ];

  if (input.customerEmail?.trim()) {
    lines.push(`Email: ${input.customerEmail.trim()}`);
  }

  lines.push(`Address: ${input.addressLine1}`);
  if (input.landmark?.trim()) {
    lines.push(`Landmark: ${input.landmark.trim()}`);
  }
  lines.push(
    `City: ${input.city}${input.district?.trim() ? `, ${input.district.trim()}` : ""}`
  );
  lines.push(`State: ${input.state}`);
  lines.push(`PIN Code: ${input.postalCode}`);

  if (input.storeNote?.trim()) {
    lines.push("", `Note: ${input.storeNote.trim()}`);
  }

  lines.push("", "Please confirm my order and share payment details.");

  return lines.join("\n");
}

export function buildDirectWhatsAppProductMessage(
  input: DirectWhatsAppProductInput
): string {
  const lines: string[] = [
    "*ZAVIA CASA — PRODUCT ORDER*",
    "",
    `*${input.productName}*`,
  ];

  if (input.productCode?.trim()) {
    lines.push(`Product Code: ${input.productCode.trim()}`);
  }

  lines.push(
    `Color: ${input.variantColor} | Size: ${input.variantSize}`,
    `Quantity: ${input.quantity}`,
    `Price: ${formatInr(input.unitPricePaise)}`,
    `*Total Amount: ${formatInr(input.totalPaise)}*`
  );

  if (input.productUrl?.trim()) {
    lines.push(`Product Link: ${input.productUrl.trim()}`);
  }

  if (input.storeNote?.trim()) {
    lines.push("", `Note: ${input.storeNote.trim()}`);
  }

  lines.push(
    "",
    "Hi, I would like to order this product. Please confirm availability and share payment details."
  );

  return lines.join("\n");
}

export function buildDirectWhatsAppProductUrl(
  storeNumberDigits: string,
  input: DirectWhatsAppProductInput
): string {
  return buildWhatsAppOrderUrl(
    storeNumberDigits,
    buildDirectWhatsAppProductMessage(input)
  );
}

export function buildWhatsAppOrderUrl(
  storeNumberDigits: string,
  message: string
): string {
  const digits = normalizeWhatsAppNumber(storeNumberDigits);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
