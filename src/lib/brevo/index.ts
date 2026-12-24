import { getSiteUrl, requireServerVar } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

export interface OrderEmailItem {
  productName: string;
  variantSize: string;
  variantColor: string;
  sku?: string | null;
  quantity: number;
  unitPricePaise: number;
  lineTotalPaise: number;
}

export interface OrderEmailPayload {
  orderNumber: string;
  customerName: string;
  totalPaise: number;
  status: string;
  subtotalPaise?: number;
  discountPaise?: number;
  shippingPaise?: number;
  shippingAddress?: string | null;
  items?: OrderEmailItem[];
  courierName?: string | null;
  trackingId?: string | null;
  trackingUrl?: string | null;
  trackingPath?: string | null;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatInr(paise: number): string {
  return (paise / 100).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });
}

function getStatusMeta(status: string, orderNum: string, totalInr: string) {
  switch (status) {
    case "confirmed":
      return {
        badgeLabel: "Confirmed",
        badgeBg: "#E8EFE6",
        badgeColor: "#2F5233",
        headline: `Order Confirmed — ${orderNum}`,
        bodyLine: `Thank you for shopping with us! Your ZAVIA CASA order <strong>#${orderNum}</strong> (${escapeHtml(totalInr)}) has been confirmed and is being prepared.`,
      };
    case "processing":
      return {
        badgeLabel: "In Preparation",
        badgeBg: "#F3EDE5",
        badgeColor: "#5C4033",
        headline: `Order In Preparation — ${orderNum}`,
        bodyLine: `Your ZAVIA CASA order <strong>#${orderNum}</strong> is now being packed with care.`,
      };
    case "shipped":
      return {
        badgeLabel: "Shipped",
        badgeBg: "#E7EFF6",
        badgeColor: "#1F4E78",
        headline: `Order Shipped — ${orderNum}`,
        bodyLine: `Great news! Your ZAVIA CASA order <strong>#${orderNum}</strong> has been dispatched and is on its way to you.`,
      };
    case "delivered":
      return {
        badgeLabel: "Delivered",
        badgeBg: "#E8EFE6",
        badgeColor: "#2F5233",
        headline: `Order Delivered — ${orderNum}`,
        bodyLine: `Your ZAVIA CASA order <strong>#${orderNum}</strong> has been delivered. We hope you love your pieces.`,
      };
    case "cancelled":
      return {
        badgeLabel: "Cancelled",
        badgeBg: "#F6EAE7",
        badgeColor: "#8A2C2C",
        headline: `Order Cancelled — ${orderNum}`,
        bodyLine: `Your ZAVIA CASA order <strong>#${orderNum}</strong> has been cancelled. Any eligible refund will be processed promptly.`,
      };
    default:
      return {
        badgeLabel: status.replaceAll("_", " "),
        badgeBg: "#F3EDE5",
        badgeColor: "#5C4033",
        headline: `Order Update — ${orderNum}`,
        bodyLine: `Your ZAVIA CASA order <strong>#${orderNum}</strong> status has been updated to <strong>${escapeHtml(status.replaceAll("_", " "))}</strong>.`,
      };
  }
}

export function buildOrderStatusEmailTemplate(payload: OrderEmailPayload): {
  subject: string;
  htmlContent: string;
} {
  const orderNum = escapeHtml(payload.orderNumber);
  const name = escapeHtml(payload.customerName || "Customer");
  const totalInr = formatInr(payload.totalPaise);
  const siteUrl = getSiteUrl();
  const trackUrl = payload.trackingPath
    ? `${siteUrl}${payload.trackingPath}`
    : `${siteUrl}/orders/track`;

  const meta = getStatusMeta(payload.status, orderNum, totalInr);

  const trackingBlock =
    payload.status === "shipped" && payload.trackingId
      ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;background:#F3EDE5;border:1px solid #E5DDD2;border-radius:8px;">
          <tr>
            <td style="padding:16px 18px;font-family:sans-serif;font-size:13px;line-height:1.6;color:#241710;">
              <p style="margin:0 0 6px 0;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#7A6658;font-weight:bold;">Shipment Details</p>
              <p style="margin:0 0 6px 0;"><strong>Courier:</strong> ${escapeHtml(payload.courierName || "Courier")}</p>
              <p style="margin:0 0 4px 0;"><strong>Tracking ID:</strong></p>
              <div style="margin:0 0 10px 0;">
                <span style="display:inline-block;padding:6px 12px;background:#FBF9F6;border:1px dashed #B8A99A;border-radius:5px;font-family:monospace;font-size:14px;font-weight:bold;letter-spacing:0.6px;color:#241710;user-select:all;-webkit-user-select:all;">${escapeHtml(payload.trackingId)}</span>
                <span style="display:inline-block;margin-left:8px;font-size:11px;color:#7A6658;">(Tap or click ID to copy)</span>
              </div>
              ${
                payload.trackingUrl
                  ? `<a href="${escapeHtml(payload.trackingUrl)}" style="display:inline-block;padding:9px 16px;background:#3E2723;color:#FBF9F6;text-decoration:none;border-radius:5px;font-size:12px;font-weight:bold;">Track Your Shipment &rarr;</a>`
                  : ""
              }
            </td>
          </tr>
        </table>`
      : "";

  const items = payload.items ?? [];
  const itemsRowsHtml = items
    .map((item) => {
      const variantParts = [item.variantColor, item.variantSize]
        .filter((v) => v && v.trim().length > 0)
        .map((v) => escapeHtml(v))
        .join(" &bull; ");
      const skuText = item.sku ? ` &middot; SKU: ${escapeHtml(item.sku)}` : "";

      return `
        <tr>
          <td style="padding:12px 0;border-bottom:1px solid #EFE8DF;font-family:sans-serif;vertical-align:top;">
            <p style="margin:0;font-size:13px;font-weight:600;color:#241710;">${escapeHtml(item.productName)}</p>
            <p style="margin:3px 0 0 0;font-size:11.5px;color:#7A6658;">${variantParts}${skuText}</p>
          </td>
          <td style="padding:12px 8px;border-bottom:1px solid #EFE8DF;font-family:sans-serif;font-size:12.5px;color:#5C4033;text-align:center;vertical-align:top;white-space:nowrap;">
            &times;${item.quantity}
          </td>
          <td style="padding:12px 0;border-bottom:1px solid #EFE8DF;font-family:sans-serif;font-size:13px;font-weight:600;color:#241710;text-align:right;vertical-align:top;white-space:nowrap;">
            ${escapeHtml(formatInr(item.lineTotalPaise))}
          </td>
        </tr>`;
    })
    .join("");

  const itemsSectionHtml =
    items.length > 0
      ? `<div style="margin:22px 0 0 0;">
          <p style="margin:0 0 8px 0;font-family:sans-serif;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#7A6658;font-weight:bold;">Order Items</p>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #E5DDD2;">
            ${itemsRowsHtml}
          </table>
        </div>`
      : "";

  const subtotalRow =
    typeof payload.subtotalPaise === "number"
      ? `<tr>
          <td style="padding:4px 0;font-family:sans-serif;font-size:12.5px;color:#7A6658;">Subtotal</td>
          <td style="padding:4px 0;font-family:sans-serif;font-size:12.5px;color:#241710;text-align:right;">${escapeHtml(formatInr(payload.subtotalPaise))}</td>
        </tr>`
      : "";

  const discountRow =
    typeof payload.discountPaise === "number" && payload.discountPaise > 0
      ? `<tr>
          <td style="padding:4px 0;font-family:sans-serif;font-size:12.5px;color:#2F5233;">Discount</td>
          <td style="padding:4px 0;font-family:sans-serif;font-size:12.5px;color:#2F5233;text-align:right;">-${escapeHtml(formatInr(payload.discountPaise))}</td>
        </tr>`
      : "";

  const shippingRow =
    typeof payload.shippingPaise === "number"
      ? `<tr>
          <td style="padding:4px 0;font-family:sans-serif;font-size:12.5px;color:#7A6658;">Shipping</td>
          <td style="padding:4px 0;font-family:sans-serif;font-size:12.5px;color:#241710;text-align:right;">${payload.shippingPaise === 0 ? "Free" : escapeHtml(formatInr(payload.shippingPaise))}</td>
        </tr>`
      : "";

  const totalsBlock = `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0 0 0;background:#F8F4EE;border:1px solid #E5DDD2;border-radius:8px;">
      <tr>
        <td style="padding:14px 16px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
            ${subtotalRow}
            ${discountRow}
            ${shippingRow}
            <tr>
              <td style="padding:8px 0 0 0;border-top:1px solid #E5DDD2;font-family:sans-serif;font-size:13.5px;font-weight:bold;color:#241710;">Order Total</td>
              <td style="padding:8px 0 0 0;border-top:1px solid #E5DDD2;font-family:sans-serif;font-size:14px;font-weight:bold;color:#241710;text-align:right;">${escapeHtml(totalInr)}</td>
            </tr>
          </table>
        </td>
      </tr>
    </table>`;

  const shippingAddressBlock = payload.shippingAddress
    ? `<div style="margin:18px 0 0 0;padding:12px 16px;background:#F8F4EE;border:1px solid #E5DDD2;border-radius:8px;">
        <p style="margin:0 0 4px 0;font-family:sans-serif;font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#7A6658;font-weight:bold;">Delivery Address</p>
        <p style="margin:0;font-family:sans-serif;font-size:12.5px;line-height:1.5;color:#241710;">${escapeHtml(payload.shippingAddress)}</p>
      </div>`
    : "";

  const htmlContent = `
    <div style="margin:0;padding:0;color:#241710;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#FBF9F6;border:1px solid #E5DDD2;border-radius:10px;overflow:hidden;">
        <tr>
          <td style="padding:24px 28px 18px 28px;border-bottom:1px solid #EFE8DF;background:#F8F4EE;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
              <tr>
                <td>
                  <img
                    src="${escapeHtml(siteUrl)}/logo/logo.png"
                    alt="ZAVIA CASA — Fashion &amp; Intimates"
                    width="64"
                    height="58"
                    style="display:block;height:52px;width:auto;border:0;outline:none;"
                  />
                </td>
                <td style="text-align:right;vertical-align:middle;">
                  <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:${meta.badgeBg};color:${meta.badgeColor};font-family:sans-serif;font-size:11px;font-weight:bold;text-transform:uppercase;letter-spacing:0.8px;">
                    ${escapeHtml(meta.badgeLabel)}
                  </span>
                </td>
              </tr>
            </table>
          </td>
        </tr>

        <tr>
          <td style="padding:26px 28px;">
            <p style="margin:0 0 6px 0;font-family:sans-serif;font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#7A6658;">Order #${orderNum}</p>
            <h1 style="margin:0 0 16px 0;font-family:Georgia,serif;font-size:24px;font-weight:normal;color:#241710;">${meta.headline}</h1>
            <p style="margin:0 0 10px 0;font-family:sans-serif;font-size:14px;line-height:1.6;color:#241710;">Hello ${name},</p>
            <p style="margin:0;font-family:sans-serif;font-size:14px;line-height:1.6;color:#3A2B22;">${meta.bodyLine}</p>

            ${trackingBlock}
            ${itemsSectionHtml}
            ${totalsBlock}
            ${shippingAddressBlock}

            <div style="margin:24px 0 0 0;text-align:center;">
              <a href="${escapeHtml(trackUrl)}" style="display:inline-block;padding:11px 22px;background:#3E2723;color:#FBF9F6;text-decoration:none;border-radius:6px;font-family:sans-serif;font-size:12.5px;font-weight:bold;letter-spacing:0.5px;">
                View Order Status
              </a>
            </div>
          </td>
        </tr>

        <tr>
          <td style="padding:18px 28px;border-top:1px solid #EFE8DF;background:#F8F4EE;text-align:center;">
            <p style="margin:0;font-family:sans-serif;font-size:11.5px;color:#7A6658;line-height:1.5;">
              Thank you for choosing ZAVIA CASA. For any assistance, visit <a href="${escapeHtml(siteUrl)}/contact" style="color:#3E2723;text-decoration:underline;">zaviacasa.in/contact</a>.
            </p>
          </td>
        </tr>
      </table>
    </div>
  `;

  return { subject: meta.headline, htmlContent };
}

export function buildPasswordResetOtpEmailTemplate(params: {
  recipientName?: string;
  otp: string;
}): {
  subject: string;
  htmlContent: string;
} {
  const name = escapeHtml(params.recipientName?.trim() || "Customer");
  const otp = escapeHtml(params.otp.trim());
  const siteUrl = getSiteUrl();

  const subject = "Your Zavia Casa Password Reset OTP";
  const htmlContent = `
    <div style="font-family:Georgia,serif;margin:0;padding:0;color:#241710;">
      <div style="max-width:560px;margin:0 auto;background:#fbf9f6;border:1px solid #e5ddd2;border-radius:8px;padding:28px;">
        <img
          src="${escapeHtml(siteUrl)}/logo/logo.png"
          alt="ZAVIA CASA — Fashion &amp; Intimates"
          width="64"
          height="58"
          style="display:block;height:52px;width:auto;margin:0 0 14px 0;border:0;outline:none;"
        />
        <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#7a6658;">ZAVIA CASA — Password Recovery</p>
        <h1 style="margin:10px 0 16px 0;font-size:24px;font-weight:normal;">Verify Your Identity</h1>
        <p style="font-family:sans-serif;font-size:14px;line-height:1.6;">Hello ${name},</p>
        <p style="font-family:sans-serif;font-size:14px;line-height:1.6;">
          Use the following one-time verification code to reset your Zavia Casa account password:
        </p>
        <div style="margin:20px 0;padding:16px;background:#f3ede5;border:1px solid #e5ddd2;border-radius:6px;text-align:center;">
          <span style="font-family:monospace;font-size:28px;font-weight:bold;letter-spacing:6px;color:#2e2018;user-select:all;-webkit-user-select:all;">${otp}</span>
        </div>
        <p style="font-family:sans-serif;font-size:12px;color:#7a6658;line-height:1.6;">
          Enter this code on the Forgot Password screen to set a new password. If you did not request a password reset, you can safely ignore this email.
        </p>
      </div>
    </div>
  `;

  return { subject, htmlContent };
}

export async function sendBrevoTransactionalEmail(params: {
  toEmail: string;
  toName: string;
  subject: string;
  htmlContent: string;
}): Promise<void> {
  const apiKey = requireServerVar("BREVO_API_KEY");
  const senderEmail = requireServerVar("BREVO_SENDER_EMAIL");

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": apiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: "ZAVIA CASA", email: senderEmail },
      to: [{ email: params.toEmail, name: params.toName || params.toEmail }],
      subject: params.subject,
      htmlContent: params.htmlContent,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(`Brevo API error (${response.status}): ${errText.slice(0, 200)}`);
  }
}

async function hydrateOrderEmailPayload(
  orderId: string,
  basePayload: OrderEmailPayload
): Promise<OrderEmailPayload> {
  if (basePayload.items && basePayload.items.length > 0) {
    return basePayload;
  }

  const admin = createAdminClient();
  const [{ data: orderRow }, { data: itemRows }] = await Promise.all([
    admin
      .from("orders")
      .select(
        "order_number, customer_name, subtotal_paise, discount_paise, shipping_paise, total_paise, shipping_address_line1, shipping_address_line2, shipping_city, shipping_state, shipping_postal_code"
      )
      .eq("id", orderId)
      .maybeSingle(),
    admin
      .from("order_items")
      .select(
        "product_name, variant_size, variant_color, sku, unit_price_paise, quantity, line_total_paise"
      )
      .eq("order_id", orderId)
      .order("created_at", { ascending: true }),
  ]);

  const addressParts = orderRow
    ? [
        orderRow.shipping_address_line1,
        orderRow.shipping_address_line2,
        [orderRow.shipping_city, orderRow.shipping_state]
          .filter(Boolean)
          .join(", "),
        orderRow.shipping_postal_code,
      ].filter((p): p is string => Boolean(p && p.trim()))
    : [];

  return {
    ...basePayload,
    orderNumber: basePayload.orderNumber || orderRow?.order_number || "",
    customerName: basePayload.customerName || orderRow?.customer_name || "Customer",
    totalPaise: basePayload.totalPaise ?? orderRow?.total_paise ?? 0,
    subtotalPaise: basePayload.subtotalPaise ?? orderRow?.subtotal_paise,
    discountPaise: basePayload.discountPaise ?? orderRow?.discount_paise,
    shippingPaise: basePayload.shippingPaise ?? orderRow?.shipping_paise,
    shippingAddress:
      basePayload.shippingAddress ??
      (addressParts.length > 0 ? addressParts.join(", ") : null),
    items: (itemRows ?? []).map((item) => ({
      productName: item.product_name,
      variantSize: item.variant_size,
      variantColor: item.variant_color,
      sku: item.sku,
      quantity: item.quantity,
      unitPricePaise: item.unit_price_paise,
      lineTotalPaise: item.line_total_paise,
    })),
  };
}

/**
 * Enqueues an order status email in email_outbox after DB commit.
 * Deduplicates by dedup_key = `${orderId}:${status}` so retries never double-send.
 */
export async function enqueueOrderStatusEmail(params: {
  orderId: string;
  recipientEmail: string;
  payload: OrderEmailPayload;
}): Promise<{ enqueued: boolean; deduplicated: boolean }> {
  const recipient = params.recipientEmail?.trim();
  if (!recipient || !recipient.includes("@")) {
    return { enqueued: false, deduplicated: false };
  }

  const enrichedPayload = await hydrateOrderEmailPayload(
    params.orderId,
    params.payload
  );

  const admin = createAdminClient();
  const dedupKey = `${params.orderId}:${enrichedPayload.status}`;
  const { subject } = buildOrderStatusEmailTemplate(enrichedPayload);

  const { error } = await admin.from("email_outbox").insert({
    recipient_email: recipient,
    template_key: `order_${enrichedPayload.status}`,
    subject,
    payload: enrichedPayload as unknown as Json,
    status: "pending",
    dedup_key: dedupKey,
  });

  if (error) {
    if (error.code === "23505") {
      return { enqueued: false, deduplicated: true };
    }
    throw error;
  }

  return { enqueued: true, deduplicated: false };
}

/**
 * Processes pending or retryable failed outbox items safely.
 */
export async function processEmailOutboxBatch(limit = 10): Promise<{
  sent: number;
  failed: number;
}> {
  const admin = createAdminClient();
  const { data: rows } = await admin
    .from("email_outbox")
    .select("id, recipient_email, template_key, subject, payload, attempts")
    .in("status", ["pending", "failed"])
    .lt("attempts", 3)
    .order("scheduled_at", { ascending: true })
    .limit(limit);

  let sent = 0;
  let failed = 0;

  for (const row of rows ?? []) {
    try {
      const rawPayload = row.payload as unknown as Partial<OrderEmailPayload> & {
        order_id?: string;
        order_number?: string;
        customer_name?: string;
        total_paise?: number;
      };
      const basePayload: OrderEmailPayload = {
        ...rawPayload,
        orderNumber: rawPayload.orderNumber || rawPayload.order_number || "",
        customerName:
          rawPayload.customerName || rawPayload.customer_name || "Customer",
        totalPaise: rawPayload.totalPaise ?? rawPayload.total_paise ?? 0,
        status:
          rawPayload.status ||
          (row.template_key === "order_confirmation"
            ? "confirmed"
            : row.template_key.replace(/^order_/, "")),
      };

      const payload =
        (!basePayload.items || basePayload.items.length === 0) &&
        rawPayload.order_id
          ? await hydrateOrderEmailPayload(rawPayload.order_id, basePayload)
          : basePayload;

      const { htmlContent } = buildOrderStatusEmailTemplate(payload);

      await sendBrevoTransactionalEmail({
        toEmail: row.recipient_email,
        toName: payload.customerName ?? row.recipient_email,
        subject: row.subject,
        htmlContent,
      });

      await admin
        .from("email_outbox")
        .update({
          status: "sent",
          sent_at: new Date().toISOString(),
          attempts: row.attempts + 1,
          last_error: null,
        })
        .eq("id", row.id);

      sent += 1;
    } catch (err) {
      const message =
        err instanceof Error ? err.message.slice(0, 300) : "Email send failed";
      await admin
        .from("email_outbox")
        .update({
          status: "failed",
          attempts: row.attempts + 1,
          last_error: message,
        })
        .eq("id", row.id);

      failed += 1;
    }
  }

  return { sent, failed };
}
