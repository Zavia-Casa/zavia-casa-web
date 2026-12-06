"use client";

import { useEffect, useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { adminQueryKeys } from "@/lib/admin/queries";
import {
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { updateHeroBannersAction } from "@/actions/admin-settings";
import { CloudinaryImageUpload } from "@/components/admin/CloudinaryImageUpload";
import type { HeroBannerConfig } from "@/lib/catalog";

const MAX_BANNERS = 3;

interface BannerFormDraft {
  id: string;
  titleText: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  imageAlt: string;
}

function toDraft(banner: HeroBannerConfig): BannerFormDraft {
  return {
    id: banner.id,
    titleText: banner.titleLines.join("\n"),
    subtitle: banner.subtitle,
    ctaLabel: banner.ctaLabel,
    ctaHref: banner.ctaHref,
    imageUrl: banner.imageUrl ?? "",
    imageAlt: banner.imageAlt,
  };
}

function createEmptyDraft(): BannerFormDraft {
  return {
    id: `hero-${Date.now()}`,
    titleText: "",
    subtitle: "",
    ctaLabel: "",
    ctaHref: "",
    imageUrl: "",
    imageAlt: "",
  };
}

function toPayloadSlides(list: HeroBannerConfig[]) {
  return list.map((b, idx) => ({
    id: b.id || `hero-${idx + 1}`,
    titleLines: b.titleLines,
    subtitle: b.subtitle,
    ctaLabel: b.ctaLabel,
    ctaHref: b.ctaHref,
    imageUrl: b.imageUrl ?? "",
    imageAlt: b.imageAlt,
  }));
}

export function AdminBannersClient({
  initialBanners,
}: {
  initialBanners: HeroBannerConfig[];
}) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();
  const [banners, setBanners] = useState<HeroBannerConfig[]>(() =>
    initialBanners.slice(0, MAX_BANNERS)
  );
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Popup modal state for Add / Edit Banner
  const [modalMode, setModalMode] = useState<"add" | "edit" | null>(null);
  const [draft, setDraft] = useState<BannerFormDraft>(createEmptyDraft);
  const [modalError, setModalError] = useState<string | null>(null);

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
    if (banners.length >= MAX_BANNERS) return;
    setModalError(null);
    setFeedback(null);
    setDraft(createEmptyDraft());
    setModalMode("add");
  }

  function openEditModal(banner: HeroBannerConfig) {
    setModalError(null);
    setFeedback(null);
    setDraft(toDraft(banner));
    setModalMode("edit");
  }

  function persistBanners(
    nextBanners: HeroBannerConfig[],
    successText: string,
    closeModalOnSuccess = false
  ) {
    startTransition(async () => {
      const res = await updateHeroBannersAction({
        slides: toPayloadSlides(nextBanners),
      });

      if (!res.success) {
        if (closeModalOnSuccess) {
          setModalError(res.error.message);
        } else {
          setFeedback({ type: "error", text: res.error.message });
        }
        return;
      }

      setBanners(nextBanners);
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
      setModalError("Please add at least a banner image or a headline.");
      return;
    }

    const nextItem: HeroBannerConfig = {
      id: draft.id || `hero-${Date.now()}`,
      titleLines,
      subtitle: draft.subtitle.trim(),
      ctaLabel: draft.ctaLabel.trim(),
      ctaHref: draft.ctaHref.trim(),
      imageUrl: trimmedImageUrl || null,
      imageAlt: draft.imageAlt.trim(),
    };

    const nextList =
      modalMode === "edit"
        ? banners.map((b) => (b.id === nextItem.id ? nextItem : b))
        : [...banners, nextItem].slice(0, MAX_BANNERS);

    persistBanners(
      nextList,
      modalMode === "edit" ? "Banner updated." : "Banner added.",
      true
    );
  }

  function handleRemove(id: string) {
    setFeedback(null);
    const nextList = banners.filter((b) => b.id !== id);
    persistBanners(nextList, "Banner removed.");
  }

  function handleMove(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= banners.length) return;
    setFeedback(null);
    const nextList = [...banners];
    const [moved] = nextList.splice(index, 1);
    nextList.splice(targetIndex, 0, moved);
    persistBanners(nextList, "Banner order updated.");
  }

  return (
    <>
      <div className="space-y-5">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-border bg-cream-light p-4">
          <div>
            <h2 className="font-serif text-xl text-foreground">
              Homepage Hero Banners ({banners.length}/{MAX_BANNERS})
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Upload up to {MAX_BANNERS} banners. Multiple banners automatically
              slide in a carousel on the homepage.
            </p>
          </div>

          <button
            type="button"
            disabled={banners.length >= MAX_BANNERS || isPending}
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>
              {banners.length >= MAX_BANNERS
                ? "Max 3 Banners Reached"
                : "Add Banner"}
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

        {/* Banners List */}
        {banners.length === 0 ? (
          <div className="rounded-[8px] border border-dashed border-border-strong bg-cream-light px-6 py-12 text-center space-y-3">
            <p className="font-serif text-xl text-foreground">
              No hero banners yet
            </p>
            <p className="text-xs text-muted">
              Click Add Banner to upload up to {MAX_BANNERS} homepage carousel
              banners.
            </p>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 rounded-[5px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Banner</span>
            </button>
          </div>
        ) : (
          <div className="divide-y divide-border rounded-[8px] border border-border bg-cream-light">
            {banners.map((banner, index) => (
              <div
                key={banner.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-14 w-24 shrink-0 overflow-hidden rounded-[6px] border border-border bg-ivory flex items-center justify-center">
                    {banner.imageUrl ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={banner.imageUrl}
                        alt={banner.imageAlt || `Banner ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="h-5 w-5 text-muted" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-muted">
                      Slide {index + 1}
                    </p>
                    <p className="font-serif text-lg text-foreground truncate">
                      {banner.titleLines.length > 0
                        ? banner.titleLines.join(" ")
                        : "Image-only banner"}
                    </p>
                    {banner.subtitle && (
                      <p className="text-xs text-muted truncate max-w-md">
                        {banner.subtitle}
                      </p>
                    )}
                    {banner.ctaLabel && (
                      <p className="text-[11px] text-foreground/70 mt-0.5 truncate">
                        CTA: {banner.ctaLabel}
                        {banner.ctaHref ? ` → ${banner.ctaHref}` : ""}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => openEditModal(banner)}
                    className="inline-flex items-center gap-1.5 rounded-[5px] border border-border-strong bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:border-chocolate hover:text-chocolate transition-colors disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    disabled={index === 0 || isPending}
                    onClick={() => handleMove(index, -1)}
                    aria-label={`Move Slide ${index + 1} up`}
                    className="rounded-[5px] border border-border bg-background p-1.5 text-muted hover:text-foreground disabled:opacity-35"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={index === banners.length - 1 || isPending}
                    onClick={() => handleMove(index, 1)}
                    aria-label={`Move Slide ${index + 1} down`}
                    className="rounded-[5px] border border-border bg-background p-1.5 text-muted hover:text-foreground disabled:opacity-35"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => handleRemove(banner.id)}
                    aria-label={`Delete Slide ${index + 1}`}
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

      {/* Add / Edit Banner Popup Modal */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={modalMode === "edit" ? "Edit Banner" : "Add Banner"}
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
                  {modalMode === "edit" ? "Edit Banner" : "Add Banner"}
                </h3>
                <p className="text-[11px] text-muted">
                  Configure the banner image, headline, and button link.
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
              {/* Image Upload */}
              <div className="space-y-2.5">
                <label className="block text-xs font-medium">
                  Banner Image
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
                      alt={draft.imageAlt || "Uploaded banner image"}
                      className="h-full w-full object-cover object-center"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="modal-banner-image-url"
                    className="block text-xs font-medium mb-1"
                  >
                    Image URL
                  </label>
                  <input
                    id="modal-banner-image-url"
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
                    htmlFor="modal-banner-image-alt"
                    className="block text-xs font-medium mb-1"
                  >
                    Image Alt Text
                  </label>
                  <input
                    id="modal-banner-image-alt"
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

              <div>
                <label
                  htmlFor="modal-banner-title"
                  className="block text-xs font-medium mb-1"
                >
                  Headline (one line per break)
                </label>
                <textarea
                  id="modal-banner-title"
                  rows={2}
                  value={draft.titleText}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, titleText: e.target.value }))
                  }
                  placeholder="Enter headline"
                  className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-banner-subtitle"
                  className="block text-xs font-medium mb-1"
                >
                  Subtitle
                </label>
                <textarea
                  id="modal-banner-subtitle"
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
                    htmlFor="modal-banner-cta-label"
                    className="block text-xs font-medium mb-1"
                  >
                    Button Label
                  </label>
                  <input
                    id="modal-banner-cta-label"
                    type="text"
                    value={draft.ctaLabel}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        ctaLabel: e.target.value,
                      }))
                    }
                    placeholder="Enter button label"
                    className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-banner-cta-href"
                    className="block text-xs font-medium mb-1"
                  >
                    Button Link
                  </label>
                  <input
                    id="modal-banner-cta-href"
                    type="text"
                    value={draft.ctaHref}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        ctaHref: e.target.value,
                      }))
                    }
                    placeholder="Enter button link"
                    className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                  />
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
                      : "Add Banner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
