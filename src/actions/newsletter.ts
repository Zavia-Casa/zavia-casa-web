"use server";

import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/server";
import { actionError, actionSuccess, ValidationError } from "@/lib/errors";
import { enforceRateLimit } from "@/lib/rate-limit";
import { emailSchema, parseWithSchema } from "@/lib/validations/common";
import type { ActionResult } from "@/types";

export async function subscribeNewsletterAction(
  email: string
): Promise<ActionResult<{ message: string }>> {
  try {
    const hdrs = await headers();
    const ip =
      hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      hdrs.get("x-real-ip") ||
      "unknown";

    enforceRateLimit(`newsletter:${ip}`, 5, 60_000);

    const cleanEmail = parseWithSchema(emailSchema, email);
    const admin = createAdminClient();

    const { error } = await admin.from("newsletter_subscribers").insert({
      email: cleanEmail,
      status: "subscribed",
    });

    if (error) {
      if (error.code === "23505") {
        // Generic friendly message prevents email enumeration while preventing duplicates
        return actionSuccess({
          message: "You are subscribed to the Zavia Casa early-access list.",
        });
      }
      throw new ValidationError("Unable to subscribe right now. Please try again.");
    }

    return actionSuccess({
      message:
        "Thank you for subscribing. You are on the Zavia Casa early-access list.",
    });
  } catch (error) {
    return actionError(error);
  }
}
