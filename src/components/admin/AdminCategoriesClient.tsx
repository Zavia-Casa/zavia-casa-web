"use client";

import { useEffect, useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Image as ImageIcon, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  deleteCategoryAction,
  upsertCategoryAction,
} from "@/actions/admin-catalog";
import { CloudinaryImageUpload } from "@/components/admin/CloudinaryImageUpload";
import { adminQueryKeys } from "@/lib/admin/queries";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
}

interface CategoryFormDraft {
  id?: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  displayOrder: string;
  isActive: boolean;
}

function createEmptyDraft(nextOrder: number): CategoryFormDraft {
  return {
    name: "",
    slug: "",
    description: "",
    imageUrl: "",
    displayOrder: String(nextOrder),
    isActive: true,
  };
}

function toDraft(cat: CategoryRow): CategoryFormDraft {
  return {
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    description: cat.description ?? "",
    imageUrl: cat.image_url ?? "",
    displayOrder: String(cat.display_order),
    isActive: cat.is_active,
  };
}

export function AdminCategoriesClient({
  categories,
}: {
  categories: CategoryRow[];
}) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Add / Edit popup modal state
  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [draft, setDraft] = useState<CategoryFormDraft>(() =>
    createEmptyDraft(categories.length + 1)
  );
  const [modalError, setModalError] = useState<string | null>(null);

  // Delete confirmation modal state
  const [deletingCategory, setDeletingCategory] = useState<CategoryRow | null>(
    null
  );

  useEffect(() => {
    if (!modalMode && !deletingCategory) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) {
        setModalMode(null);
        setDeletingCategory(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalMode, deletingCategory, isPending]);

  function invalidateCategories() {
    void queryClient.invalidateQueries({
      queryKey: adminQueryKeys.categories(),
    });
    void queryClient.invalidateQueries({
      queryKey: adminQueryKeys.productsAll(),
    });
  }

  function openAddModal() {
    setModalError(null);
    setFeedback(null);
    const maxOrder = categories.reduce(
      (max, c) => Math.max(max, c.display_order),
      0
    );
    setDraft(createEmptyDraft(maxOrder + 1));
    setModalMode("add");
  }

  function openEditModal(category: CategoryRow) {
    setModalError(null);
    setFeedback(null);
    setDraft(toDraft(category));
    setModalMode("edit");
  }

  function handleModalSubmit(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);

    const computedSlug =
      draft.slug.trim() ||
      draft.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");

    startTransition(async () => {
      const res = await upsertCategoryAction({
        id: draft.id,
        name: draft.name,
        slug: computedSlug,
        description: draft.description,
        imageUrl: draft.imageUrl,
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
        text:
          modalMode === "edit" ? "Category updated." : "Category created.",
      });
      invalidateCategories();
    });
  }

  function handleConfirmDelete() {
    if (!deletingCategory) return;
    const target = deletingCategory;
    setFeedback(null);

    startTransition(async () => {
      const res = await deleteCategoryAction(target.id);
      setDeletingCategory(null);
      if (!res.success) {
        setFeedback({ type: "error", text: res.error.message });
        return;
      }
      setFeedback({
        type: "success",
        text: `"${target.name}" deleted.`,
      });
      invalidateCategories();
    });
  }

  return (
    <>
      <div className="space-y-5">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-border bg-cream-light p-4">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              All Categories ({categories.length})
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Organize your storefront catalog into browsable categories.
            </p>
          </div>

          <button
            type="button"
            disabled={isPending}
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Category</span>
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

        {/* Categories Table */}
        <div className="overflow-x-auto rounded-[8px] border border-border bg-cream-light">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-ivory/70 text-muted uppercase">
              <tr>
                <th className="p-3 w-20">Image</th>
                <th className="p-3">Name</th>
                <th className="p-3">Slug</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {categories.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted">
                    No categories yet. Click Add Category to create your first
                    one.
                  </td>
                </tr>
              ) : (
                categories.map((cat) => {
                  const thumbUrl = optimizeCloudinaryUrl(cat.image_url, 160);
                  return (
                    <tr
                      key={cat.id}
                      className="transition-colors hover:bg-ivory/40"
                    >
                      <td className="p-3">
                        <div className="h-11 w-11 overflow-hidden rounded-[6px] border border-border bg-ivory flex items-center justify-center">
                          {thumbUrl ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={thumbUrl}
                              alt={cat.name}
                              className="h-full w-full object-cover object-top"
                            />
                          ) : (
                            <ImageIcon className="h-4 w-4 text-muted/70" />
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <p className="font-medium text-foreground">
                          {cat.name}
                        </p>
                        {cat.description && (
                          <p className="text-[11px] text-muted line-clamp-1 max-w-xs mt-0.5">
                            {cat.description}
                          </p>
                        )}
                      </td>
                      <td className="p-3 text-muted">/{cat.slug}</td>
                      <td className="p-3">
                        <span
                          className={
                            cat.is_active
                              ? "inline-flex items-center rounded-full bg-ivory px-2.5 py-0.5 text-[11px] font-medium text-foreground border border-border"
                              : "inline-flex items-center rounded-full bg-background px-2.5 py-0.5 text-[11px] font-medium text-muted border border-border"
                          }
                        >
                          {cat.is_active ? "Active" : "Hidden"}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => openEditModal(cat)}
                            aria-label={`Edit ${cat.name}`}
                            title="Edit category"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] border border-border bg-background text-foreground/80 hover:border-chocolate hover:text-chocolate transition-colors disabled:opacity-40"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isPending}
                            onClick={() => setDeletingCategory(cat)}
                            aria-label={`Delete ${cat.name}`}
                            title="Delete category"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] border border-border bg-background text-muted hover:border-[#8A2C2C] hover:text-[#8A2C2C] transition-colors disabled:opacity-40"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Category Popup Modal */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={modalMode === "edit" ? "Edit Category" : "Add Category"}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-espresso/60 backdrop-blur-[2px]"
            onClick={() => {
              if (!isPending) setModalMode(null);
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[10px] border border-border bg-cream-light shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div>
                <h3 className="font-serif text-xl text-foreground">
                  {modalMode === "edit" ? "Edit Category" : "Add Category"}
                </h3>
                <p className="text-[11px] text-muted">
                  Configure the category details and thumbnail image.
                </p>
              </div>
              <button
                type="button"
                disabled={isPending}
                onClick={() => setModalMode(null)}
                aria-label="Close modal"
                className="rounded-full p-1.5 text-muted hover:bg-ivory hover:text-foreground transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="p-5 space-y-4">
              {/* Category Image Upload + Preview */}
              <div className="space-y-2.5">
                <label className="block text-xs font-medium">
                  Category Image
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <CloudinaryImageUpload
                    folder="zavia-casa/categories"
                    onUploaded={(url) =>
                      setDraft((prev) => ({ ...prev, imageUrl: url }))
                    }
                  />
                  {draft.imageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, imageUrl: "" }))
                      }
                      className="inline-flex items-center gap-1 rounded-[5px] border border-border-strong bg-background px-3 py-1.5 text-xs text-muted hover:text-[#8A2C2C] hover:border-[#8A2C2C]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Clear Image</span>
                    </button>
                  )}
                </div>

                {draft.imageUrl.trim() && (
                  <div className="relative h-36 w-36 overflow-hidden rounded-[6px] border border-border bg-ivory">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={draft.imageUrl.trim()}
                      alt={draft.name || "Uploaded category image"}
                      className="h-full w-full object-cover object-top"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="cat-modal-name"
                    className="block text-xs font-medium mb-1"
                  >
                    Category Name
                  </label>
                  <input
                    id="cat-modal-name"
                    required
                    value={draft.name}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, name: e.target.value }))
                    }
                    placeholder="Enter category name"
                    className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cat-modal-slug"
                    className="block text-xs font-medium mb-1"
                  >
                    Slug
                  </label>
                  <input
                    id="cat-modal-slug"
                    value={draft.slug}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, slug: e.target.value }))
                    }
                    placeholder="Enter slug"
                    className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="cat-modal-description"
                  className="block text-xs font-medium mb-1"
                >
                  Description
                </label>
                <textarea
                  id="cat-modal-description"
                  rows={2}
                  value={draft.description}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      description: e.target.value,
                    }))
                  }
                  placeholder="Enter description"
                  className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                <div>
                  <label
                    htmlFor="cat-modal-order"
                    className="block text-xs font-medium mb-1"
                  >
                    Display Order
                  </label>
                  <input
                    id="cat-modal-order"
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
                  <span>Active on storefront</span>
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
                  className="rounded-[5px] border border-border-strong bg-background px-4 py-2 text-xs font-medium text-foreground hover:border-chocolate transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded-[5px] bg-chocolate px-5 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-50"
                >
                  {isPending
                    ? "Saving..."
                    : modalMode === "edit"
                      ? "Save Changes"
                      : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Popup Modal */}
      {deletingCategory && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete Category"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-espresso/60 backdrop-blur-[2px]"
            onClick={() => {
              if (!isPending) setDeletingCategory(null);
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-md rounded-[10px] border border-border bg-cream-light p-5 shadow-2xl space-y-4">
            <h3 className="font-serif text-xl text-foreground">
              Delete Category
            </h3>
            <p className="text-xs leading-relaxed text-muted">
              Are you sure you want to delete{" "}
              <strong className="text-foreground">
                {deletingCategory.name}
              </strong>
              ? Products assigned to this category will become uncategorized.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setDeletingCategory(null)}
                className="rounded-[5px] border border-border-strong bg-background px-4 py-2 text-xs font-medium text-foreground hover:border-chocolate"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleConfirmDelete}
                className="rounded-[5px] bg-[#8A2C2C] px-4 py-2 text-xs font-medium text-white hover:bg-[#702222] disabled:opacity-50"
              >
                {isPending ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
