import { z } from "zod";
import {
  emailSchema,
  sanitizedString,
  sanitizeText,
  uuidSchema,
} from "@/lib/validations/common";

export const indianPhoneSchema = z
  .string()
  .transform((v) => sanitizeText(v).replace(/[\s-]/g, ""))
  .pipe(
    z
      .string()
      .regex(
        /^(\+91)?[6-9]\d{9}$/,
        "Enter a valid 10-digit Indian mobile number (e.g. +919876543210)"
      )
  );

export const indianPinCodeSchema = z
  .string()
  .transform((v) => sanitizeText(v))
  .pipe(
    z
      .string()
      .regex(/^[1-9][0-9]{5}$/, "Enter a valid 6-digit Indian PIN code")
  );

export const checkoutItemSchema = z.object({
  variantId: uuidSchema,
  quantity: z.number().int().min(1).max(20),
});

export const optionalCheckoutEmailSchema = z
  .string()
  .optional()
  .transform((v) => sanitizeText(v ?? "").toLowerCase())
  .refine(
    (v) => v === "" || emailSchema.safeParse(v).success,
    "Please enter a valid email address"
  );

export const checkoutSchema = z.object({
  idempotencyKey: uuidSchema,
  fullName: sanitizedString(2, 100),
  email: optionalCheckoutEmailSchema,
  phone: indianPhoneSchema,
  addressLine1: sanitizedString(5, 250),
  landmark: z
    .string()
    .optional()
    .transform((v) => {
      const cleaned = v ? sanitizeText(v) : "";
      return cleaned.length > 0 ? cleaned.slice(0, 150) : null;
    }),
  city: sanitizedString(2, 100),
  district: z
    .string()
    .optional()
    .transform((v) => {
      const cleaned = v ? sanitizeText(v) : "";
      return cleaned.length > 0 ? cleaned.slice(0, 100) : null;
    }),
  state: sanitizedString(2, 100),
  pinCode: indianPinCodeSchema,
  items: z.array(checkoutItemSchema).min(1, "Your cart is empty").max(50),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
