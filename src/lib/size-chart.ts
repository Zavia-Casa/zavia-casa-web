export interface SizeChartRow {
  size: string;
  values: string[];
}

export interface SizeChartData {
  columns: string[];
  rows: SizeChartRow[];
  note?: string;
}

export type SizeChartMode = "default" | "custom" | "none";

export interface ProductSizeChartOverride {
  mode: SizeChartMode;
  customChart?: SizeChartData | null;
}

export interface SizeChartsConfig {
  defaultChart: SizeChartData;
  productOverrides: Record<string, ProductSizeChartOverride>;
}

export const BUILTIN_DEFAULT_SIZE_CHART: SizeChartData = {
  columns: ["Bust", "Waist", "Front Length", "Hips"],
  rows: [
    { size: "S", values: ["34.0", "30.0", "42.0", "38.0"] },
    { size: "M", values: ["36.0", "32.0", "42.5", "40.0"] },
    { size: "L", values: ["38.0", "34.0", "43.0", "42.0"] },
    { size: "XL", values: ["40.0", "36.0", "43.5", "44.0"] },
    { size: "XXL", values: ["42.0", "38.0", "44.0", "46.0"] },
  ],
  note: "Garment Measurements in Inches",
};

export function cloneSizeChart(chart: SizeChartData): SizeChartData {
  return {
    columns: [...chart.columns],
    rows: chart.rows.map((r) => ({ size: r.size, values: [...r.values] })),
    note: chart.note,
  };
}

export function parseSizeChartData(raw: unknown): SizeChartData | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const rawCols = Array.isArray(record.columns) ? record.columns : [];
  const columns = rawCols
    .filter((c): c is string => typeof c === "string")
    .map((c) => c.trim())
    .filter((c) => c.length > 0)
    .slice(0, 8);

  if (columns.length === 0) return null;

  const rawRows = Array.isArray(record.rows) ? record.rows : [];
  const rows: SizeChartRow[] = [];

  for (const item of rawRows) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const r = item as Record<string, unknown>;
    const size = typeof r.size === "string" ? r.size.trim() : "";
    if (!size) continue;

    const rawVals = Array.isArray(r.values) ? r.values : [];
    const values = columns.map((_, idx) => {
      const val = rawVals[idx];
      return typeof val === "string" ? val.trim() : typeof val === "number" ? String(val) : "";
    });

    rows.push({ size, values });
    if (rows.length >= 20) break;
  }

  if (rows.length === 0) return null;

  const note =
    typeof record.note === "string" && record.note.trim()
      ? record.note.trim()
      : "Garment Measurements in Inches";

  return { columns, rows, note };
}

export function parseSizeChartsConfig(raw: unknown): SizeChartsConfig {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {
      defaultChart: cloneSizeChart(BUILTIN_DEFAULT_SIZE_CHART),
      productOverrides: {},
    };
  }

  const record = raw as Record<string, unknown>;
  const defaultChart =
    parseSizeChartData(record.default_chart) ??
    cloneSizeChart(BUILTIN_DEFAULT_SIZE_CHART);

  const productOverrides: Record<string, ProductSizeChartOverride> = {};
  const rawOverrides = record.product_overrides;
  if (
    rawOverrides &&
    typeof rawOverrides === "object" &&
    !Array.isArray(rawOverrides)
  ) {
    for (const [productId, val] of Object.entries(
      rawOverrides as Record<string, unknown>
    )) {
      if (!val || typeof val !== "object" || Array.isArray(val)) continue;
      const ov = val as Record<string, unknown>;
      const mode: SizeChartMode =
        ov.mode === "custom" || ov.mode === "none" || ov.mode === "default"
          ? ov.mode
          : "default";
      const customChart =
        mode === "custom" ? parseSizeChartData(ov.custom_chart) : null;
      productOverrides[productId] = {
        mode: mode === "custom" && !customChart ? "default" : mode,
        customChart,
      };
    }
  }

  return { defaultChart, productOverrides };
}

/**
 * Converts an inch measurement string (e.g. "34.0" or "34-36") to centimeters.
 * Non-numeric labels (like "Free" or "-") are returned unchanged.
 */
export function formatSizeChartCell(rawValue: string, unit: "in" | "cm"): string {
  const trimmed = rawValue.trim();
  if (!trimmed) return "—";
  if (unit === "in") return trimmed;

  // Support single numbers or ranges like "34-36" / "34.5 - 36.5"
  return trimmed.replace(/\d+(?:\.\d+)?/g, (match) => {
    const num = Number.parseFloat(match);
    if (!Number.isFinite(num)) return match;
    return (num * 2.54).toFixed(1);
  });
}
