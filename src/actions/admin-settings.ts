"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { actionError, actionSuccess, ValidationError } from "@/lib/errors";
import { nonNegativeIntSchema, parseWithSchema } from "@/lib/validations/common";
import type { ActionResult } from "@/types";

const shippingConfigSchema = z.object({
  freeShippingThresholdPaise: nonNegativeIntSchema,
  standardShippingPaise: nonNegativeIntSchema,
});

export async function updateShippingConfigAction(input: {
  freeShippingThresholdPaise: number;
  standardShippingPaise: number;
}): Promise<ActionResult<void>> {
  try {
    const adminUser = await requireAdminUser();
    const parsed = parseWithSchema(shippingConfigSchema, input);
    const admin = createAdminClient();

    const { error } = await admin.from("site_settings").upsert(
      {
        key: "shipping_config",
        value: {
          free_shipping_threshold_paise: parsed.freeShippingThresholdPaise,
          standard_shipping_paise: parsed.standardShippingPaise,
        },
        updated_by: adminUser.id,
      },
      { onConflict: "key" }
    );

    if (error) {
      throw new ValidationError("Unable to save shipping configuration.");
    }

    revalidatePath("/admin/settings");
    revalidatePath("/checkout");
    revalidatePath("/cart");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}
