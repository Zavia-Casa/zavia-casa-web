"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { actionError, actionSuccess, ValidationError } from "@/lib/errors";
import {
  parseWithSchema,
  phoneSchema,
  sanitizedString,
  uuidSchema,
} from "@/lib/validations/common";
import type { ActionResult } from "@/types";

export interface UserAddressRecord {
  id: string;
  label: string;
  full_name: string;
  phone: string;
  address_line1: string;
  landmark: string | null;
  city: string;
  district: string;
  state: string;
  postal_code: string;
  is_default: boolean;
}

const addressSchema = z.object({
  id: uuidSchema.optional(),
  label: sanitizedString(1, 40).default("Home"),
  fullName: sanitizedString(2, 100),
  phone: phoneSchema,
  addressLine1: sanitizedString(5, 220),
  landmark: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  city: sanitizedString(2, 80),
  district: sanitizedString(2, 80),
  state: sanitizedString(2, 80),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Please enter a valid 6-digit PIN code"),
  isDefault: z.boolean().default(false),
});

export type SaveUserAddressInput = z.input<typeof addressSchema>;

export async function saveUserAddressAction(
  input: SaveUserAddressInput
): Promise<ActionResult<{ address: UserAddressRecord }>> {
  try {
    const user = await requireAuthenticatedUser();
    const parsed = parseWithSchema(addressSchema, input);
    const supabase = await createClient();

    // Check if user has any addresses yet; make the first one default automatically
    const { count } = await supabase
      .from("user_addresses")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    const shouldBeDefault = parsed.isDefault || (count ?? 0) === 0;

    if (shouldBeDefault) {
      await supabase
        .from("user_addresses")
        .update({ is_default: false })
        .eq("user_id", user.id);
    }

    if (parsed.id) {
      const { data, error } = await supabase
        .from("user_addresses")
        .update({
          label: parsed.label,
          full_name: parsed.fullName,
          phone: parsed.phone,
          address_line1: parsed.addressLine1,
          landmark: parsed.landmark,
          city: parsed.city,
          district: parsed.district,
          state: parsed.state,
          postal_code: parsed.postalCode,
          is_default: shouldBeDefault,
        })
        .eq("id", parsed.id)
        .eq("user_id", user.id)
        .select(
          "id, label, full_name, phone, address_line1, landmark, city, district, state, postal_code, is_default"
        )
        .single();

      if (error || !data) {
        throw new ValidationError("Unable to update address. Please try again.");
      }

      revalidatePath("/account");
      revalidatePath("/checkout");
      return actionSuccess({ address: data });
    }

    const { data, error } = await supabase
      .from("user_addresses")
      .insert({
        user_id: user.id,
        label: parsed.label,
        full_name: parsed.fullName,
        phone: parsed.phone,
        address_line1: parsed.addressLine1,
        landmark: parsed.landmark,
        city: parsed.city,
        district: parsed.district,
        state: parsed.state,
        postal_code: parsed.postalCode,
        is_default: shouldBeDefault,
      })
      .select(
        "id, label, full_name, phone, address_line1, landmark, city, district, state, postal_code, is_default"
      )
      .single();

    if (error || !data) {
      throw new ValidationError("Unable to save address. Please try again.");
    }

    revalidatePath("/account");
    revalidatePath("/checkout");
    return actionSuccess({ address: data });
  } catch (error) {
    return actionError(error);
  }
}

export async function deleteUserAddressAction(
  addressId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuthenticatedUser();
    const cleanId = parseWithSchema(uuidSchema, addressId);
    const supabase = await createClient();

    const { error } = await supabase
      .from("user_addresses")
      .delete()
      .eq("id", cleanId)
      .eq("user_id", user.id);

    if (error) {
      throw new ValidationError("Unable to delete address.");
    }

    revalidatePath("/account");
    revalidatePath("/checkout");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}

export async function setDefaultUserAddressAction(
  addressId: string
): Promise<ActionResult<void>> {
  try {
    const user = await requireAuthenticatedUser();
    const cleanId = parseWithSchema(uuidSchema, addressId);
    const supabase = await createClient();

    await supabase
      .from("user_addresses")
      .update({ is_default: false })
      .eq("user_id", user.id);

    const { error } = await supabase
      .from("user_addresses")
      .update({ is_default: true })
      .eq("id", cleanId)
      .eq("user_id", user.id);

    if (error) {
      throw new ValidationError("Unable to update default address.");
    }

    revalidatePath("/account");
    revalidatePath("/checkout");
    return actionSuccess(undefined);
  } catch (error) {
    return actionError(error);
  }
}

