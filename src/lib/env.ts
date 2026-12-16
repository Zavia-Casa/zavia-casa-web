import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url("NEXT_PUBLIC_SUPABASE_URL must be a valid URL"),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1, "NEXT_PUBLIC_SUPABASE_ANON_KEY is required"),
  NEXT_PUBLIC_SITE_URL: z.string().url("NEXT_PUBLIC_SITE_URL must be a valid URL").optional(),
});

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, "SUPABASE_SERVICE_ROLE_KEY is required"),
  BREVO_API_KEY: z.string().min(1, "BREVO_API_KEY is required"),
  BREVO_SENDER_EMAIL: z.string().email("BREVO_SENDER_EMAIL must be a valid email"),
  CLOUDINARY_CLOUD_NAME: z.string().min(1, "CLOUDINARY_CLOUD_NAME is required"),
  CLOUDINARY_API_KEY: z.string().min(1, "CLOUDINARY_API_KEY is required"),
  CLOUDINARY_API_SECRET: z.string().min(1, "CLOUDINARY_API_SECRET is required"),
  GUEST_TRACKING_SECRET: z.string().min(32, "GUEST_TRACKING_SECRET must be at least 32 characters"),
  CRON_SECRET: z.string().min(16, "CRON_SECRET must be at least 16 characters"),
});

export const OFFICIAL_SITE_URL = "https://zaviacasa.in";

/**
 * Returns the canonical HTTPS production site URL (never localhost or http://).
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (
    raw &&
    raw.startsWith("https://") &&
    !raw.includes("localhost") &&
    !raw.includes("127.0.0.1")
  ) {
    return raw.replace(/^https:\/\/www\./, "https://");
  }
  return OFFICIAL_SITE_URL;
}

export type PublicEnv = z.infer<typeof publicEnvSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

function formatZodIssues(issues: z.ZodIssue[]): string {
  return issues
    .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("; ");
}

/**
 * Reads and validates client-safe NEXT_PUBLIC_* environment variables.
 * Uses explicit property access so Next.js can inline them in browser bundles.
 */
export function getPublicEnv(): PublicEnv {
  const raw = {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL || undefined,
  };

  const parsed = publicEnvSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(`Invalid public environment configuration: ${formatZodIssues(parsed.error.issues)}`);
  }

  return parsed.data;
}

/**
 * Reads and validates server-only environment variables.
 * Throws immediately if invoked in a browser context.
 */
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("Server environment variables cannot be accessed in browser code.");
  }

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(`Invalid server environment configuration: ${formatZodIssues(parsed.error.issues)}`);
  }

  return parsed.data;
}

/**
 * Reads a single required server-only environment variable safely.
 * Useful for stage-specific integrations before all third-party keys are provisioned.
 */
export function requireServerVar<K extends keyof ServerEnv>(key: K): ServerEnv[K] {
  if (typeof window !== "undefined") {
    throw new Error(`Server environment variable ${key} cannot be accessed in browser code.`);
  }

  const fieldSchema = serverEnvSchema.shape[key];
  const parsed = fieldSchema.safeParse(process.env[key]);
  if (!parsed.success) {
    throw new Error(`Missing or invalid server environment variable ${key}: ${formatZodIssues(parsed.error.issues)}`);
  }

  return parsed.data as ServerEnv[K];
}
