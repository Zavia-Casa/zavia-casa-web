import { requireServerVar } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";
import type { Json } from "@/types/database";

export interface OrderEmailPayload {
  orderNumber: string;
  customerName: string;
  totalPaise: number;
  status: string;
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

export function buildOrderStatusEmailTemplate(payload: OrderEmailPayload): {
  subject: string;
  htmlContent: string;
} {
  const orderNum = escapeHtml(payload.orderNumber);
  const name = escapeHtml(payload.customerName || "Customer");
  const totalInr = (payload.totalPaise / 100).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

  let headline = `Order Update — ${orderNum}`;
  let bodyLine = `Your order #${orderNum} status has been updated to <strong>${escapeHtml(payload.status)}</strong>.`;

  if (payload.status === "confirmed") {
    headline = `Order Confirmed — ${orderNum}`;
    bodyLine = `Thank you for your order! Your ZAVIA CASA order #${orderNum} (${totalInr}) has been confirmed and is being prepared.`;
  } else if (payload.status === "processing") {
    headline = `Order In Preparation — ${orderNum}`;
    bodyLine = `Your ZAVIA CASA order #${orderNum} is now being packed with care.`;
  } else if (payload.status === "shipped") {
    headline = `Order Shipped — ${orderNum}`;
    bodyLine = `Great news! Your ZAVIA CASA order #${orderNum} has been dispatched.`;
  } else if (payload.status === "delivered") {
    headline = `Order Delivered — ${orderNum}`;
    bodyLine = `Your ZAVIA CASA order #${orderNum} has been delivered. We hope you enjoy your pieces.`;
  } else if (payload.status === "cancelled") {
    headline = `Order Cancelled — ${orderNum}`;
    bodyLine = `Your ZAVIA CASA order #${orderNum} has been cancelled. Any eligible refund will be processed promptly.`;
  }

  const trackingBlock =
    payload.status === "shipped" && payload.trackingId
      ? `<div style="margin:16px 0;padding:12px 16px;background:#f3ede5;border:1px solid #e5ddd2;border-radius:6px;">
          <p style="margin:0 0 4px 0;font-size:13px;"><strong>Courier:</strong> ${escapeHtml(payload.courierName || "Courier")}</p>
          <p style="margin:0 0 4px 0;font-size:13px;"><strong>Tracking ID:</strong> ${escapeHtml(payload.trackingId)}</p>
          ${
            payload.trackingUrl
              ? `<p style="margin:6px 0 0 0;font-size:13px;"><a href="${escapeHtml(payload.trackingUrl)}" style="color:#2e2018;">Track Your Shipment &rarr;</a></p>`
              : ""
          }
        </div>`
      : "";

  const htmlContent = `
    <div style="font-family:Georgia,serif;background:#f8f4ee;padding:24px;color:#241710;">
      <div style="max-width:560px;margin:0 auto;background:#fbf9f6;border:1px solid #e5ddd2;border-radius:8px;padding:28px;">
        <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#7a6658;">ZAVIA CASA — Fashion &amp; Intimates</p>
        <h1 style="margin:10px 0 16px 0;font-size:24px;font-weight:normal;">${headline}</h1>
        <p style="font-family:sans-serif;font-size:14px;line-height:1.6;">Hello ${name},</p>
        <p style="font-family:sans-serif;font-size:14px;line-height:1.6;">${bodyLine}</p>
        ${trackingBlock}
        <p style="font-family:sans-serif;font-size:12px;color:#7a6658;margin-top:24px;">
          Order Total: ${escapeHtml(totalInr)}
        </p>
      </div>
    </div>
  `;

  return { subject: headline, htmlContent };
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

  const subject = "Your Zavia Casa Password Reset OTP";
  const htmlContent = `
    <div style="font-family:Georgia,serif;background:#f8f4ee;padding:24px;color:#241710;">
      <div style="max-width:560px;margin:0 auto;background:#fbf9f6;border:1px solid #e5ddd2;border-radius:8px;padding:28px;">
        <p style="margin:0;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#7a6658;">ZAVIA CASA — Password Recovery</p>
        <h1 style="margin:10px 0 16px 0;font-size:24px;font-weight:normal;">Verify Your Identity</h1>
        <p style="font-family:sans-serif;font-size:14px;line-height:1.6;">Hello ${name},</p>
        <p style="font-family:sans-serif;font-size:14px;line-height:1.6;">
          Use the following one-time verification code to reset your Zavia Casa account password:
        </p>
        <div style="margin:20px 0;padding:16px;background:#f3ede5;border:1px solid #e5ddd2;border-radius:6px;text-align:center;">
          <span style="font-family:monospace;font-size:28px;font-weight:bold;letter-spacing:6px;color:#2e2018;">${otp}</span>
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

  const admin = createAdminClient();
  const dedupKey = `${params.orderId}:${params.payload.status}`;
  const { subject } = buildOrderStatusEmailTemplate(params.payload);

  const { error } = await admin.from("email_outbox").insert({
    recipient_email: recipient,
    template_key: `order_${params.payload.status}`,
    subject,
    payload: params.payload as unknown as Json,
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
    .select("id, recipient_email, subject, payload, attempts")
    .in("status", ["pending", "failed"])
    .lt("attempts", 3)
    .order("scheduled_at", { ascending: true })
    .limit(limit);

  let sent = 0;
  let failed = 0;

  for (const row of rows ?? []) {
    try {
      const payload = row.payload as unknown as OrderEmailPayload;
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
