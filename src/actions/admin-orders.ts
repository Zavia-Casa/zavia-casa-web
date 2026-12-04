"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import {
  COURIER_PARTNERS,
  isValidOrderStatusTransition,
  type AdminOrderStatus,
} from "@/lib/admin/order-rules";
import {
  enqueueOrderStatusEmail,
  processEmailOutboxBatch,
} from "@/lib/brevo";
import {
  actionError,
  actionSuccess,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import {
  parseWithSchema,
  sanitizedString,
  uuidSchema,
} from "@/lib/validations/common";
import type { ActionResult } from "@/types";

const updateOrderStatusSchema = z
  .object({
    orderId: uuidSchema,
    toStatus: z.enum([
      "pending",
      "confirmed",
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "refunded",
    ]),
    courierName: z.enum(COURIER_PARTNERS).optional(),
    trackingId: z.string().trim().max(100).optional(),
    trackingUrl: z.string().trim().max(500).optional(),
    note: z.string().trim().max(300).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.toStatus === "shipped") {
      if (!val.courierName) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Courier partner is required when marking an order as shipped.",
          path: ["courierName"],
        });
      }
      if (!val.trackingId || val.trackingId.length < 4) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "A valid tracking ID (min 4 characters) is required.",
          path: ["trackingId"],
        });
      }
      if (!val.trackingUrl) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "A valid tracking URL is required.",
          path: ["trackingUrl"],
        });
      } else {
        try {
          const parsedUrl = new URL(val.trackingUrl);
          if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
            throw new Error("Invalid protocol");
          }
        } catch {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Tracking URL must be a valid http/https URL.",
            path: ["trackingUrl"],
          });
        }
      }
    }
  });

export async function updateOrderStatusAction(input: {
  orderId: string;
  toStatus: AdminOrderStatus;
  courierName?: string;
  trackingId?: string;
  trackingUrl?: string;
  note?: string;
}): Promise<ActionResult<{ orderStatus: string; emailSent: number; emailFailed: number }>> {
  try {
    const adminUser = await requireAdminUser();
    const parsed = parseWithSchema(updateOrderStatusSchema, input);
    const admin = createAdminClient();

    const { data: order } = await admin
      .from("orders")
      .select(
        "id, order_number, customer_name, customer_email, total_paise, order_status, courier_name, tracking_id, tracking_url"
      )
      .eq("id", parsed.orderId)
      .maybeSingle();

    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    const fromStatus = order.order_status as AdminOrderStatus;
    if (!isValidOrderStatusTransition(fromStatus, parsed.toStatus)) {
      throw new ValidationError(
        `Invalid status transition from "${fromStatus}" to "${parsed.toStatus}".`
      );
    }

    const nextCourier =
      parsed.toStatus === "shipped"
        ? (parsed.courierName ?? null)
        : order.courier_name;
    const nextTrackingId =
      parsed.toStatus === "shipped"
        ? (parsed.trackingId ?? null)
        : order.tracking_id;
    const nextTrackingUrl =
      parsed.toStatus === "shipped"
        ? (parsed.trackingUrl ?? null)
        : order.tracking_url;

    const { error: updateErr } = await admin
      .from("orders")
      .update({
        order_status: parsed.toStatus,
        courier_name: nextCourier,
        tracking_id: nextTrackingId,
        tracking_url: nextTrackingUrl,
      })
      .eq("id", order.id);

    if (updateErr) {
      throw new ValidationError("Unable to update order status.");
    }

    await admin.from("order_status_history").insert({
      order_id: order.id,
      from_status: fromStatus,
      to_status: parsed.toStatus,
      note:
        parsed.note?.trim() ||
        (parsed.toStatus === "shipped"
          ? `Shipped via ${nextCourier} (${nextTrackingId})`
          : `Status updated to ${parsed.toStatus}`),
      changed_by: adminUser.id,
    });

    // Enqueue deduplicated email ONLY after database commit succeeds
    let emailSent = 0;
    let emailFailed = 0;
    try {
      await enqueueOrderStatusEmail({
        orderId: order.id,
        recipientEmail: order.customer_email,
        payload: {
          orderNumber: order.order_number,
          customerName: order.customer_name,
          totalPaise: order.total_paise,
          status: parsed.toStatus,
          courierName: nextCourier,
          trackingId: nextTrackingId,
          trackingUrl: nextTrackingUrl,
        },
      });

      if (process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL) {
        const res = await processEmailOutboxBatch(5);
        emailSent = res.sent;
        emailFailed = res.failed;
      }
    } catch {
      // Outbox errors never roll back committed order status updates
    }

    revalidatePath("/admin");
    revalidatePath("/admin/orders");
    revalidatePath(`/admin/orders/${order.id}`);

    return actionSuccess({
      orderStatus: parsed.toStatus,
      emailSent,
      emailFailed,
    });
  } catch (error) {
    return actionError(error);
  }
}

export async function retryEmailOutboxAction(): Promise<
  ActionResult<{ sent: number; failed: number }>
> {
  try {
    await requireAdminUser();
    const res = await processEmailOutboxBatch(20);
    revalidatePath("/admin");
    revalidatePath("/admin/settings");
    return actionSuccess(res);
  } catch (error) {
    return actionError(error);
  }
}

export async function updateOrderTrackingNoteAction(input: {
  orderId: string;
  note: string;
}): Promise<ActionResult<void>> {
  try {
    const adminUser = await requireAdminUser();
    const orderId = parseWithSchema(uuidSchema, input.orderId);
    const note = parseWithSchema(sanitizedString(2, 300), input.note);
    const admin = createAdminClient();

    const { data: order } = await admin
      .from("orders")
      .select("order_status")
      .eq("id", orderId)
      .maybeSingle();

    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    await admin.from("order_status_history").insert({
      order_id: orderId,
      from_status: order.order_status,
      to_status: order.order_status,
      note,
      changed_by: adminUser.id,
    });

    revalidatePath(`/admin/orders/${orderId}`);
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}
