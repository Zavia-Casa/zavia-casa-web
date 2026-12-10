"use client";

import { useEffect, useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { adminQueryKeys } from "@/lib/admin/queries";
import {
  ArrowDown,
  ArrowUp,
  Image as ImageIcon,
  Monitor,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { updateHeroBannersAction } from "@/actions/admin-settings";
import { AdminConfirmModal } from "@/components/admin/AdminConfirmModal";
import { CloudinaryImageUpload } from "@/components/admin/CloudinaryImageUpload";
import type { HeroBannerConfig } from "@/lib/catalog";
import { cn } from "@/lib/utils";

const MAX_BANNERS = 3;

interface BannerFormDraft {
  id: string;
  titleText: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  imageAlt: string;
  mobileImageUrl: string;
  mobileTitleText: string;
  mobileSubtitle: string;
  mobileCtaLabel: string;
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
    mobileImageUrl: banner.mobileImageUrl ?? "",
    mobileTitleText: (banner.mobileTitleLines ?? []).join("\n"),
    mobileSubtitle: banner.mobileSubtitle ?? "",
    mobileCtaLabel: banner.mobileCtaLabel ?? "",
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
    mobileImageUrl: "",
    mobileTitleText: "",
    mobileSubtitle: "",
    mobileCtaLabel: "",
  };
}

function hasMobileOverrides(banner: HeroBannerConfig): boolean {
  return Boolean(
    banner.mobileImageUrl ||
      (banner.mobileTitleLines && banner.mobileTitleLines.length > 0) ||
      banner.mobileSubtitle?.trim() ||
      banner.mobileCtaLabel?.trim()
  );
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
    mobileImageUrl: b.mobileImageUrl ?? "",
    mobileTitleLines: b.mobileTitleLines ?? [],
    mobileSubtitle: b.mobileSubtitle ?? "",
    mobileCtaLabel: b.mobileCtaLabel ?? "",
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
  const [activeTab, setActiveTab] = useState<"desktop" | "mobile">("desktop");
  const [draft, setDraft] = useState<BannerFormDraft>(createEmptyDraft);
  const [modalError, setModalError] = useState<string | null>(null);
  const [deletingBanner, setDeletingBanner] = useState<{
    banner: HeroBannerConfig;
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
    if (banners.length >= MAX_BANNERS) return;
    setModalError(null);
    setFeedback(null);
    setActiveTab("desktop");
    setDraft(createEmptyDraft());
    setModalMode("add");
  }

  function openEditModal(banner: HeroBannerConfig) {
    setModalError(null);
    setFeedback(null);
    setActiveTab("desktop");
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
    const mobileTitleLines = draft.mobileTitleText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);
    const trimmedMobileImageUrl = draft.mobileImageUrl.trim();

    if (
      titleLines.length === 0 &&
      !trimmedImageUrl &&
      mobileTitleLines.length === 0 &&
      !trimmedMobileImageUrl
    ) {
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
      mobileImageUrl: trimmedMobileImageUrl || null,
      mobileTitleLines,
      mobileSubtitle: draft.mobileSubtitle.trim(),
      mobileCtaLabel: draft.mobileCtaLabel.trim(),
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

  function handleConfirmDelete() {
    if (!deletingBanner) return;
    const targetId = deletingBanner.banner.id;
    setFeedback(null);
    const nextList = banners.filter((b) => b.id !== targetId);
    startTransition(async () => {
      const res = await updateHeroBannersAction({
        slides: toPayloadSlides(nextList),
      });

      if (!res.success) {
        setFeedback({ type: "error", text: res.error.message });
        setDeletingBanner(null);
        return;
      }

      setBanners(nextList);
      setDeletingBanner(null);
      setFeedback({ type: "success", text: "Banner removed." });
      void queryClient.invalidateQueries({
        queryKey: adminQueryKeys.banners(),
      });
    });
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

  const draftHasMobile = Boolean(
    draft.mobileImageUrl.trim() ||
      draft.mobileTitleText.trim() ||
      draft.mobileSubtitle.trim() ||
      draft.mobileCtaLabel.trim()
  );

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
              Upload up to {MAX_BANNERS} banners with optional dedicated mobile
              images and copy.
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
            {banners.map((banner, index) => {
              const hasMobile = hasMobileOverrides(banner);
              return (
                <div
                  key={banner.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-14 w-24 shrink-0 overflow-hidden rounded-[6px] border border-border bg-ivory flex items-center justify-center">
                      {banner.imageUrl || banner.mobileImageUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={banner.imageUrl || banner.mobileImageUrl || ""}
                          alt={banner.imageAlt || `Banner ${index + 1}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="h-5 w-5 text-muted" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[10px] uppercase tracking-[0.16em] text-muted">
                          Slide {index + 1}
                        </p>
                        {hasMobile && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-ivory px-2 py-0.5 text-[10px] font-medium text-chocolate">
                            <Smartphone className="h-2.5 w-2.5" />
                            <span>Mobile Custom</span>
                          </span>
                        )}
                      </div>
                      <p className="font-serif text-lg text-foreground truncate">
                        {banner.titleLines.length > 0
                          ? banner.titleLines.join(" ")
                          : (banner.mobileTitleLines?.length ?? 0) > 0
                            ? banner.mobileTitleLines?.join(" ")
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
                      onClick={() => setDeletingBanner({ banner, index })}
                      aria-label={`Delete Slide ${index + 1}`}
                      className="rounded-[5px] border border-border bg-background p-1.5 text-muted hover:border-[#8A2C2C] hover:text-[#8A2C2C] disabled:opacity-35"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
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
                  Configure Desktop &amp; Mobile Responsive images, headlines, and
                  call-to-action.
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
              {/* Desktop vs Mobile Tab Switcher */}
              <div className="grid grid-cols-2 gap-2 rounded-[7px] bg-ivory p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab("desktop")}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-[5px] py-2 text-xs font-medium transition-colors cursor-pointer",
                    activeTab === "desktop"
                      ? "bg-white text-foreground shadow-2xs"
                      : "text-muted hover:text-foreground"
                  )}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  <span>Desktop Banner</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("mobile")}
                  className={cn(
                    "inline-flex items-center justify-center gap-2 rounded-[5px] py-2 text-xs font-medium transition-colors cursor-pointer",
                    activeTab === "mobile"
                      ? "bg-white text-foreground shadow-2xs"
                      : "text-muted hover:text-foreground"
                  )}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Mobile Responsive</span>
                  {draftHasMobile && (
                    <span className="h-1.5 w-1.5 rounded-full bg-chocolate" />
                  )}
                </button>
              </div>

              {activeTab === "desktop" ? (
                <div className="space-y-4">
                  {/* Desktop Image Upload */}
                  <div className="space-y-2.5">
                    <label className="block text-xs font-medium">
                      Desktop Banner Image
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
                        Desktop Image URL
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
                        placeholder="Enter desktop image URL"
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
                        setDraft((prev) => ({
                          ...prev,
                          subtitle: e.target.value,
                        }))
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
                        placeholder="e.g. /shop or /collections/new-arrivals"
                        className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-[6px] bg-ivory/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11.5px] text-muted">
                      Optional image &amp; copy for mobile screens (&lt; 640px).
                      When configured, mobile shows only the items entered in
                      this tab (leaving text blank shows an image-only mobile
                      banner).
                    </p>
                    {draftHasMobile && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            mobileImageUrl: "",
                            mobileTitleText: "",
                            mobileSubtitle: "",
                            mobileCtaLabel: "",
                          }))
                        }
                        className="text-[11px] font-medium text-[#8A2C2C] hover:underline shrink-0"
                      >
                        Reset Mobile Overrides
                      </button>
                    )}
                  </div>

                  {/* Mobile Image Upload */}
                  <div className="space-y-2.5">
                    <label className="block text-xs font-medium">
                      Mobile Banner Image (Recommended portrait / 3:4)
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <CloudinaryImageUpload
                        folder="zavia-casa/banners"
                        onUploaded={(url) =>
                          setDraft((prev) => ({
                            ...prev,
                            mobileImageUrl: url,
                          }))
                        }
                      />
                      {draft.mobileImageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              mobileImageUrl: "",
                            }))
                          }
                          className="inline-flex items-center gap-1 rounded-[5px] border border-border-strong bg-background px-3 py-1.5 text-xs text-muted hover:text-[#8A2C2C] hover:border-[#8A2C2C]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Clear Mobile Image</span>
                        </button>
                      )}
                    </div>

                    {draft.mobileImageUrl.trim() && (
                      <div className="relative h-48 w-36 overflow-hidden rounded-[8px] border border-border bg-ivory">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={draft.mobileImageUrl.trim()}
                          alt={
                            draft.imageAlt || "Uploaded mobile banner image"
                          }
                          className="h-full w-full object-cover object-center"
                        />
                      </div>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="modal-banner-mobile-image-url"
                      className="block text-xs font-medium mb-1"
                    >
                      Mobile Image URL
                    </label>
                    <input
                      id="modal-banner-mobile-image-url"
                      type="text"
                      value={draft.mobileImageUrl}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          mobileImageUrl: e.target.value,
                        }))
                      }
                      placeholder="Leave empty to use desktop image"
                      className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="modal-banner-mobile-title"
                      className="block text-xs font-medium mb-1"
                    >
                      Mobile Headline (one line per break)
                    </label>
                    <textarea
                      id="modal-banner-mobile-title"
                      rows={2}
                      value={draft.mobileTitleText}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          mobileTitleText: e.target.value,
                        }))
                      }
                      placeholder="Leave empty to use desktop headline"
                      className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="modal-banner-mobile-subtitle"
                      className="block text-xs font-medium mb-1"
                    >
                      Mobile Subtitle
                    </label>
                    <textarea
                      id="modal-banner-mobile-subtitle"
                      rows={2}
                      value={draft.mobileSubtitle}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          mobileSubtitle: e.target.value,
                        }))
                      }
                      placeholder="Leave empty to use desktop subtitle"
                      className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="modal-banner-mobile-cta-label"
                      className="block text-xs font-medium mb-1"
                    >
                      Mobile Button Label
                    </label>
                    <input
                      id="modal-banner-mobile-cta-label"
                      type="text"
                      value={draft.mobileCtaLabel}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          mobileCtaLabel: e.target.value,
                        }))
                      }
                      placeholder="Leave empty to use desktop button label"
                      className="w-full rounded-[5px] border border-border-strong/70 bg-background px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              )}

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

      <AdminConfirmModal
        open={Boolean(deletingBanner)}
        title="Delete Hero Banner"
        description={
          deletingBanner ? (
            <>
              Are you sure you want to delete{" "}
              <strong className="text-foreground">
                Slide {deletingBanner.index + 1}
                {deletingBanner.banner.titleLines.length > 0
                  ? ` (${deletingBanner.banner.titleLines.join(" ")})`
                  : ""}
              </strong>
              ? This will immediately remove it from the homepage carousel.
            </>
          ) : null
        }
        confirmLabel="Delete"
        pendingLabel="Deleting..."
        variant="danger"
        isPending={isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingBanner(null)}
      />
    </>
  );
}
