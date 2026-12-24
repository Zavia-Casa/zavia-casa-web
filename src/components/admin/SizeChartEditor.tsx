"use client";

import { Plus, RotateCcw, Trash2 } from "lucide-react";
import {
  BUILTIN_DEFAULT_SIZE_CHART,
  cloneSizeChart,
  type SizeChartData,
} from "@/lib/size-chart";

interface SizeChartEditorProps {
  value: SizeChartData;
  onChange: (next: SizeChartData) => void;
  disabled?: boolean;
  compact?: boolean;
}

export function SizeChartEditor({
  value,
  onChange,
  disabled = false,
  compact = false,
}: SizeChartEditorProps) {
  function handleColumnChange(colIdx: number, nextName: string) {
    const columns = value.columns.map((c, i) => (i === colIdx ? nextName : c));
    onChange({ ...value, columns });
  }

  function handleAddColumn() {
    if (value.columns.length >= 8) return;
    const columns = [...value.columns, `Measure ${value.columns.length + 1}`];
    const rows = value.rows.map((r) => ({
      ...r,
      values: [...r.values, ""],
    }));
    onChange({ ...value, columns, rows });
  }

  function handleRemoveColumn(colIdx: number) {
    if (value.columns.length <= 1) return;
    const columns = value.columns.filter((_, i) => i !== colIdx);
    const rows = value.rows.map((r) => ({
      ...r,
      values: r.values.filter((_, i) => i !== colIdx),
    }));
    onChange({ ...value, columns, rows });
  }

  function handleRowSizeChange(rowIdx: number, nextSize: string) {
    const rows = value.rows.map((r, i) =>
      i === rowIdx ? { ...r, size: nextSize } : r
    );
    onChange({ ...value, rows });
  }

  function handleCellChange(rowIdx: number, colIdx: number, nextVal: string) {
    const rows = value.rows.map((r, i) => {
      if (i !== rowIdx) return r;
      const values = value.columns.map((_, cIdx) =>
        cIdx === colIdx ? nextVal : (r.values[cIdx] ?? "")
      );
      return { ...r, values };
    });
    onChange({ ...value, rows });
  }

  function handleAddRow() {
    if (value.rows.length >= 20) return;
    const rows = [
      ...value.rows,
      { size: "", values: value.columns.map(() => "") },
    ];
    onChange({ ...value, rows });
  }

  function handleRemoveRow(rowIdx: number) {
    if (value.rows.length <= 1) return;
    const rows = value.rows.filter((_, i) => i !== rowIdx);
    onChange({ ...value, rows });
  }

  function handleResetTemplate() {
    onChange(cloneSizeChart(BUILTIN_DEFAULT_SIZE_CHART));
  }

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-muted">
          Enter garment measurements in <strong>Inches</strong>. Customers can
          toggle between <strong>in</strong> and <strong>cm</strong> on the
          product page.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={disabled || value.columns.length >= 8}
            onClick={handleAddColumn}
            className="inline-flex items-center gap-1 rounded-[5px] border border-border-strong bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-chocolate disabled:opacity-50"
          >
            <Plus className="h-3 w-3" />
            <span>Add Column</span>
          </button>
          <button
            type="button"
            disabled={disabled || value.rows.length >= 20}
            onClick={handleAddRow}
            className="inline-flex items-center gap-1 rounded-[5px] border border-border-strong bg-background px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-chocolate disabled:opacity-50"
          >
            <Plus className="h-3 w-3" />
            <span>Add Size Row</span>
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={handleResetTemplate}
            className="inline-flex items-center gap-1 rounded-[5px] border border-border-strong bg-background px-2.5 py-1 text-[11px] font-medium text-muted hover:text-foreground hover:border-chocolate disabled:opacity-50"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Reset Template</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded-[6px] border border-border bg-background">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-border bg-ivory/70">
            <tr>
              <th className="px-2.5 py-2 font-medium text-foreground min-w-[90px]">
                Size
              </th>
              {value.columns.map((col, colIdx) => (
                <th key={colIdx} className="px-2 py-2 min-w-[115px]">
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={col}
                      disabled={disabled}
                      onChange={(e) =>
                        handleColumnChange(colIdx, e.target.value)
                      }
                      placeholder="e.g. Bust"
                      className="w-full rounded-[4px] border border-border-strong/60 bg-background px-2 py-1 text-xs font-medium text-foreground"
                    />
                    {value.columns.length > 1 && (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleRemoveColumn(colIdx)}
                        title="Remove column"
                        aria-label={`Remove ${col || "column"}`}
                        className="shrink-0 rounded p-1 text-muted hover:text-[#8A2C2C] disabled:opacity-40"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </th>
              ))}
              <th className="px-2 py-2 w-10 text-right text-muted"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {value.rows.map((row, rowIdx) => (
              <tr key={rowIdx}>
                <td className="px-2.5 py-1.5">
                  <input
                    type="text"
                    value={row.size}
                    disabled={disabled}
                    onChange={(e) =>
                      handleRowSizeChange(rowIdx, e.target.value)
                    }
                    placeholder="e.g. M"
                    className="w-full rounded-[4px] border border-border-strong/60 bg-background px-2 py-1 text-xs font-medium text-foreground"
                  />
                </td>
                {value.columns.map((_, colIdx) => (
                  <td key={colIdx} className="px-2 py-1.5">
                    <input
                      type="text"
                      value={row.values[colIdx] ?? ""}
                      disabled={disabled}
                      onChange={(e) =>
                        handleCellChange(rowIdx, colIdx, e.target.value)
                      }
                      placeholder="e.g. 36.0"
                      className="w-full rounded-[4px] border border-border-strong/60 bg-background px-2 py-1 text-xs text-foreground"
                    />
                  </td>
                ))}
                <td className="px-2 py-1.5 text-right">
                  {value.rows.length > 1 && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleRemoveRow(rowIdx)}
                      title="Remove size row"
                      aria-label={`Remove row ${row.size || rowIdx + 1}`}
                      className="rounded p-1 text-muted hover:text-[#8A2C2C] disabled:opacity-40"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
