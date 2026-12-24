"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Check, HelpCircle, Ruler, TableProperties, X } from "lucide-react";
import {
  formatSizeChartCell,
  type SizeChartData,
} from "@/lib/size-chart";
import { cn } from "@/lib/utils";
import { useScrollLock } from "@/hooks/usePresence";

interface SizeChartModalProps {
  open: boolean;
  onClose: () => void;
  sizeChart: SizeChartData;
  productName: string;
  selectedSize: string;
  availableSizes: string[];
  onSelectSize: (size: string) => void;
}

export function SizeChartModal({
  open,
  onClose,
  sizeChart,
  productName,
  selectedSize,
  availableSizes,
  onSelectSize,
}: SizeChartModalProps) {
  const [activeTab, setActiveTab] = useState<"chart" | "measure">("chart");
  const [unit, setUnit] = useState<"in" | "cm">("in");

  useScrollLock(open);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const availableSizeLookup = new Map(
    availableSizes.map((s) => [s.trim().toLowerCase(), s])
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Size chart for ${productName}`}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-5"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-espresso/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Panel */}
      <div className="relative z-10 flex w-full max-w-2xl max-h-[90vh] flex-col overflow-hidden rounded-t-[16px] sm:rounded-[12px] border border-border bg-cream-light shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 bg-ivory/90 px-5 sm:px-6 pt-5 pb-4 border-b border-border">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-cream-light text-chocolate ring-1 ring-taupe/35">
              <Ruler className="h-4 w-4" strokeWidth={1.7} />
            </span>
            <div className="min-w-0">
              <p className="text-[10.5px] font-medium uppercase tracking-[0.2em] text-muted">
                Size &amp; Fit Guide
              </p>
              <h2 className="mt-0.5 font-serif text-xl sm:text-2xl font-normal text-foreground truncate">
                {productName}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size chart"
            className="rounded-full p-1.5 text-muted hover:bg-cream-light hover:text-foreground transition-colors cursor-pointer shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Two Clear Segmented Tabs: Size Chart | How to Measure */}
        <div className="bg-cream-light px-5 sm:px-6 pt-3 pb-3 border-b border-border">
          <div
            role="tablist"
            aria-label="Size guide sections"
            className="grid grid-cols-2 gap-2 rounded-[10px] bg-ivory p-1 ring-1 ring-taupe/30"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "chart"}
              onClick={() => setActiveTab("chart")}
              className={cn(
                "inline-flex items-center justify-center gap-2 rounded-[8px] py-2.5 px-3 text-xs sm:text-[13px] font-medium transition-all cursor-pointer",
                activeTab === "chart"
                  ? "bg-chocolate text-cream-light shadow-xs"
                  : "text-muted hover:text-foreground hover:bg-white/60"
              )}
            >
              <TableProperties className="h-3.5 w-3.5 shrink-0" />
              <span>Size Chart</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "measure"}
              onClick={() => setActiveTab("measure")}
              className={cn(
                "inline-flex items-center justify-center gap-2 rounded-[8px] py-2.5 px-3 text-xs sm:text-[13px] font-medium transition-all cursor-pointer",
                activeTab === "measure"
                  ? "bg-chocolate text-cream-light shadow-xs"
                  : "text-muted hover:text-foreground hover:bg-white/60"
              )}
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0" />
              <span>How to Measure</span>
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-5 sm:p-6">
          {activeTab === "chart" ? (
            <div className="space-y-4">
              {/* Note + Unit Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11.5px] text-muted">
                  *{" "}
                  {unit === "in"
                    ? sizeChart.note || "Garment Measurements in Inches"
                    : "Garment Measurements in Centimeters"}
                </p>

                <div
                  role="group"
                  aria-label="Measurement unit"
                  className="inline-flex items-center rounded-full border border-taupe/45 bg-ivory p-0.5"
                >
                  <button
                    type="button"
                    onClick={() => setUnit("in")}
                    className={cn(
                      "rounded-full px-3.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                      unit === "in"
                        ? "bg-chocolate text-cream-light shadow-2xs"
                        : "text-muted hover:text-foreground"
                    )}
                  >
                    in
                  </button>
                  <button
                    type="button"
                    onClick={() => setUnit("cm")}
                    className={cn(
                      "rounded-full px-3.5 py-1 text-[11px] font-medium transition-colors cursor-pointer",
                      unit === "cm"
                        ? "bg-chocolate text-cream-light shadow-2xs"
                        : "text-muted hover:text-foreground"
                    )}
                  >
                    cm
                  </button>
                </div>
              </div>

              {/* Measurements Table */}
              <div className="overflow-x-auto rounded-[10px] border border-border bg-white/85">
                <table className="w-full text-center text-xs sm:text-[13px]">
                  <thead className="border-b border-border bg-ivory/80 text-foreground">
                    <tr>
                      <th className="w-11 py-3 px-2" aria-label="Select size" />
                      <th className="py-3 px-3 text-left font-semibold uppercase tracking-[0.08em] text-[11px] text-muted">
                        Size
                      </th>
                      {sizeChart.columns.map((col, idx) => (
                        <th
                          key={idx}
                          className="py-3 px-3 font-semibold text-foreground whitespace-nowrap text-[12px]"
                        >
                          {col}{" "}
                          <span className="font-normal text-muted">
                            ({unit})
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {sizeChart.rows.map((row, rowIdx) => {
                      const matchedSize = availableSizeLookup.get(
                        row.size.trim().toLowerCase()
                      );
                      const isSelected =
                        selectedSize.trim().toLowerCase() ===
                        row.size.trim().toLowerCase();
                      const isSelectable = Boolean(matchedSize);

                      return (
                        <tr
                          key={`${row.size}-${rowIdx}`}
                          onClick={() => {
                            if (matchedSize) {
                              onSelectSize(matchedSize);
                              onClose();
                            }
                          }}
                          className={cn(
                            "transition-colors",
                            isSelectable && "cursor-pointer hover:bg-ivory/75",
                            isSelected && "bg-ivory"
                          )}
                        >
                          <td className="py-3 px-2">
                            <span
                              className={cn(
                                "mx-auto flex h-4 w-4 items-center justify-center rounded-full border transition-colors",
                                isSelected
                                  ? "border-chocolate bg-chocolate text-cream-light"
                                  : isSelectable
                                    ? "border-taupe/70 bg-white"
                                    : "border-border bg-ivory/40 opacity-40"
                              )}
                            >
                              {isSelected && (
                                <Check className="h-2.5 w-2.5" strokeWidth={2.5} />
                              )}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-left font-semibold text-foreground">
                            {row.size}
                          </td>
                          {sizeChart.columns.map((_, colIdx) => (
                            <td
                              key={colIdx}
                              className="py-3 px-3 text-foreground/85 tabular-nums"
                            >
                              {formatSizeChartCell(
                                row.values[colIdx] ?? "",
                                unit
                              )}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {availableSizes.length > 0 && (
                <p className="text-[11px] text-muted text-right">
                  Select a row to apply that size to your order.
                </p>
              )}
            </div>
          ) : (
            /* How to measure tab */
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif text-xl text-foreground">
                    How to measure yourself
                  </h3>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted">
                    Find the size to fit your body measurements in the chart.
                  </p>
                </div>
                <span className="rounded-full bg-ivory px-3 py-1 text-[11px] text-muted ring-1 ring-taupe/30">
                  * {sizeChart.note || "Garment Measurements in Inches"}
                </span>
              </div>

              {/* Body Measurement Guide */}
              <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-6 rounded-[10px] border border-border bg-ivory/65 p-5 sm:p-6">
                <div className="sm:col-span-5 flex justify-center">
                  <div className="relative aspect-[3/4] w-48 sm:w-52 overflow-hidden rounded-[10px] bg-[#FAF7F2] ring-1 ring-taupe/25 shadow-2xs">
                    <Image
                      src="/images/how-to-measure.jpg"
                      alt="Women's body measurement guide showing Shoulder, Bust, Waist, and Hips"
                      fill
                      sizes="220px"
                      className="object-contain"
                    />
                  </div>
                </div>

                <div className="sm:col-span-7 space-y-2.5">
                  {[
                    {
                      num: "1",
                      label: "Shoulder",
                      desc: "Measure across the back from one shoulder tip to the other.",
                    },
                    {
                      num: "2",
                      label: "Bust",
                      desc: "Measure around the fullest part of your bust, keeping the tape level.",
                    },
                    {
                      num: "3",
                      label: "Waist",
                      desc: "Measure around your natural waistline, keeping the tape comfortably loose.",
                    },
                    {
                      num: "4",
                      label: "Hips",
                      desc: "Measure around the fullest part of your hips while standing with feet together.",
                    },
                  ].map((guide) => (
                    <div
                      key={guide.label}
                      className="flex items-start gap-3 rounded-[8px] bg-white/85 px-3.5 py-2.5 ring-1 ring-taupe/20"
                    >
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-chocolate text-[10px] font-semibold text-cream-light">
                        {guide.num}
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-foreground">
                          {guide.label}
                        </p>
                        <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">
                          {guide.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
