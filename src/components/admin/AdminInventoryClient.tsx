"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateVariantStockAction } from "@/actions/admin-catalog";
import { parseStockQuantityInput } from "@/lib/admin/inventory-utils";

export interface InventoryRow {
  id: string;
  sku: string;
  productName: string;
  color: string;
  size: string;
  stockQuantity: number;
  isActive: boolean;
}

export function AdminInventoryClient({ rows }: { rows: InventoryRow[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [confirmedStock, setConfirmedStock] = useState<Record<string, number>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const inFlightRef = useRef<Set<string>>(new Set());

  function handleSave(row: InventoryRow) {
    if (inFlightRef.current.has(row.id) || isPending) {
      return;
    }

    const currentDisplayed = confirmedStock[row.id] ?? row.stockQuantity;
    const rawVal = drafts[row.id] ?? String(currentDisplayed);
    const parsed = parseStockQuantityInput(rawVal);

    if (!parsed.valid) {
      setSavedId((prev) => (prev === row.id ? null : prev));
      setRowErrors((prev) => ({ ...prev, [row.id]: parsed.error }));
      return;
    }

    inFlightRef.current.add(row.id);
    setSavingId(row.id);
    setSavedId((prev) => (prev === row.id ? null : prev));
    setRowErrors((prev) => {
      if (!(row.id in prev)) return prev;
      const next = { ...prev };
      delete next[row.id];
      return next;
    });

    startTransition(async () => {
      try {
        const res = await updateVariantStockAction({
          variantId: row.id,
          stockQuantity: parsed.value,
        });

        if (!res || typeof res !== "object" || res.success !== true) {
          const message =
            res &&
            typeof res === "object" &&
            "error" in res &&
            res.error &&
            typeof res.error.message === "string"
              ? res.error.message
              : "Unable to update stock. Please try again.";
          setSavedId((prev) => (prev === row.id ? null : prev));
          setRowErrors((prev) => ({ ...prev, [row.id]: message }));
          return;
        }

        const nextQty = res.data?.stockQuantity ?? parsed.value;
        setConfirmedStock((prev) => ({ ...prev, [row.id]: nextQty }));
        setDrafts((prev) => ({ ...prev, [row.id]: String(nextQty) }));
        setSavedId(row.id);
        router.refresh();
      } catch {
        setSavedId((prev) => (prev === row.id ? null : prev));
        setRowErrors((prev) => ({
          ...prev,
          [row.id]: "Network or server error while updating stock. Please retry.",
        }));
      } finally {
        inFlightRef.current.delete(row.id);
        setSavingId((prev) => (prev === row.id ? null : prev));
      }
    });
  }

  return (
    <div className="overflow-x-auto rounded-[8px] border border-border bg-cream-light">
      <table className="w-full text-left text-xs">
        <thead className="border-b border-border bg-ivory/70 text-muted uppercase">
          <tr>
            <th className="p-3">SKU</th>
            <th className="p-3">Product</th>
            <th className="p-3">Variant</th>
            <th className="p-3">Status</th>
            <th className="p-3">Stock</th>
            <th className="p-3 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => {
            const currentDisplayed = confirmedStock[row.id] ?? row.stockQuantity;
            const val = drafts[row.id] ?? String(currentDisplayed);
            const rowError = rowErrors[row.id];
            const isSavingRow = savingId === row.id;

            return (
              <tr key={row.id}>
                <td className="p-3 font-medium">{row.sku}</td>
                <td className="p-3">{row.productName}</td>
                <td className="p-3 text-muted">
                  {row.color} / {row.size}
                </td>
                <td className="p-3">{row.isActive ? "Active" : "Disabled"}</td>
                <td className="p-3">
                  <div className="space-y-1">
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={val}
                      disabled={isSavingRow}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setDrafts((p) => ({ ...p, [row.id]: nextVal }));
                        setSavedId((prev) => (prev === row.id ? null : prev));
                        if (rowErrors[row.id]) {
                          setRowErrors((prev) => {
                            const next = { ...prev };
                            delete next[row.id];
                            return next;
                          });
                        }
                      }}
                      aria-invalid={Boolean(rowError)}
                      className="w-20 rounded border border-border-strong/70 bg-background px-2 py-1"
                    />
                    {rowError ? (
                      <p className="text-[11px] text-error" role="alert">
                        {rowError}
                      </p>
                    ) : null}
                  </div>
                </td>
                <td className="p-3 text-right space-x-2">
                  <button
                    type="button"
                    disabled={isPending || isSavingRow}
                    onClick={() => handleSave(row)}
                    className="rounded bg-chocolate px-3 py-1 text-cream-light disabled:opacity-50"
                  >
                    {isSavingRow
                      ? "Saving..."
                      : savedId === row.id
                        ? "Saved"
                        : "Update"}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
