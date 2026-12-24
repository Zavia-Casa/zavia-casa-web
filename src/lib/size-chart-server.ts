import { cache } from "react";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicAnonClient } from "@/lib/supabase/public";
import { createAdminClient } from "@/lib/supabase/server";
import {
  parseSizeChartsConfig,
  type SizeChartData,
  type SizeChartsConfig,
} from "@/lib/size-chart";

async function fetchSizeChartsConfigCached(): Promise<SizeChartsConfig> {
  "use cache";
  cacheLife("minutes");
  cacheTag("settings");

  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return parseSizeChartsConfig(null);
  }

  const client = process.env.SUPABASE_SERVICE_ROLE_KEY
    ? createAdminClient()
    : createPublicAnonClient();

  if (!client) {
    return parseSizeChartsConfig(null);
  }

  const { data, error } = await client
    .from("site_settings")
    .select("value")
    .eq("key", "size_charts_config")
    .maybeSingle();

  if (error || !data?.value) {
    return parseSizeChartsConfig(null);
  }

  return parseSizeChartsConfig(data.value);
}

export const getSizeChartsConfig = cache(fetchSizeChartsConfigCached);

/**
 * Resolves the effective Size Chart for a storefront product:
 * - "none" -> null (hidden)
 * - "custom" -> product's custom chart
 * - "default" -> global default chart
 * - unset -> global default chart when product has non-"One Size" sizes
 */
export async function getSizeChartForProduct(
  productId: string,
  hasMultipleOrClothingSizes: boolean
): Promise<SizeChartData | null> {
  const config = await getSizeChartsConfig();
  const override = config.productOverrides[productId];

  if (override) {
    if (override.mode === "none") return null;
    if (override.mode === "custom" && override.customChart) {
      return override.customChart;
    }
    return config.defaultChart;
  }

  return hasMultipleOrClothingSizes ? config.defaultChart : null;
}
