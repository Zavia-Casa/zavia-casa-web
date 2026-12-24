"use client";

import { useEffect, useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Ruler, Trash2, X } from "lucide-react";
import { deleteSizeAction, upsertSizeAction } from "@/actions/admin-catalog";
import { updateDefaultSizeChartAction } from "@/actions/admin-settings";
import { SizeChartEditor } from "@/components/admin/SizeChartEditor";
import { adminQueryKeys, type AdminSizesData } from "@/lib/admin/queries";
import { cloneSizeChart, type SizeChartData } from "@/lib/size-chart";

type SizeRow = AdminSizesData["sizes"][number];

interface SizeDraft {
  id?: string;
  name: string;
  displayOrder: string;
  isActive: boolean;
}

export function AdminSizesClient({
  sizes,
  initialDefaultSizeChart,
}: {
  sizes: SizeRow[];
  initialDefaultSizeChart: SizeChartData;
}) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [defaultChart, setDefaultChart] = useState<SizeChartData>(() =>
    cloneSizeChart(initialDefaultSizeChart)
  );
  const [chartFeedback, setChartFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [draft, setDraft] = useState<SizeDraft>({
    name: "",
    displayOrder: "0",
    isActive: true,
  });
  const [modalError, setModalError] = useState<string | null>(null);
  const [deletingSize, setDeletingSize] = useState<SizeRow | null>(null);

  useEffect(() => {
    if (!modalMode && !deletingSize) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) {
        setModalMode(null);
        setDeletingSize(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalMode, deletingSize, isPending]);

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: adminQueryKeys.sizes() });
    void queryClient.invalidateQueries({
      queryKey: adminQueryKeys.productsAll(),
    });
  }

  function openAddModal() {
    setModalError(null);
    setFeedback(null);
    const maxOrder = sizes.reduce((m, s) => Math.max(m, s.display_order), 0);
    setDraft({
      name: "",
      displayOrder: String(maxOrder + 1),
      isActive: true,
    });
    setModalMode("add");
  }

  function openEditModal(size: SizeRow) {
    setModalError(null);
    setFeedback(null);
    setDraft({
      id: size.id,
      name: size.name,
      displayOrder: String(size.display_order),
      isActive: size.is_active,
    });
    setModalMode("edit");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);

    startTransition(async () => {
      const res = await upsertSizeAction({
        id: draft.id,
        name: draft.name,
        displayOrder: Number.parseInt(draft.displayOrder || "0", 10) || 0,
        isActive: draft.isActive,
      });

      if (!res.success) {
        setModalError(res.error.message);
        return;
      }

      setModalMode(null);
      setFeedback({
        type: "success",
        text: modalMode === "edit" ? "Size updated." : "Size created.",
      });
      invalidate();
    });
  }

  function handleConfirmDelete() {
    if (!deletingSize) return;
    const target = deletingSize;
    setFeedback(null);

    startTransition(async () => {
      const res = await deleteSizeAction(target.id);
      setDeletingSize(null);
      if (!res.success) {
        setFeedback({ type: "error", text: res.error.message });
        return;
      }
      setFeedback({ type: "success", text: `Size "${target.name}" deleted.` });
      invalidate();
    });
  }

  function handleSaveDefaultChart() {
    setChartFeedback(null);
    startTransition(async () => {
      const res = await updateDefaultSizeChartAction(defaultChart);
      if (!res.success) {
        setChartFeedback({ type: "error", text: res.error.message });
        return;
      }
      setChartFeedback({
        type: "success",
        text: "Default size chart saved. Applied to all products using the default chart.",
      });
      invalidate();
    });
  }

  return (
    <>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-border bg-cream-light p-4">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              Available Sizes ({sizes.length})
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Manage reusable garment sizes used across product variants.
            </p>
          </div>

          <button
            type="button"
            disabled={isPending}
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Size</span>
          </button>
        </div>

        {feedback && (
          <p
            className={
              feedback.type === "error"
                ? "rounded-[6px] border border-[#8A2C2C]/30 bg-[#8A2C2C]/5 px-4 py-2.5 text-xs text-[#8A2C2C]"
                : "rounded-[6px] border border-border bg-ivory px-4 py-2.5 text-xs text-foreground"
            }
          >
            {feedback.text}
          </p>
        )}

        <div className="overflow-x-auto rounded-[8px] border border-border bg-cream-light">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-ivory/70 text-muted uppercase">
              <tr>
                <th className="p-3">Size Name</th>
                <th className="p-3">Assigned Variants</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {sizes.length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-muted">
                    No sizes configured yet. Click Add Size to create one.
                  </td>
                </tr>
              ) : (
                sizes.map((size) => (
                  <tr
                    key={size.id}
                    className="transition-colors hover:bg-ivory/40"
                  >
                    <td className="p-3 font-medium text-foreground">
                      {size.name}
                    </td>
                    <td className="p-3 text-muted">
                      {size.assignedCount}{" "}
                      {size.assignedCount === 1 ? "variant" : "variants"}
                    </td>
                    <td className="p-3">
                      <span
                        className={
                          size.is_active
                            ? "inline-flex items-center rounded-full bg-ivory px-2.5 py-0.5 text-[11px] font-medium text-foreground border border-border"
                            : "inline-flex items-center rounded-full bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted border border-border"
                        }
                      >
                        {size.is_active ? "Active" : "Hidden"}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => openEditModal(size)}
                          aria-label={`Edit ${size.name}`}
                          title="Edit size"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] border border-border bg-background text-foreground/80 hover:border-chocolate hover:text-chocolate transition-colors disabled:opacity-40"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => setDeletingSize(size)}
                          aria-label={`Delete ${size.name}`}
                          title={
                            size.assignedCount > 0
                              ? "Assigned to products — cannot delete"
                              : "Delete size"
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] border border-border bg-background text-muted hover:border-[#8A2C2C] hover:text-[#8A2C2C] transition-colors disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Default Size Chart Configuration */}
      <div className="rounded-[8px] border border-border bg-cream-light p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-chocolate/10 text-chocolate">
              <Ruler className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <div>
              <h2 className="font-serif text-xl text-foreground leading-none">
                Default Size Chart
              </h2>
              <p className="mt-1 text-xs text-muted">
                Used automatically on products set to &ldquo;Default Size Chart&rdquo;. You can still customize a special size chart per product.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isPending}
            onClick={handleSaveDefaultChart}
            className="rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-60"
          >
            {isPending ? "Saving..." : "Save Default Size Chart"}
          </button>
        </div>

        {chartFeedback && (
          <div
            role={chartFeedback.type === "error" ? "alert" : "status"}
            className={`rounded-[6px] border px-4 py-2.5 text-xs ${
              chartFeedback.type === "error"
                ? "border-[#D9A7A7] bg-[#FBF2F2] text-[#8A2C2C]"
                : "border-[#B5D3BE] bg-[#F2FBF4] text-[#1B6B46]"
            }`}
          >
            {chartFeedback.text}
          </div>
        )}

        <SizeChartEditor
          value={defaultChart}
          onChange={setDefaultChart}
          disabled={isPending}
        />
      </div>

      {/* Add / Edit Size Modal */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={modalMode === "edit" ? "Edit Size" : "Add Size"}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-espresso/60 backdrop-blur-[2px]"
            onClick={() => {
              if (!isPending) setModalMode(null);
            }}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md rounded-[10px] border border-border bg-cream-light shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <h3 className="font-serif text-xl text-foreground">
                {modalMode === "edit" ? "Edit Size" : "Add Size"}
              </h3>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setModalMode(null)}
                aria-label="Close modal"
                className="rounded-full p-1.5 text-muted hover:bg-ivory hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4">
              <div>
                <label
                  htmlFor="size-modal-name"
                  className="block text-xs font-medium mb-1"
                >
                  Size Name *
                </label>
                <input
                  id="size-modal-name"
                  required
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Enter size name"
                  className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label
                    htmlFor="size-modal-order"
                    className="block text-xs font-medium mb-1"
                  >
                    Display Order
                  </label>
                  <input
                    id="size-modal-order"
                    type="number"
                    min={0}
                    value={draft.displayOrder}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        displayOrder: e.target.value,
                      }))
                    }
                    placeholder="Enter display order"
                    className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                  />
                </div>

                <label className="inline-flex items-center gap-2 py-2 text-xs font-medium text-foreground cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.isActive}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        isActive: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 accent-chocolate rounded"
                  />
                  <span>Active</span>
                </label>
              </div>

              {modalError && (
                <p className="text-xs text-[#8A2C2C]" role="alert">
                  {modalError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setModalMode(null)}
                  className="rounded-[5px] border border-border-strong bg-background px-4 py-2 text-xs font-medium text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-[5px] bg-chocolate px-5 py-2 text-xs font-medium text-cream-light hover:bg-espresso disabled:opacity-50"
                >
                  {isPending
                    ? "Saving..."
                    : modalMode === "edit"
                      ? "Save Changes"
                      : "Create Size"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingSize && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete Size"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-espresso/60 backdrop-blur-[2px]"
            onClick={() => {
              if (!isPending) setDeletingSize(null);
            }}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md rounded-[10px] border border-border bg-cream-light p-5 shadow-2xl space-y-4">
            <h3 className="font-serif text-xl text-foreground">Delete Size</h3>
            {deletingSize.assignedCount > 0 ? (
              <p className="text-xs leading-relaxed text-[#8A2C2C]">
                <strong>{deletingSize.name}</strong> is currently assigned to{" "}
                <strong>{deletingSize.assignedCount}</strong> product{" "}
                {deletingSize.assignedCount === 1 ? "variant" : "variants"} and
                cannot be deleted. Edit it to mark as Hidden instead, or remove
                it from those products first.
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-muted">
                Are you sure you want to permanently delete size{" "}
                <strong className="text-foreground">{deletingSize.name}</strong>
                ?
              </p>
            )}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setDeletingSize(null)}
                className="rounded-[5px] border border-border-strong bg-background px-4 py-2 text-xs font-medium text-foreground"
              >
                {deletingSize.assignedCount > 0 ? "Close" : "Cancel"}
              </button>
              {deletingSize.assignedCount === 0 && (
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleConfirmDelete}
                  className="rounded-[5px] bg-[#8A2C2C] px-4 py-2 text-xs font-medium text-white hover:bg-[#702222] disabled:opacity-50"
                >
                  {isPending ? "Deleting..." : "Delete"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

