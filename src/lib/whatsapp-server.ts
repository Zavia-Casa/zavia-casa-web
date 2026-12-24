import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicAnonClient } from "@/lib/supabase/public";
import { createAdminClient } from "@/lib/supabase/server";
import {
  tryNormalizeWhatsAppNumber,
  type WhatsAppConfig,
} from "@/lib/whatsapp";

export function parseWhatsAppConfigRecord(raw: unknown): WhatsAppConfig | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const rawNumber =
    typeof record.whatsapp_number === "string" ? record.whatsapp_number : "";
  const normalized = rawNumber ? tryNormalizeWhatsAppNumber(rawNumber) : null;

  if (!normalized) {
    return null;
  }

  return {
    number: normalized,
    enabled: record.enabled !== false,
    storeNote:
      typeof record.store_note === "string" ? record.store_note.trim() : "",
  };
}

/**
 * Reads the store's WhatsApp order configuration from site_settings.
 * Uses the admin client when SUPABASE_SERVICE_ROLE_KEY is present so reads
 * continue working seamlessly before RLS migration 0002 is applied.
 */
async function fetchWhatsAppConfigCached(): Promise<WhatsAppConfig | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag("whatsapp-config");

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return null;
  }

  const client = process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createAdminClient()
    : createPublicAnonClient();

  if (!client) return null;

  const { data, error } = await client
    .from("site_settings")
    .select("value")
    .eq("key", "whatsapp_config")
    .maybeSingle();

  if (error || !data?.value) {
    return null;
  }

  return parseWhatsAppConfigRecord(data.value);
}

export const getWhatsAppConfig = cache(fetchWhatsAppConfigCached);
