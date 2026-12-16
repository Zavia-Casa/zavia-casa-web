"use client";

import { useEffect, useState, useTransition } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { updateDualPromoBannersAction } from "@/actions/admin-settings";
import { AdminConfirmModal } from "@/components/admin/AdminConfirmModal";
import { CloudinaryImageUpload } from "@/components/admin/CloudinaryImageUpload";
import { adminFetchers, adminQueryKeys } from "@/lib/admin/queries";
import type { DualPromoBannerItem } from "@/lib/catalog";

const MAX_PROMO_BANNERS = 2;
const FIXED_PROMO_CTA_LABEL = "Shop Now";

function extractCategorySlugFromHref(href: string): string {
  const trimmed = href.trim();
  const match = trimmed.match(/[?&]category=([^&#]+)/i);
  if (match?.[1]) {
    try {
      return decodeURIComponent(match[1]).trim().toLowerCase();
    } catch {
      return match[1].trim().toLowerCase();
    }
  }
  return "";
}

function buildCategoryHref(slug: string): string {
  return slug ? `/shop?category=${encodeURIComponent(slug)}` : "/shop";
}

interface PromoFormDraft {
  id: string;
  titleText: string;
  subtitle: string;
  badge: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  imageAlt: string;
}

function toDraft(item: DualPromoBannerItem): PromoFormDraft {
  const categorySlug = extractCategorySlugFromHref(item.ctaHref);
  return {
    id: item.id,
    titleText: item.titleLines.join("\n"),
    subtitle: item.subtitle,
    badge: item.badge ?? "",
    ctaLabel: FIXED_PROMO_CTA_LABEL,
    ctaHref: buildCategoryHref(categorySlug),
    imageUrl: item.imageUrl ?? "",
    imageAlt: item.imageAlt,
  };
}

function createEmptyDraft(): PromoFormDraft {
  return {
    id: `promo-${Date.now()}`,
    titleText: "",
    subtitle: "",
    badge: "",
    ctaLabel: FIXED_PROMO_CTA_LABEL,
    ctaHref: "/shop",
    imageUrl: "",
    imageAlt: "",
  };
}

function toPayload(list: DualPromoBannerItem[]) {
  return list.map((item, idx) => ({
    id: item.id || `promo-${idx + 1}`,
    titleLines: item.titleLines,
    subtitle: item.subtitle,
    badge: item.badge ?? "",
    ctaLabel: item.ctaLabel,
    ctaHref: item.ctaHref,
    imageUrl: item.imageUrl ?? "",
    imageAlt: item.imageAlt,
  }));
}

export function AdminPromoBannersClient({
  initialPromoBanners,
}: {
  initialPromoBanners: DualPromoBannerItem[];
}) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const { data: categoriesData } = useQuery({
    queryKey: adminQueryKeys.categories(),
    queryFn: adminFetchers.categories,
  });
  const activeCategories = (categoriesData?.categories ?? []).filter(
    (c) => c.is_active
  );
  const [promos, setPromos] = useState<DualPromoBannerItem[]>(() =>
    initialPromoBanners.slice(0, MAX_PROMO_BANNERS)
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [draft, setDraft] = useState<PromoFormDraft>(createEmptyDraft);
  const [modalError, setModalError] = useState<string | null>(null);
  const [deletingPromo, setDeletingPromo] = useState<{
    item: DualPromoBannerItem;
    index: number;
  } | null>(null);

  useEffect(() => {
    if (!modalMode) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) {
        setModalMode(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalMode, isPending]);

  function openAddModal() {
    if (promos.length >= MAX_PROMO_BANNERS) return;
    setModalError(null);
    setFeedback(null);
    setDraft(createEmptyDraft());
    setModalMode("add");
  }

  function openEditModal(item: DualPromoBannerItem) {
    setModalError(null);
    setFeedback(null);
    setDraft(toDraft(item));
    setModalMode("edit");
  }

  function persistPromos(
    nextList: DualPromoBannerItem[],
    successText: string,
    closeModalOnSuccess = false
  ) {
    startTransition(async () => {
      const res = await updateDualPromoBannersAction({
        dual: toPayload(nextList),
      });

      if (!res.success) {
        if (closeModalOnSuccess) {
          setModalError(res.error.message);
        } else {
          setFeedback({ type: "error", text: res.error.message });
        }
        return;
      }

      setPromos(nextList);
      setFeedback({ type: "success", text: successText });
      if (closeModalOnSuccess) {
        setModalMode(null);
      }
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.banners(),
      });
    });
  }

  function handleModalSubmit(e: React.FormEvent) {
    e.preventDefault();
    setModalError(null);

    const titleLines = draft.titleText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const trimmedImageUrl = draft.imageUrl.trim();

    if (titleLines.length === 0 && !trimmedImageUrl) {
      setModalError("Please add at least a background image or a headline.");
      return;
    }

    const nextItem: DualPromoBannerItem = {
      id: draft.id || `promo-${Date.now()}`,
      titleLines,
      subtitle: draft.subtitle.trim(),
      badge: draft.badge.trim() || null,
      ctaLabel: draft.ctaLabel.trim(),
      ctaHref: draft.ctaHref.trim(),
      imageUrl: trimmedImageUrl || null,
      imageAlt: draft.imageAlt.trim(),
    };

    const nextList =
      modalMode === "edit"
        ? promos.map((p) => (p.id === nextItem.id ? nextItem : p))
        : [...promos, nextItem].slice(0, MAX_PROMO_BANNERS);

    persistPromos(
      nextList,
      modalMode === "edit"
        ? "Promotional banner updated."
        : "Promotional banner added.",
      true
    );
  }

  function handleConfirmDelete() {
    if (!deletingPromo) return;
    const targetId = deletingPromo.item.id;
    setFeedback(null);
    const nextList = promos.filter((p) => p.id !== targetId);
    startTransition(async () => {
      const res = await updateDualPromoBannersAction({
        dual: toPayload(nextList),
      });

      if (!res.success) {
        setFeedback({ type: "error", text: res.error.message });
        setDeletingPromo(null);
        return;
      }

      setPromos(nextList);
      setDeletingPromo(null);
      setFeedback({ type: "success", text: "Promotional banner removed." });
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.banners(),
      });
    });
  }

  function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= promos.length) return;
    setFeedback(null);
    const nextList = [...promos];
    const [moved] = nextList.splice(index, 1);
    nextList.splice(targetIndex, 0, moved);
    persistPromos(nextList, "Promotional banner order updated.");
  }

  return (
    <>
      <div className="space-y-4">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-border bg-cream-light p-4">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              Promotional Banners ({promos.length}/{MAX_PROMO_BANNERS})
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Manage the 2 side-by-side promotional cards displayed below New
              Arrivals on the homepage.
            </p>
          </div>

          <button
            type="button"
            disabled={promos.length >= MAX_PROMO_BANNERS || isPending}
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>
              {promos.length >= MAX_PROMO_BANNERS
                ? "Max 2 Banners Reached"
                : "Add Promo Banner"}
            </span>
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

        {/* Promo Banners List */}
        {promos.length === 0 ? (
          <div className="rounded-[8px] border border-dashed border-border-strong bg-cream-light px-6 py-10 text-center space-y-3">
            <p className="font-serif text-xl text-foreground">
              No promotional banners configured
            </p>
            <p className="text-xs text-muted">
              Add up to {MAX_PROMO_BANNERS} promotional cards with custom
              content and background images.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Promo Banner</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-border rounded-[8px] border border-border bg-cream-light">
            {promos.map((item, index) => (
              <div
                key={item.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-14 w-24 shrink-0 overflow-hidden rounded-[6px] border border-border bg-ivory flex items-center justify-center">
                    {item.imageUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={item.imageUrl}
                        alt={item.imageAlt || `Promo ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="h-5 w-5 text-muted" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-[10px] uppercase tracking-[0.16em] text-muted">
                        Card {index + 1}
                      </p>
                      {item.badge && (
                        <span className="rounded bg-ivory border border-border px-1.5 py-0.5 text-[10px] font-semibold text-foreground">
                          {item.badge}
                        </span>
                      )}
                    </div>
                    <p className="font-serif text-lg text-foreground truncate">
                      {item.titleLines.length > 0
                        ? item.titleLines.join(" ")
                        : "Image-only promo banner"}
                    </p>
                    {item.subtitle && (
                      <p className="text-xs text-muted truncate max-w-md">
                        {item.subtitle}
                      </p>
                    )}
                    {item.ctaLabel && (
                      <p className="text-[11px] text-foreground/70 mt-0.5 truncate">
                        CTA: {item.ctaLabel}
                        {item.ctaHref ? ` → ${item.ctaHref}` : ""}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => openEditModal(item)}
                    className="inline-flex items-center gap-1.5 rounded-[5px] border border-border-strong bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-chocolate hover:text-chocolate transition-colors disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    disabled={index === 0 || isPending}
                    onClick={() => handleMove(index, -1)}
                    aria-label={`Move Promo ${index + 1} up`}
                    className="rounded-[5px] border border-border bg-background p-1.5 text-muted hover:text-foreground disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={index === promos.length - 1 || isPending}
                    onClick={() => handleMove(index, 1)}
                    aria-label={`Move Promo ${index + 1} down`}
                    className="rounded-[5px] border border-border bg-background p-1.5 text-muted hover:text-foreground disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setDeletingPromo({ item, index })}
                    aria-label={`Delete Promo ${index + 1}`}
                    className="rounded-[5px] border border-border bg-background p-1.5 text-muted hover:border-[#8A2C2C] hover:text-[#8A2C2C] disabled:opacity-35"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Promo Banner Popup Modal */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            modalMode === "edit"
              ? "Edit Promotional Banner"
              : "Add Promotional Banner"
          }
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="fixed inset-0 bg-espresso/60 backdrop-blur-[2px]"
            onClick={() => {
              if (!isPending) setModalMode(null);
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-[10px] border border-border bg-cream-light shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
              <div>
                <h3 className="font-serif text-xl text-foreground">
                  {modalMode === "edit"
                    ? "Edit Promotional Banner"
                    : "Add Promotional Banner"}
                </h3>
                <p className="text-[11px] text-muted">
                  Update the background image, headline, offer badge, and button
                  link.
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
              {/* Background Image Upload + Preview */}
              <div className="space-y-2.5">
                <label className="block text-xs font-medium">
                  Background Image
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <CloudinaryImageUpload
                    folder="zavia-casa/banners"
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
                  <div className="relative h-40 w-full overflow-hidden rounded-[6px] border border-border bg-ivory">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={draft.imageUrl.trim()}
                      alt={draft.imageAlt || "Uploaded promotional image"}
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="promo-modal-image-url"
                    className="block text-xs font-medium mb-1"
                  >
                    Image URL
                  </label>
                  <input
                    id="promo-modal-image-url"
                    type="text"
                    value={draft.imageUrl}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        imageUrl: e.target.value,
                      }))
                    }
                    placeholder="Enter image URL"
                    className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="promo-modal-image-alt"
                    className="block text-xs font-medium mb-1"
                  >
                    Image Alt Text
                  </label>
                  <input
                    id="promo-modal-image-alt"
                    type="text"
                    value={draft.imageAlt}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        imageAlt: e.target.value,
                      }))
                    }
                    placeholder="Enter image alt text"
                    className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="promo-modal-title"
                    className="block text-xs font-medium mb-1"
                  >
                    Headline (one line per break)
                  </label>
                  <textarea
                    id="promo-modal-title"
                    rows={2}
                    value={draft.titleText}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        titleText: e.target.value,
                      }))
                    }
                    placeholder="Enter headline"
                    className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="promo-modal-badge"
                    className="block text-xs font-medium mb-1"
                  >
                    Offer Badge (Optional)
                  </label>
                  <input
                    id="promo-modal-badge"
                    type="text"
                    value={draft.badge}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, badge: e.target.value }))
                    }
                    placeholder="Enter offer badge"
                    className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="promo-modal-subtitle"
                  className="block text-xs font-medium mb-1"
                >
                  Subtitle
                </label>
                <textarea
                  id="promo-modal-subtitle"
                  rows={2}
                  value={draft.subtitle}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, subtitle: e.target.value }))
                  }
                  placeholder="Enter subtitle"
                  className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="promo-modal-cta-label"
                    className="block text-xs font-medium mb-1"
                  >
                    Button Label
                  </label>
                  <input
                    id="promo-modal-cta-label"
                    type="text"
                    readOnly
                    value={FIXED_PROMO_CTA_LABEL}
                    className="w-full rounded-[5px] border border-border-strong/50 bg-ivory/70 px-3 py-2 text-xs text-muted cursor-not-allowed"
                  />
                </div>

                <div>
                  <label
                    htmlFor="promo-modal-category"
                    className="block text-xs font-medium mb-1"
                  >
                    Category Link
                  </label>
                  <select
                    id="promo-modal-category"
                    value={extractCategorySlugFromHref(draft.ctaHref)}
                    onChange={(e) => {
                      const slug = e.target.value;
                      setDraft((prev) => ({
                        ...prev,
                        ctaLabel: FIXED_PROMO_CTA_LABEL,
                        ctaHref: buildCategoryHref(slug),
                      }));
                    }}
                    className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs text-foreground"
                  >
                    <option value="">All Products (/shop)</option>
                    {activeCategories.map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1 text-[11px] text-muted">
                    Link: <span className="font-mono text-foreground/80">{draft.ctaHref || "/shop"}</span>
                  </p>
                </div>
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
                      : "Add Promo Banner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <AdminConfirmModal
        open={Boolean(deletingPromo)}
        title="Delete Promotional Banner"
        description={
          deletingPromo ? (
            <>
              Are you sure you want to delete{" "}
              <strong className="text-foreground">
                Card {deletingPromo.index + 1}
                {deletingPromo.item.titleLines.length > 0
                  ? ` (${deletingPromo.item.titleLines.join(" ")})`
                  : ""}
              </strong>
              ? This will remove it from the homepage promotional section.
            </>
          ) : null
        }
        confirmLabel="Delete"
        pendingLabel="Deleting..."
        variant="danger"
        isPending={isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingPromo(null)}
      />
    </>
  );
}

