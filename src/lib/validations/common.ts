import { z } from "zod";
import { ValidationError } from "@/lib/errors";

/**
 * Strips ASCII control characters and trims surrounding whitespace.
 */
export function sanitizeText(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, "").trim();
}

export const sanitizedString = (min = 1, max = 500) =>
  z
    .string()
    .transform(sanitizeText)
    .pipe(
      z
        .string()
        .min(min, `Must be at least ${min} character(s)`)
        .max(max, `Must be at most ${max} character(s)`)
    );

export const uuidSchema = z.string().uuid("Invalid identifier format");

export const emailSchema = z
  .string()
  .transform((v) => sanitizeText(v).toLowerCase())
  .pipe(z.string().email("Please enter a valid email address").max(254));

export const slugSchema = z
  .string()
  .transform((v) => sanitizeText(v).toLowerCase())
  .pipe(
    z
      .string()
      .min(1)
      .max(120)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug format")
  );

export const phoneSchema = z
  .string()
  .transform((v) => {
    const cleaned = sanitizeText(v).replace(/[\s()-]+/g, "");
    return /^0\d{10}$/.test(cleaned) ? cleaned.slice(1) : cleaned;
  })
  .pipe(
    z
      .string()
      .regex(/^\+?[1-9]\d{7,14}$/, "Please enter a valid phone number")
  );

export const nonNegativeIntSchema = z.number().int().min(0);
export const positiveIntSchema = z.number().int().min(1);

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(24),
});

/**
 * Validates input against a Zod schema and throws a structured ValidationError on failure.
 */
export function parseWithSchema<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (!result.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join(".") || "_root";
      if (!fieldErrors[key]) {
        fieldErrors[key] = [];
      }
      fieldErrors[key].push(issue.message);
    }
    throw new ValidationError("Validation failed.", fieldErrors);
  }
  return result.data;
}
