"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  GripVertical,
  ImagePlus,
  RefreshCw,
  Star,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";

export interface ManagedMediaItem {
  localId: string;
  id?: string; // existing product_images.id when editing
  cloudinaryUrl: string;
  altText: string;
  previewUrl: string;
  status: "ready" | "uploading" | "error";
  progress: number;
  errorMessage?: string;
  file?: File;
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE_BYTES = 1 * 1024 * 1024;
const DEFAULT_MAX_IMAGES = 5;
const PRODUCT_IMAGE_MAX_DIMENSION = 1600;
const PRODUCT_IMAGE_WEBP_QUALITY = 0.9;

/**
 * Compresses product photographs client-side to high-quality WebP (1600px max edge,
 * 0.90 quality) so clarity remains sharp while minimizing Cloudinary storage & bandwidth.
 * Returns the original file if compression does not reduce size or fails.
 */
async function compressProductImage(file: File): Promise<File> {
  if (typeof window === "undefined") return file;

  let objectUrl = "";
  try {
    objectUrl = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Image decode failed"));
      el.src = objectUrl;
    });

    const { naturalWidth: width, naturalHeight: height } = img;
    if (!width || !height) return file;

    const scale = Math.min(
      1,
      PRODUCT_IMAGE_MAX_DIMENSION / Math.max(width, height)
    );
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", PRODUCT_IMAGE_WEBP_QUALITY)
    );

    if (!blob || blob.size <= 0 || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "product-image";
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  } catch {
    return file;
  } finally {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

interface ProductMediaManagerProps {
  items: ManagedMediaItem[];
  onChange: (
    updater:
      | ManagedMediaItem[]
      | ((prev: ManagedMediaItem[]) => ManagedMediaItem[])
  ) => void;
  productName: string;
  error?: string;
  maxImages?: number;
  title?: string;
  subtitle?: string;
  compact?: boolean;
  folder?: "products" | "variants";
}

export function ProductMediaManager({
  items,
  onChange,
  productName,
  error,
  maxImages = DEFAULT_MAX_IMAGES,
  title = "Product Images",
  subtitle = "Upload up to 5 product photographs (JPEG, PNG, WebP • Max 1 MB each).",
  compact = false,
  folder = "products",
}: ProductMediaManagerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [dropError, setDropError] = useState<string | null>(null);

  async function uploadSingleFile(localId: string, file: File) {
    // 1. Validate client-side before compressing or requesting signature
    if (!ALLOWED_TYPES.includes(file.type)) {
      onChange((prev) =>
        prev.map((item) =>
          item.localId === localId
            ? {
                ...item,
                status: "error",
                progress: 0,
                errorMessage: "Only JPEG, PNG, and WebP images are supported.",
              }
            : item
        )
      );
      return;
    }

    if (file.size <= 0 || file.size > MAX_SIZE_BYTES) {
      onChange((prev) =>
        prev.map((item) =>
          item.localId === localId
            ? {
                ...item,
                status: "error",
                progress: 0,
                errorMessage: "Image must be 1 MB or smaller.",
              }
            : item
        )
      );
      return;
    }

    onChange((prev) =>
      prev.map((item) =>
        item.localId === localId
          ? { ...item, status: "uploading", progress: 5, errorMessage: undefined }
          : item
      )
    );

    try {
      const uploadFile = await compressProductImage(file);
      const cloudinaryFolder =
        folder === "variants" ? "zavia-casa/variants" : "zavia-casa/products";

      const signRes = await fetch("/api/admin/cloudinary/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          folder: cloudinaryFolder,
          mimeType: uploadFile.type,
          fileSizeBytes: uploadFile.size,
        }),
      });

      const signJson = (await signRes.json()) as {
        success?: boolean;
        data?: {
          cloudName: string;
          apiKey: string;
          timestamp: number;
          folder: string;
          signature: string;
        };
        error?: { message?: string };
      };

      if (!signRes.ok || !signJson.success || !signJson.data) {
        throw new Error(
          signJson.error?.message || "Unable to authorize Cloudinary upload."
        );
      }

      const { cloudName, apiKey, timestamp, signature } = signJson.data;
      const formData = new FormData();
      formData.append("file", uploadFile);
      formData.append("api_key", apiKey);
      formData.append("timestamp", String(timestamp));
      formData.append("folder", cloudinaryFolder);
      formData.append("signature", signature);

      const secureUrl = await new Promise<string>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open(
          "POST",
          `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`
        );

        xhr.upload.onprogress = (event) => {
          if (event.lengthComputable) {
            const pct = Math.min(
              95,
              Math.max(10, Math.round((event.loaded / event.total) * 95))
            );
            onChange((prev) =>
              prev.map((item) =>
                item.localId === localId ? { ...item, progress: pct } : item
              )
            );
          }
        };

        xhr.onload = () => {
          try {
            const parsed = JSON.parse(xhr.responseText) as {
              secure_url?: string;
              error?: { message?: string };
            };
            if (xhr.status >= 200 && xhr.status < 300 && parsed.secure_url) {
              resolve(parsed.secure_url);
            } else {
              reject(
                new Error(
                  parsed.error?.message || `Upload failed (${xhr.status}).`
                )
              );
            }
          } catch {
            reject(new Error("Unexpected response from Cloudinary."));
          }
        };

        xhr.onerror = () => reject(new Error("Network error during upload."));
        xhr.send(formData);
      });

      onChange((prev) =>
        prev.map((item) => {
          if (item.localId !== localId) return item;
          if (item.previewUrl.startsWith("blob:")) {
            URL.revokeObjectURL(item.previewUrl);
          }
          return {
            ...item,
            cloudinaryUrl: secureUrl,
            previewUrl: secureUrl,
            status: "ready",
            progress: 100,
            errorMessage: undefined,
            file: undefined,
          };
        })
      );
    } catch (err) {
      onChange((prev) =>
        prev.map((item) =>
          item.localId === localId
            ? {
                ...item,
                status: "error",
                progress: 0,
                errorMessage:
                  err instanceof Error ? err.message : "Upload failed.",
              }
            : item
        )
      );
    }
  }

  function handleFilesSelected(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setDropError(null);

    const remainingSlots = maxImages - items.length;
    if (remainingSlots <= 0) {
      setDropError(`Maximum ${maxImages} images allowed.`);
      return;
    }

    const incoming = Array.from(fileList).slice(0, remainingSlots);
    if (fileList.length > remainingSlots) {
      setDropError(
        `Maximum ${maxImages} images allowed. Only ${remainingSlots} more image(s) were added.`
      );
    }

    const newEntries: ManagedMediaItem[] = incoming.map((file) => ({
      localId: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      cloudinaryUrl: "",
      altText: productName || file.name.replace(/\.[^.]+$/, ""),
      previewUrl: URL.createObjectURL(file),
      status: "uploading",
      progress: 0,
      file,
    }));

    onChange((prev) => [...prev, ...newEntries]);

    for (const entry of newEntries) {
      if (entry.file) {
        void uploadSingleFile(entry.localId, entry.file);
      }
    }
  }

  function handleRemove(localId: string) {
    const target = items.find((i) => i.localId === localId);
    if (target?.cloudinaryUrl && target.cloudinaryUrl.includes("res.cloudinary.com")) {
      void fetch("/api/admin/cloudinary/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: target.cloudinaryUrl }),
      }).catch(() => {
        // Best-effort cleanup; saveAdminProductAction also reconciles removed images
      });
    }

    onChange((prev) => {
      const current = prev.find((i) => i.localId === localId);
      if (current?.previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(current.previewUrl);
      }
      return prev.filter((i) => i.localId !== localId);
    });
  }

  function handleSetPrimary(index: number) {
    if (index === 0) return;
    onChange((prev) => {
      if (index < 0 || index >= prev.length) return prev;
      const copy = [...prev];
      const [picked] = copy.splice(index, 1);
      copy.unshift(picked);
      return copy;
    });
  }

  function handleMove(from: number, to: number) {
    if (to < 0 || to >= items.length || from === to) return;
    onChange((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(from, 1);
      copy.splice(to, 0, moved);
      return copy;
    });
  }

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      {!compact && (
        <div className="flex flex-wrap sm:flex-nowrap items-start sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-serif text-lg text-foreground">{title}</h3>
            <p className="text-xs text-muted">{subtitle}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="whitespace-nowrap rounded-full border border-border bg-ivory px-3 py-1 text-[11px] font-medium text-foreground">
              {items.length} / {maxImages} images
            </span>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={items.length >= maxImages}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[6px] bg-ivory px-3 py-1.5 text-xs font-medium text-foreground ring-1 ring-border-strong/60 hover:bg-beige transition-colors disabled:opacity-50"
            >
              <ImagePlus className="h-3.5 w-3.5 shrink-0" />
              <span>Browse Files</span>
            </button>
          </div>
        </div>
      )}

      {/* Dropzone */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => {
          if (items.length < maxImages) fileInputRef.current?.click();
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (items.length < maxImages) fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingFiles(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setIsDraggingFiles(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingFiles(false);
          handleFilesSelected(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center rounded-[8px] px-4 text-center transition-colors ring-1",
          compact ? "py-4" : "py-7",
          items.length >= maxImages
            ? "cursor-not-allowed bg-ivory/40 ring-border-strong/30 opacity-75"
            : "cursor-pointer",
          isDraggingFiles
            ? "bg-beige/80 ring-chocolate"
            : "bg-background/70 ring-border-strong/50 hover:bg-ivory/60"
        )}
      >
        <UploadCloud
          className={cn("text-muted-brown mb-1.5", compact ? "h-5 w-5" : "h-6 w-6")}
        />
        <p className="text-xs font-medium text-foreground">
          {items.length >= maxImages
            ? `Maximum ${maxImages} images reached (${items.length}/${maxImages})`
            : "Drop product photographs here, or click to browse"}
        </p>
        <p className="mt-1 text-[11px] text-muted">
          Your product images are securely uploaded and optimized. ({items.length}/{maxImages})
        </p>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            handleFilesSelected(e.target.files);
            e.target.value = "";
          }}
          className="sr-only"
        />
      </div>

      {(dropError || error) && (
        <p className="flex items-center gap-1.5 text-xs text-[#8A2C2C]">
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{dropError || error}</span>
        </p>
      )}

      {/* Image Grid */}
      {items.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {items.map((item, idx) => {
            const isPrimary = idx === 0;
            const src =
              item.status === "ready" && item.cloudinaryUrl
                ? optimizeCloudinaryUrl(item.cloudinaryUrl, 400)
                : item.previewUrl;

            return (
              <div
                key={item.localId}
                draggable={item.status === "ready"}
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null && dragIndex !== idx) {
                    setDragOverIndex(idx);
                  }
                }}
                onDragLeave={() => setDragOverIndex(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  if (dragIndex !== null && dragIndex !== idx) {
                    handleMove(dragIndex, idx);
                  }
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                onDragEnd={() => {
                  setDragIndex(null);
                  setDragOverIndex(null);
                }}
                className={cn(
                  "group relative flex flex-col overflow-hidden rounded-[8px] bg-background ring-1 transition-all",
                  isPrimary
                    ? "ring-2 ring-chocolate"
                    : "ring-border-strong/50",
                  dragOverIndex === idx && "ring-2 ring-gold scale-[0.98]"
                )}
              >
                <div className="relative aspect-[4/5] w-full bg-ivory overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src ?? undefined}
                    alt={item.altText || productName || `Product image ${idx + 1}`}
                    className="h-full w-full object-cover object-top"
                  />

                  {/* Primary Badge */}
                  {isPrimary && (
                    <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-[4px] bg-chocolate px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-cream-light">
                      <Star className="h-2.5 w-2.5 fill-current" />
                      Primary
                    </span>
                  )}

                  {/* Drag Handle */}
                  {item.status === "ready" && (
                    <span
                      title="Drag to reorder"
                      className="absolute top-2 right-2 rounded-[4px] bg-background/85 p-1 text-muted-brown opacity-80 group-hover:opacity-100 cursor-grab"
                    >
                      <GripVertical className="h-3.5 w-3.5" />
                    </span>
                  )}

                  {/* Upload Progress Overlay */}
                  {item.status === "uploading" && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-espresso/55 px-3 text-cream-light">
                      <p className="text-[11px] font-medium">
                        Uploading {item.progress}%
                      </p>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-cream-light/30">
                        <div
                          className="h-full bg-cream-light transition-all duration-150"
                          style={{ width: `${item.progress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Error Overlay */}
                  {item.status === "error" && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#5E1E1E]/85 p-2.5 text-center text-cream-light">
                      <AlertCircle className="h-4 w-4 mb-1" />
                      <p className="text-[10px] leading-tight line-clamp-3">
                        {item.errorMessage || "Upload failed"}
                      </p>
                      {item.file && (
                        <button
                          type="button"
                          onClick={() =>
                            item.file && uploadSingleFile(item.localId, item.file)
                          }
                          className="mt-2 inline-flex items-center gap-1 rounded-[4px] bg-cream-light px-2 py-1 text-[10px] font-medium text-chocolate hover:bg-ivory"
                        >
                          <RefreshCw className="h-2.5 w-2.5" />
                          Retry
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Controls Footer */}
                <div className="flex items-center justify-between gap-1 bg-cream-light px-2 py-1.5 text-[11px]">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, idx - 1)}
                      disabled={idx === 0}
                      aria-label="Move image left"
                      className="rounded p-1 text-muted hover:bg-ivory hover:text-foreground disabled:opacity-30"
                    >
                      <ArrowLeft className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, idx + 1)}
                      disabled={idx === items.length - 1}
                      aria-label="Move image right"
                      className="rounded p-1 text-muted hover:bg-ivory hover:text-foreground disabled:opacity-30"
                    >
                      <ArrowRight className="h-3 w-3" />
                    </button>
                    {!isPrimary && item.status === "ready" && (
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(idx)}
                        className="rounded px-1.5 py-0.5 text-[10px] font-medium text-chocolate hover:bg-ivory"
                      >
                        Set Primary
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleRemove(item.localId)}
                    aria-label="Remove image"
                    className="rounded p-1 text-[#8A2C2C] hover:bg-[#8A2C2C]/10"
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
  );
}
