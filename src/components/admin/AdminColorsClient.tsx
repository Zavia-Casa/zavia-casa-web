"use client";

import { useEffect, useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import { deleteColorAction, upsertColorAction } from "@/actions/admin-catalog";
import { adminQueryKeys, type AdminColorsData } from "@/lib/admin/queries";

type ColorRow = AdminColorsData["colors"][number];

interface ColorDraft {
  id?: string;
  name: string;
  hexCode: string;
  displayOrder: string;
  isActive: boolean;
}

export function AdminColorsClient({ colors }: { colors: ColorRow[] }) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [draft, setDraft] = useState<ColorDraft>({
    name: "",
    hexCode: "#8C7A6B",
    displayOrder: "0",
    isActive: true,
  });
  const [modalError, setModalError] = useState<string | null>(null);
  const [deletingColor, setDeletingColor] = useState<ColorRow | null>(null);

  useEffect(() => {
    if (!modalMode && !deletingColor) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) {
        setModalMode(null);
        setDeletingColor(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalMode, deletingColor, isPending]);

  function invalidate() {
    void queryClient.invalidateQueries({ queryKey: adminQueryKeys.colors() });
    void queryClient.invalidateQueries({
      queryKey: adminQueryKeys.productsAll(),
    });
  }

  function openAddModal() {
    setModalError(null);
    setFeedback(null);
    const maxOrder = colors.reduce((m, c) => Math.max(m, c.display_order), 0);
    setDraft({
      name: "",
      hexCode: "#8C7A6B",
      displayOrder: String(maxOrder + 1),
      isActive: true,
    });
    setModalMode("add");
  }

  function openEditModal(color: ColorRow) {
    setModalError(null);
    setFeedback(null);
    setDraft({
      id: color.id,
      name: color.name,
      hexCode: color.hex_code,
      displayOrder: String(color.display_order),
      isActive: color.is_active,
    });
    setModalMode("edit");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);

    startTransition(async () => {
      const res = await upsertColorAction({
        id: draft.id,
        name: draft.name,
        hexCode: draft.hexCode,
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
        text: modalMode === "edit" ? "Color updated." : "Color created.",
      });
      invalidate();
    });
  }

  function handleConfirmDelete() {
    if (!deletingColor) return;
    const target = deletingColor;
    setFeedback(null);

    startTransition(async () => {
      const res = await deleteColorAction(target.id);
      setDeletingColor(null);
      if (!res.success) {
        setFeedback({ type: "error", text: res.error.message });
        return;
      }
      setFeedback({ type: "success", text: `Color "${target.name}" deleted.` });
      invalidate();
    });
  }

  const validPickerHex = /^#[0-9A-Fa-f]{6}$/.test(draft.hexCode)
    ? draft.hexCode
    : "#8C7A6B";

  return (
    <>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-border bg-cream-light p-4">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              Available Colors ({colors.length})
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Manage color swatches and HEX codes used across product variants.
            </p>
          </div>

          <button
            type="button"
            disabled={isPending}
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Color</span>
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
                <th className="p-3">Color</th>
                <th className="p-3">HEX Code</th>
                <th className="p-3">Assigned Variants</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {colors.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted">
                    No colors configured yet. Click Add Color to create one.
                  </td>
                </tr>
              ) : (
                colors.map((color) => (
                  <tr
                    key={color.id}
                    className="transition-colors hover:bg-ivory/40"
                  >
                    <td className="p-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="h-6 w-6 shrink-0 rounded-full border border-border-strong/70 shadow-xs"
                          style={{ backgroundColor: color.hex_code }}
                          aria-hidden="true"
                        />
                        <span className="font-medium text-foreground">
                          {color.name}
                        </span>
                      </div>
                    </td>
                    <td className="p-3 font-mono text-[11px] text-muted">
                      {color.hex_code}
                    </td>
                    <td className="p-3 text-muted">
                      {color.assignedCount}{" "}
                      {color.assignedCount === 1 ? "variant" : "variants"}
                    </td>
                    <td className="p-3">
                      <span
                        className={
                          color.is_active
                            ? "inline-flex items-center rounded-full bg-ivory px-2.5 py-0.5 text-[11px] font-medium text-foreground border border-border"
                            : "inline-flex items-center rounded-full bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted border border-border"
                        }
                      >
                        {color.is_active ? "Active" : "Hidden"}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => openEditModal(color)}
                          aria-label={`Edit ${color.name}`}
                          title="Edit color"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] border border-border bg-background text-foreground/80 hover:border-chocolate hover:text-chocolate transition-colors disabled:opacity-40"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => setDeletingColor(color)}
                          aria-label={`Delete ${color.name}`}
                          title={
                            color.assignedCount > 0
                              ? "Assigned to products — cannot delete"
                              : "Delete color"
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

      {/* Add / Edit Color Modal */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={modalMode === "edit" ? "Edit Color" : "Add Color"}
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
                {modalMode === "edit" ? "Edit Color" : "Add Color"}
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
                  htmlFor="color-modal-name"
                  className="block text-xs font-medium mb-1"
                >
                  Color Name *
                </label>
                <input
                  id="color-modal-name"
                  required
                  value={draft.name}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="Enter color name"
                  className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="color-modal-hex"
                  className="block text-xs font-medium mb-1"
                >
                  Color Picker &amp; HEX Code *
                </label>
                <div className="flex items-center gap-2.5">
                  <input
                    type="color"
                    aria-label="Pick color"
                    value={validPickerHex}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        hexCode: e.target.value.toUpperCase(),
                      }))
                    }
                    className="h-9 w-12 cursor-pointer rounded-[5px] border border-border-strong/70 bg-background p-0.5"
                  />
                  <input
                    id="color-modal-hex"
                    required
                    value={draft.hexCode}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        hexCode: e.target.value.toUpperCase(),
                      }))
                    }
                    placeholder="Enter HEX code"
                    className="flex-1 rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 items-end">
                <div>
                  <label
                    htmlFor="color-modal-order"
                    className="block text-xs font-medium mb-1"
                  >
                    Display Order
                  </label>
                  <input
                    id="color-modal-order"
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
                      : "Create Color"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingColor && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete Color"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-espresso/60 backdrop-blur-[2px]"
            onClick={() => {
              if (!isPending) setDeletingColor(null);
            }}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md rounded-[10px] border border-border bg-cream-light p-5 shadow-2xl space-y-4">
            <h3 className="font-serif text-xl text-foreground">Delete Color</h3>
            {deletingColor.assignedCount > 0 ? (
              <p className="text-xs leading-relaxed text-[#8A2C2C]">
                <strong>{deletingColor.name}</strong> is currently assigned to{" "}
                <strong>{deletingColor.assignedCount}</strong> product{" "}
                {deletingColor.assignedCount === 1 ? "variant" : "variants"} and
                cannot be deleted. Edit it to mark as Hidden instead, or remove
                it from those products first.
              </p>
            ) : (
              <p className="text-xs leading-relaxed text-muted">
                Are you sure you want to permanently delete color{" "}
                <strong className="text-foreground">
                  {deletingColor.name}
                </strong>
                ?
              </p>
            )}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setDeletingColor(null)}
                className="rounded-[5px] border border-border-strong bg-background px-4 py-2 text-xs font-medium text-foreground"
              >
                {deletingColor.assignedCount > 0 ? "Close" : "Cancel"}
              </button>
              {deletingColor.assignedCount === 0 && (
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

