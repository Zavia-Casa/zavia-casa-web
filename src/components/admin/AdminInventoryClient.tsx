"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateVariantStockAction } from "@/actions/admin-catalog";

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
  const [savedId, setSavedId] = useState<string | null>(null);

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
            const val = drafts[row.id] ?? String(row.stockQuantity);
            return (
              <tr key={row.id}>
                <td className="p-3 font-medium">{row.sku}</td>
                <td className="p-3">{row.productName}</td>
                <td className="p-3 text-muted">
                  {row.color} / {row.size}
                </td>
                <td className="p-3">{row.isActive ? "Active" : "Disabled"}</td>
                <td className="p-3">
                  <input
                    type="number"
                    min="0"
                    value={val}
                    onChange={(e) =>
                      setDrafts((p) => ({ ...p, [row.id]: e.target.value }))
                    }
                    className="w-20 rounded border border-border-strong/70 bg-background px-2 py-1"
                  />
                </td>
                <td className="p-3 text-right space-x-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        await updateVariantStockAction({
                          variantId: row.id,
                          stockQuantity: Number.parseInt(val || "0", 10) || 0,
                        });
                        setSavedId(row.id);
                        router.refresh();
                      })
                    }
                    className="rounded bg-chocolate px-3 py-1 text-cream-light"
                  >
                    {savedId === row.id ? "Saved" : "Update"}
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
