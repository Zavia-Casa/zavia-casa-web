"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  AlertTriangle,
  Bold,
  ChevronDown,
  ChevronRight,
  Images,
  Italic,
  List,
  ListOrdered,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { saveAdminProductAction } from "@/actions/admin-catalog";
import {
  ProductMediaManager,
  type ManagedMediaItem,
} from "@/components/admin/ProductMediaManager";
import {
  calculateDiscountPercent,
  generateProductSku,
  generateSlug,
  generateVariantSku,
  MAX_PRODUCT_IMAGES,
  MAX_VARIANT_IMAGES,
  paiseToRupeesInput,
  rupeesToPaise,
} from "@/lib/admin/product-utils";
import { cn, formatMoney } from "@/lib/utils";

export interface CategoryOption {
  id: string;
  name: string;
}

export interface AdminProductImageRow {
  id: string;
  cloudinary_url: string;
  alt_text: string;
  display_order: number;
}

export interface AdminProductVariantRow {
  id: string;
  sku: string;
  size: string;
  color: string;
  stock_quantity: number;
  is_active: boolean;
  images?: AdminProductImageRow[];
}

export interface AdminProductRecord {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  description: string;
  price_paise: number;
  compare_at_price_paise: number | null;
  is_active: boolean;
  is_featured: boolean;
  created_at: string;
  images: AdminProductImageRow[];
  variants: AdminProductVariantRow[];
}

interface VariantDraft {
  localId: string;
  id?: string;
  size: string;
  color: string;
  sku: string;
  skuManuallyEdited: boolean;
  stock: string;
  isActive: boolean;
  images: ManagedMediaItem[];
  imagesExpanded: boolean;
}

interface ProductFormModalProps {
  open: boolean;
  product: AdminProductRecord | null;
  categories: CategoryOption[];
  onClose: () => void;
  onSaved: (message: string) => void;
}

function isSingleSimpleVariant(variants: AdminProductVariantRow[]): boolean {
  if (variants.length === 0) return true;
  if (variants.length === 1) {
    const v = variants[0];
    return (
      v.size.toLowerCase() === "one size" &&
      (v.color.toLowerCase() === "default" || v.color.toLowerCase() === "standard")
    );
  }
  return false;
}

export function ProductFormModal({
  open,
  product,
  categories,
  onClose,
  onSaved,
}: ProductFormModalProps) {
  if (!open) return null;
  return (
    <ProductFormModalContent
      key={product?.id ?? "new"}
      product={product}
      categories={categories}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function ProductFormModalContent({
  product,
  categories,
  onClose,
  onSaved,
}: Omit<ProductFormModalProps, "open">) {
  const isEdit = Boolean(product);
  const [isPending, startTransition] = useTransition();
  const titleId = "product-form-modal-title";
  const nameInputRef = useRef<HTMLInputElement>(null);
  const simpleSkuInputRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  const sortedInitialImages = useMemo(
    () =>
      product
        ? [...product.images].sort((a, b) => a.display_order - b.display_order)
        : [],
    [product]
  );
  const initialSimple = product ? isSingleSimpleVariant(product.variants) : true;
  const defaultCategoryId = product
    ? (product.category_id ?? categories[0]?.id ?? "")
    : (categories[0]?.id ?? "");

  // Basic Information
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(Boolean(product));
  const [description, setDescription] = useState(product?.description ?? "");
  const [categoryId, setCategoryId] = useState(defaultCategoryId);
  const [isActive, setIsActive] = useState(product ? product.is_active : true);
  const [isFeatured, setIsFeatured] = useState(product ? product.is_featured : false);

  // Pricing (INR string)
  const [priceInr, setPriceInr] = useState(
    product ? paiseToRupeesInput(product.price_paise) : ""
  );
  const [compareInr, setCompareInr] = useState(
    product ? paiseToRupeesInput(product.compare_at_price_paise) : ""
  );

  // Media
  const [mediaItems, setMediaItems] = useState<ManagedMediaItem[]>(() =>
    sortedInitialImages.map((img) => ({
      localId: img.id,
      id: img.id,
      cloudinaryUrl: img.cloudinary_url,
      altText: img.alt_text,
      previewUrl: img.cloudinary_url,
      status: "ready",
      progress: 100,
    }))
  );

  // Variants vs Simple
  const [hasVariants, setHasVariants] = useState(!initialSimple);
  const [simpleVariantId] = useState<string | undefined>(
    initialSimple ? product?.variants[0]?.id : undefined
  );
  const [simpleSku, setSimpleSku] = useState(
    initialSimple ? (product?.variants[0]?.sku ?? "") : ""
  );
  const [simpleSkuManuallyEdited, setSimpleSkuManuallyEdited] = useState(
    Boolean(product && initialSimple && product.variants[0]?.sku)
  );
  const [simpleStock, setSimpleStock] = useState(
    initialSimple && product?.variants[0]
      ? String(product.variants[0].stock_quantity)
      : "10"
  );
  const [variants, setVariants] = useState<VariantDraft[]>(() =>
    !initialSimple && product
      ? product.variants.map((v) => ({
          localId: v.id,
          id: v.id,
          size: v.size,
          color: v.color,
          sku: v.sku,
          skuManuallyEdited: true,
          stock: String(v.stock_quantity),
          isActive: v.is_active,
          images: [...(v.images ?? [])]
            .sort((a, b) => a.display_order - b.display_order)
            .map((img) => ({
              localId: img.id,
              id: img.id,
              cloudinaryUrl: img.cloudinary_url,
              altText: img.alt_text,
              previewUrl: img.cloudinary_url,
              status: "ready" as const,
              progress: 100,
            })),
          imagesExpanded: false,
        }))
      : [
          {
            localId: "var-0",
            size: "S",
            color: "Beige",
            sku: "",
            skuManuallyEdited: false,
            stock: "10",
            isActive: true,
            images: [],
            imagesExpanded: false,
          },
        ]
  );

  // Validation & Unsaved guard
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);

  const initialSnapshot = useMemo(
    () =>
      product
        ? JSON.stringify({
            name: product.name,
            slug: product.slug,
            description: product.description ?? "",
            categoryId: defaultCategoryId,
            isActive: product.is_active,
            isFeatured: product.is_featured,
            priceInr: paiseToRupeesInput(product.price_paise),
            compareInr: paiseToRupeesInput(product.compare_at_price_paise),
            images: sortedInitialImages.map((i) => i.cloudinary_url),
            variants: product.variants.map((v) => ({
              sku: v.sku,
              size: v.size,
              color: v.color,
              stock: String(v.stock_quantity),
              isActive: v.is_active,
              images: (v.images ?? []).map((img) => img.cloudinary_url),
            })),
          })
        : JSON.stringify({
            name: "",
            slug: "",
            description: "",
            categoryId: defaultCategoryId,
            isActive: true,
            isFeatured: false,
            priceInr: "",
            compareInr: "",
            images: [],
            variants: [],
          }),
    [product, defaultCategoryId, sortedInitialImages]
  );

  // Focus first field on mount
  useEffect(() => {
    const timer = setTimeout(() => {
      nameInputRef.current?.focus();
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        name,
        slug,
        description,
        categoryId,
        isActive,
        isFeatured,
        priceInr,
        compareInr,
        images: mediaItems.map((i) => i.cloudinaryUrl || i.localId),
        variants: hasVariants
          ? variants.map((v) => ({
              sku: v.sku,
              size: v.size,
              color: v.color,
              stock: v.stock,
              isActive: v.isActive,
              images: v.images.map((img) => img.cloudinaryUrl || img.localId),
            }))
          : simpleSku || simpleStock !== "10"
            ? [
                {
                  sku: simpleSku,
                  size: "One Size",
                  color: "Default",
                  stock: simpleStock,
                  isActive: true,
                },
              ]
            : [],
      }),
    [
      name,
      slug,
      description,
      categoryId,
      isActive,
      isFeatured,
      priceInr,
      compareInr,
      mediaItems,
      hasVariants,
      variants,
      simpleSku,
      simpleStock,
    ]
  );

  const isDirty = currentSnapshot !== initialSnapshot;

  // Escape key & body scroll lock
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        if (isPending) return;
        if (isDirty) {
          setConfirmDiscard(true);
        } else {
          onClose();
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isDirty, isPending, onClose]);

  function requestClose() {
    if (isPending) return;
    if (isDirty) {
      setConfirmDiscard(true);
    } else {
      onClose();
    }
  }

  function handleNameChange(val: string) {
    setName(val);
    if (!slugManuallyEdited) {
      setSlug(generateSlug(val));
    }
    if (!simpleSkuManuallyEdited) {
      setSimpleSku(generateProductSku(val));
    }
    setVariants((prev) =>
      prev.map((v, idx) =>
        v.skuManuallyEdited
          ? v
          : { ...v, sku: generateVariantSku(val, v.size, v.color, idx) }
      )
    );
    setFieldErrors((prev) => ({
      ...prev,
      name: "",
      slug: "",
      simpleSku: "",
    }));
  }

  function insertFormatting(type: "bold" | "italic" | "bullet" | "numbered") {
    const el = descriptionRef.current;
    if (!el) return;
    const start = el.selectionStart ?? description.length;
    const end = el.selectionEnd ?? description.length;
    const selected = description.slice(start, end);

    let insertion = "";
    if (type === "bold") {
      insertion = `**${selected || "bold text"}**`;
    } else if (type === "italic") {
      insertion = `*${selected || "italic text"}*`;
    } else if (type === "bullet") {
      const lines = (selected || "List item").split("\n");
      insertion = lines.map((l) => (l.startsWith("- ") ? l : `- ${l}`)).join("\n");
    } else {
      const lines = (selected || "List item").split("\n");
      insertion = lines.map((l, idx) => `${idx + 1}. ${l}`).join("\n");
    }

    const updated =
      description.slice(0, start) + insertion + description.slice(end);
    setDescription(updated);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + insertion.length, start + insertion.length);
    }, 0);
  }

  function addVariantRow() {
    setVariants((prev) => {
      const nextColor = prev[prev.length - 1]?.color ?? "";
      const nextIndex = prev.length;
      return [
        ...prev,
        {
          localId: `var-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          size: "",
          color: nextColor,
          sku: name.trim()
            ? generateVariantSku(name, "", nextColor, nextIndex)
            : "",
          skuManuallyEdited: false,
          stock: "10",
          isActive: true,
          images: [],
          imagesExpanded: false,
        },
      ];
    });
  }

  function removeVariantRow(localId: string) {
    setVariants((prev) => prev.filter((v) => v.localId !== localId));
  }

  function updateVariantRow(localId: string, patch: Partial<VariantDraft>) {
    setVariants((prev) =>
      prev.map((v, idx) => {
        if (v.localId !== localId) return v;
        const next = { ...v, ...patch };
        if (
          (patch.size !== undefined || patch.color !== undefined) &&
          !next.skuManuallyEdited
        ) {
          next.sku = name.trim()
            ? generateVariantSku(name, next.size, next.color, idx)
            : "";
        }
        return next;
      })
    );
  }

  const parsedPricePaise = rupeesToPaise(priceInr);
  const parsedComparePaise = compareInr.trim()
    ? rupeesToPaise(compareInr)
    : null;
  const discountPercent =
    parsedPricePaise !== null
      ? calculateDiscountPercent(parsedPricePaise, parsedComparePaise)
      : null;

  function validateAndSave(targetActive: boolean) {
    setFieldErrors({});
    setFormError(null);
    setConfirmDiscard(false);

    const errors: Record<string, string> = {};

    const cleanName = name.trim();
    const cleanSlug = (slug.trim() || generateSlug(cleanName)).toLowerCase();

    if (cleanName.length < 2) {
      errors.name = "Product name must be at least 2 characters.";
    }
    if (!cleanSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug)) {
      errors.slug = "Slug must use lowercase letters, numbers, and hyphens.";
    }
    if (!categoryId) {
      errors.categoryId = "Please select a category.";
    }

    if (parsedPricePaise === null || parsedPricePaise <= 0) {
      errors.priceInr = "Selling price must be greater than ₹0.";
    }

    if (compareInr.trim()) {
      if (parsedComparePaise === null || parsedComparePaise < 0) {
        errors.compareInr = "Compare-at price must be a valid non-negative amount.";
      } else if (
        parsedPricePaise !== null &&
        parsedComparePaise > 0 &&
        parsedComparePaise < parsedPricePaise
      ) {
        errors.compareInr =
          "Compare-at price must be greater than or equal to the selling price.";
      }
    }

    if (mediaItems.some((m) => m.status === "uploading")) {
      errors.images = "Please wait for all image uploads to finish.";
    } else if (mediaItems.some((m) => m.status === "error")) {
      errors.images = "Please retry or remove failed image uploads before saving.";
    }

    const preparedVariants: {
      id?: string;
      sku: string;
      size: string;
      color: string;
      stockQuantity: number;
      isActive: boolean;
      images: {
        id?: string;
        cloudinaryUrl: string;
        altText: string;
        displayOrder: number;
      }[];
    }[] = [];

    if (!hasVariants) {
      const skuTrim = simpleSku.trim();
      const stockNum = Number.parseInt(simpleStock, 10);
      if (skuTrim.length < 2) {
        errors.simpleSku = "SKU is required (at least 2 characters).";
      }
      if (!Number.isInteger(stockNum) || stockNum < 0) {
        errors.simpleStock = "Stock quantity must be 0 or greater.";
      }
      preparedVariants.push({
        id: simpleVariantId,
        sku: skuTrim,
        size: "One Size",
        color: "Default",
        stockQuantity: Number.isInteger(stockNum) && stockNum >= 0 ? stockNum : 0,
        isActive: true,
        images: [],
      });
    } else {
      if (variants.length === 0) {
        errors.variants = "Add at least one product variant.";
      }
      const seenSkus = new Set<string>();
      const seenPairs = new Set<string>();

      variants.forEach((v, idx) => {
        const sizeTrim = v.size.trim();
        const colorTrim = v.color.trim();
        const skuTrim = v.sku.trim();
        const stockNum = Number.parseInt(v.stock, 10);

        if (!sizeTrim) errors[`variants.${idx}.size`] = "Size required";
        if (!colorTrim) errors[`variants.${idx}.color`] = "Color required";
        if (skuTrim.length < 2) errors[`variants.${idx}.sku`] = "SKU required";
        if (!Number.isInteger(stockNum) || stockNum < 0) {
          errors[`variants.${idx}.stock`] = "Valid stock >= 0";
        }
        if (v.images.some((m) => m.status === "uploading")) {
          errors[`variants.${idx}.images`] =
            "Wait for variant image uploads to finish.";
        } else if (v.images.some((m) => m.status === "error")) {
          errors[`variants.${idx}.images`] =
            "Retry or remove failed variant image uploads.";
        } else if (v.images.length > MAX_VARIANT_IMAGES) {
          errors[`variants.${idx}.images`] =
            `Maximum ${MAX_VARIANT_IMAGES} images allowed per variant.`;
        }

        if (skuTrim) {
          const upper = skuTrim.toUpperCase();
          if (seenSkus.has(upper)) {
            errors[`variants.${idx}.sku`] = "Duplicate SKU";
          }
          seenSkus.add(upper);
        }
        if (sizeTrim && colorTrim) {
          const pair = `${sizeTrim.toLowerCase()}::${colorTrim.toLowerCase()}`;
          if (seenPairs.has(pair)) {
            errors[`variants.${idx}.size`] = "Duplicate size/color";
          }
          seenPairs.add(pair);
        }

        preparedVariants.push({
          id: v.id,
          sku: skuTrim,
          size: sizeTrim,
          color: colorTrim,
          stockQuantity:
            Number.isInteger(stockNum) && stockNum >= 0 ? stockNum : 0,
          isActive: v.isActive,
          images: v.images
            .filter((m) => m.status === "ready" && m.cloudinaryUrl)
            .map((m, imgIdx) => ({
              id: m.id,
              cloudinaryUrl: m.cloudinaryUrl,
              altText:
                m.altText || `${cleanName} - ${colorTrim} ${sizeTrim}`.trim(),
              displayOrder: imgIdx,
            })),
        });
      });
    }

    if (Object.keys(errors).length > 0 || parsedPricePaise === null) {
      setFieldErrors(errors);
      setFormError("Please fix the highlighted fields before saving.");
      return;
    }

    startTransition(async () => {
      const res = await saveAdminProductAction({
        id: product?.id,
        categoryId,
        name: cleanName,
        slug: cleanSlug,
        description: description.trim(),
        pricePaise: parsedPricePaise,
        compareAtPricePaise: parsedComparePaise,
        isActive: targetActive,
        isFeatured,
        images: mediaItems
          .filter((m) => m.status === "ready" && m.cloudinaryUrl)
          .map((m, idx) => ({
            id: m.id,
            cloudinaryUrl: m.cloudinaryUrl,
            altText: m.altText || cleanName,
            displayOrder: idx,
          })),
        variants: preparedVariants,
      });

      if (!res.success) {
        if (res.error.fieldErrors) {
          const mapped: Record<string, string> = {};
          for (const [key, msgs] of Object.entries(res.error.fieldErrors)) {
            if (msgs.length > 0) mapped[key] = msgs[0];
          }
          setFieldErrors(mapped);
        }
        setFormError(res.error.message);
        return;
      }

      onSaved(
        isEdit
          ? targetActive
            ? "Product updated and published."
            : "Product saved as draft."
          : targetActive
            ? "Product published to catalog."
            : "Product saved as draft."
      );
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/50 backdrop-blur-[2px] sm:p-4 lg:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          requestClose();
        }
      }}
    >
      <div className="flex h-[100dvh] w-full max-w-[1160px] flex-col overflow-hidden bg-background sm:h-auto sm:max-h-[92vh] sm:rounded-[10px] shadow-2xl">
        {/* Sticky Header */}
        <header className="flex shrink-0 items-center justify-between gap-4 bg-cream-light px-5 py-4 sm:px-7">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted">
              {isEdit ? "Catalog Editor" : "New Catalog Entry"}
            </p>
            <h2
              id={titleId}
              className="mt-0.5 font-serif text-2xl text-foreground"
            >
              {isEdit ? "Edit Product" : "Add New Product"}
            </h2>
          </div>

          <button
            type="button"
            onClick={requestClose}
            aria-label="Close modal"
            className="rounded-[6px] p-2 text-muted hover:bg-ivory hover:text-foreground transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Unsaved Changes Warning Banner */}
        {confirmDiscard && (
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 bg-[#F6EAE7] px-5 py-3 text-xs text-[#5E1E1E] sm:px-7">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>
                You have unsaved changes. Are you sure you want to close without saving?
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setConfirmDiscard(false)}
                className="rounded-[5px] bg-background px-3 py-1.5 font-medium text-foreground hover:bg-ivory"
              >
                Keep Editing
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-[5px] bg-[#8A2C2C] px-3 py-1.5 font-medium text-cream-light hover:bg-[#6E2020]"
              >
                Discard Changes
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
          {formError && (
            <div className="mb-5 rounded-[8px] bg-[#F6EAE7] px-4 py-3 text-xs text-[#5E1E1E]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* LEFT COLUMN (7 cols): Basic Info, Media, Inventory & Variants */}
            <div className="lg:col-span-7 space-y-6">
              {/* Basic Information Card */}
              <section className="rounded-[8px] bg-cream-light p-5 space-y-4">
                <h3 className="font-serif text-lg text-foreground">
                  Basic Information
                </h3>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prod-name"
                    className="block text-xs font-medium text-foreground"
                  >
                    Product Name <span className="text-[#8A2C2C]">*</span>
                  </label>
                  <input
                    ref={nameInputRef}
                    id="prod-name"
                    type="text"
                    value={name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    placeholder="e.g. Ivory Chanderi Silk Kurta Set"
                    className={cn(
                      "w-full rounded-[6px] bg-background px-3.5 py-2.5 text-sm text-foreground ring-1 focus:outline-none focus:ring-2",
                      fieldErrors.name
                        ? "ring-[#8A2C2C] focus:ring-[#8A2C2C]"
                        : "ring-border-strong/50 focus:ring-chocolate"
                    )}
                  />
                  {fieldErrors.name && (
                    <p className="text-[11px] text-[#8A2C2C]">{fieldErrors.name}</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="prod-slug"
                      className="block text-xs font-medium text-foreground"
                    >
                      Product Slug <span className="text-[#8A2C2C]">*</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setSlug(generateSlug(name));
                        setSlugManuallyEdited(false);
                      }}
                      className="text-[11px] text-muted hover:text-chocolate"
                    >
                      Regenerate from name
                    </button>
                  </div>
                  <div className="flex items-center rounded-[6px] bg-background ring-1 ring-border-strong/50 focus-within:ring-2 focus-within:ring-chocolate">
                    <span className="pl-3.5 text-xs text-muted select-none">
                      /products/
                    </span>
                    <input
                      id="prod-slug"
                      type="text"
                      value={slug}
                      onChange={(e) => {
                        setSlugManuallyEdited(true);
                        setSlug(e.target.value.toLowerCase());
                        setFieldErrors((p) => ({ ...p, slug: "" }));
                      }}
                      placeholder="ivory-chanderi-silk-kurta-set"
                      className="w-full bg-transparent px-1.5 py-2.5 text-xs text-foreground focus:outline-none"
                    />
                  </div>
                  {fieldErrors.slug && (
                    <p className="text-[11px] text-[#8A2C2C]">{fieldErrors.slug}</p>
                  )}
                </div>

                {/* Description Editor */}
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor="prod-description"
                      className="block text-xs font-medium text-foreground"
                    >
                      Description
                    </label>
                    <div className="flex items-center gap-1 rounded-[5px] bg-ivory p-0.5">
                      <button
                        type="button"
                        onClick={() => insertFormatting("bold")}
                        title="Bold"
                        className="rounded p-1.5 text-muted-brown hover:bg-background hover:text-foreground"
                      >
                        <Bold className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting("italic")}
                        title="Italic"
                        className="rounded p-1.5 text-muted-brown hover:bg-background hover:text-foreground"
                      >
                        <Italic className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting("bullet")}
                        title="Bullet list"
                        className="rounded p-1.5 text-muted-brown hover:bg-background hover:text-foreground"
                      >
                        <List className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertFormatting("numbered")}
                        title="Numbered list"
                        className="rounded p-1.5 text-muted-brown hover:bg-background hover:text-foreground"
                      >
                        <ListOrdered className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <textarea
                    ref={descriptionRef}
                    id="prod-description"
                    rows={5}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe fabric, silhouette, craftsmanship, and care instructions. Use paragraphs and bullet points for clarity."
                    className="w-full rounded-[6px] bg-background px-3.5 py-2.5 text-xs leading-relaxed text-foreground ring-1 ring-border-strong/50 focus:outline-none focus:ring-2 focus:ring-chocolate"
                  />
                  <p className="text-[11px] text-muted">
                    {description.length}/3000 characters
                  </p>
                </div>
              </section>

              {/* Media Manager Card */}
              <section className="rounded-[8px] bg-cream-light p-5">
                <ProductMediaManager
                  items={mediaItems}
                  onChange={setMediaItems}
                  productName={name}
                  maxImages={MAX_PRODUCT_IMAGES}
                  title="Product Images"
                  subtitle="Upload up to 5 product photographs (JPEG, PNG, WebP • Max 5 MB each)."
                  error={fieldErrors.images}
                />
              </section>

              {/* Inventory & Variants Card */}
              <section className="rounded-[8px] bg-cream-light p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-serif text-lg text-foreground">
                      Inventory & Variants
                    </h3>
                    <p className="text-xs text-muted">
                      Manage SKU and stock directly or configure size & color variants.
                    </p>
                  </div>

                  <div className="inline-flex rounded-[6px] bg-ivory p-1 text-xs">
                    <button
                      type="button"
                      onClick={() => setHasVariants(false)}
                      className={cn(
                        "rounded-[5px] px-3 py-1.5 font-medium transition-colors",
                        !hasVariants
                          ? "bg-chocolate text-cream-light"
                          : "text-muted hover:text-foreground"
                      )}
                    >
                      Single SKU
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setHasVariants(true);
                        if (name.trim()) {
                          setVariants((prev) =>
                            prev.map((v, idx) =>
                              v.skuManuallyEdited || v.sku.trim()
                                ? v
                                : {
                                    ...v,
                                    sku: generateVariantSku(
                                      name,
                                      v.size,
                                      v.color,
                                      idx
                                    ),
                                  }
                            )
                          );
                        }
                      }}
                      className={cn(
                        "rounded-[5px] px-3 py-1.5 font-medium transition-colors",
                        hasVariants
                          ? "bg-chocolate text-cream-light"
                          : "text-muted hover:text-foreground"
                      )}
                    >
                      With Variants
                    </button>
                  </div>
                </div>

                {!hasVariants ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor="simple-sku"
                            className="block text-xs font-medium text-foreground"
                          >
                            SKU <span className="text-[#8A2C2C]">*</span>
                          </label>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-medium",
                              simpleSkuManuallyEdited
                                ? "bg-beige text-chocolate"
                                : "bg-ivory text-muted-brown"
                            )}
                          >
                            {simpleSkuManuallyEdited ? "Custom" : "Auto"}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {!simpleSkuManuallyEdited && (
                            <button
                              type="button"
                              onClick={() => {
                                setSimpleSkuManuallyEdited(true);
                                setTimeout(() => {
                                  simpleSkuInputRef.current?.focus();
                                  simpleSkuInputRef.current?.select();
                                }, 0);
                              }}
                              title="Edit SKU manually"
                              className="inline-flex items-center gap-1 text-[11px] text-chocolate hover:underline"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setSimpleSkuManuallyEdited(false);
                              setSimpleSku(generateProductSku(name));
                              setFieldErrors((p) => ({ ...p, simpleSku: "" }));
                            }}
                            title="Regenerate SKU from product name"
                            className="inline-flex items-center gap-1 text-[11px] text-muted hover:text-chocolate"
                          >
                            <RotateCcw className="h-3 w-3" />
                            Regenerate
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          ref={simpleSkuInputRef}
                          id="simple-sku"
                          type="text"
                          readOnly={!simpleSkuManuallyEdited}
                          value={simpleSku}
                          onChange={(e) => {
                            setSimpleSkuManuallyEdited(true);
                            setSimpleSku(e.target.value.toUpperCase());
                            setFieldErrors((p) => ({ ...p, simpleSku: "" }));
                          }}
                          placeholder="Auto-generated from product name"
                          className={cn(
                            "w-full rounded-[6px] px-3 py-2 text-xs text-foreground ring-1 focus:outline-none focus:ring-2",
                            simpleSkuManuallyEdited
                              ? "bg-background"
                              : "bg-ivory/60 text-foreground/90",
                            fieldErrors.simpleSku || fieldErrors["variants.0.sku"]
                              ? "ring-[#8A2C2C]"
                              : "ring-border-strong/50 focus:ring-chocolate"
                          )}
                        />
                        {!simpleSkuManuallyEdited && (
                          <button
                            type="button"
                            onClick={() => {
                              setSimpleSkuManuallyEdited(true);
                              setTimeout(() => {
                                simpleSkuInputRef.current?.focus();
                                simpleSkuInputRef.current?.select();
                              }, 0);
                            }}
                            aria-label="Enable manual SKU editing"
                            className="shrink-0 rounded-[6px] bg-ivory p-2 text-muted-brown ring-1 ring-border-strong/50 hover:bg-beige hover:text-chocolate"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                      {(fieldErrors.simpleSku || fieldErrors["variants.0.sku"]) && (
                        <p className="text-[11px] text-[#8A2C2C]">
                          {fieldErrors.simpleSku || fieldErrors["variants.0.sku"]}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="simple-stock"
                        className="block text-xs font-medium text-foreground"
                      >
                        Stock Quantity <span className="text-[#8A2C2C]">*</span>
                      </label>
                      <input
                        id="simple-stock"
                        type="number"
                        min="0"
                        step="1"
                        value={simpleStock}
                        onChange={(e) => {
                          setSimpleStock(e.target.value);
                          setFieldErrors((p) => ({ ...p, simpleStock: "" }));
                        }}
                        className={cn(
                          "w-full rounded-[6px] bg-background px-3 py-2 text-xs text-foreground ring-1 focus:outline-none focus:ring-2",
                          fieldErrors.simpleStock
                            ? "ring-[#8A2C2C]"
                            : "ring-border-strong/50 focus:ring-chocolate"
                        )}
                      />
                      {fieldErrors.simpleStock && (
                        <p className="text-[11px] text-[#8A2C2C]">
                          {fieldErrors.simpleStock}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {fieldErrors.variants && (
                      <p className="text-xs text-[#8A2C2C]">
                        {fieldErrors.variants}
                      </p>
                    )}

                    <div className="space-y-2.5">
                      {variants.map((variant, idx) => (
                        <div
                          key={variant.localId}
                          className="rounded-[8px] bg-background p-3 ring-1 ring-border-strong/40 space-y-2"
                        >
                          <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-start text-xs">
                            <div className="sm:col-span-2 space-y-1">
                              <label className="text-[10px] uppercase tracking-wider text-muted">
                                Size
                              </label>
                              <input
                                type="text"
                                value={variant.size}
                                onChange={(e) =>
                                  updateVariantRow(variant.localId, {
                                    size: e.target.value,
                                  })
                                }
                                placeholder="S / M / L"
                                className="w-full rounded-[5px] bg-cream-light/60 px-2.5 py-1.5 text-xs ring-1 ring-border-strong/40 focus:outline-none focus:ring-chocolate"
                              />
                              {fieldErrors[`variants.${idx}.size`] && (
                                <p className="text-[10px] text-[#8A2C2C]">
                                  {fieldErrors[`variants.${idx}.size`]}
                                </p>
                              )}
                            </div>

                            <div className="sm:col-span-3 space-y-1">
                              <label className="text-[10px] uppercase tracking-wider text-muted">
                                Color
                              </label>
                              <input
                                type="text"
                                value={variant.color}
                                onChange={(e) =>
                                  updateVariantRow(variant.localId, {
                                    color: e.target.value,
                                  })
                                }
                                placeholder="Beige"
                                className="w-full rounded-[5px] bg-cream-light/60 px-2.5 py-1.5 text-xs ring-1 ring-border-strong/40 focus:outline-none focus:ring-chocolate"
                              />
                              {fieldErrors[`variants.${idx}.color`] && (
                                <p className="text-[10px] text-[#8A2C2C]">
                                  {fieldErrors[`variants.${idx}.color`]}
                                </p>
                              )}
                            </div>

                            <div className="col-span-2 sm:col-span-4 space-y-1">
                              <div className="flex items-center justify-between gap-1">
                                <div className="flex items-center gap-1.5">
                                  <label className="text-[10px] uppercase tracking-wider text-muted">
                                    SKU
                                  </label>
                                  <span
                                    className={cn(
                                      "rounded-full px-1.5 py-0.2 text-[9px] font-medium",
                                      variant.skuManuallyEdited
                                        ? "bg-beige text-chocolate"
                                        : "bg-ivory text-muted-brown"
                                    )}
                                  >
                                    {variant.skuManuallyEdited ? "Custom" : "Auto"}
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {!variant.skuManuallyEdited && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateVariantRow(variant.localId, {
                                          skuManuallyEdited: true,
                                        })
                                      }
                                      title="Edit variant SKU manually"
                                      className="text-[10px] text-chocolate hover:underline"
                                    >
                                      Edit
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateVariantRow(variant.localId, {
                                        skuManuallyEdited: false,
                                        sku: name.trim()
                                          ? generateVariantSku(
                                              name,
                                              variant.size,
                                              variant.color,
                                              idx
                                            )
                                          : "",
                                      })
                                    }
                                    title="Regenerate variant SKU"
                                    className="text-[10px] text-muted hover:text-chocolate"
                                  >
                                    Regen
                                  </button>
                                </div>
                              </div>
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  readOnly={!variant.skuManuallyEdited}
                                  value={variant.sku}
                                  onChange={(e) =>
                                    updateVariantRow(variant.localId, {
                                      skuManuallyEdited: true,
                                      sku: e.target.value.toUpperCase(),
                                    })
                                  }
                                  placeholder="ZC-PRE-KUR-S-BG"
                                  className={cn(
                                    "w-full rounded-[5px] px-2.5 py-1.5 text-xs ring-1 focus:outline-none focus:ring-chocolate",
                                    variant.skuManuallyEdited
                                      ? "bg-cream-light/60 ring-border-strong/40"
                                      : "bg-ivory/70 ring-border-strong/30"
                                  )}
                                />
                                {!variant.skuManuallyEdited && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateVariantRow(variant.localId, {
                                        skuManuallyEdited: true,
                                      })
                                    }
                                    aria-label="Edit variant SKU"
                                    className="shrink-0 rounded-[5px] bg-ivory p-1.5 text-muted-brown ring-1 ring-border-strong/40 hover:bg-beige hover:text-chocolate"
                                  >
                                    <Pencil className="h-3 w-3" />
                                  </button>
                                )}
                              </div>
                              {fieldErrors[`variants.${idx}.sku`] && (
                                <p className="text-[10px] text-[#8A2C2C]">
                                  {fieldErrors[`variants.${idx}.sku`]}
                                </p>
                              )}
                            </div>

                            <div className="sm:col-span-2 space-y-1">
                              <label className="text-[10px] uppercase tracking-wider text-muted">
                                Stock
                              </label>
                              <input
                                type="number"
                                min="0"
                                step="1"
                                value={variant.stock}
                                onChange={(e) =>
                                  updateVariantRow(variant.localId, {
                                    stock: e.target.value,
                                  })
                                }
                                className="w-full rounded-[5px] bg-cream-light/60 px-2.5 py-1.5 text-xs ring-1 ring-border-strong/40 focus:outline-none focus:ring-chocolate"
                              />
                              {fieldErrors[`variants.${idx}.stock`] && (
                                <p className="text-[10px] text-[#8A2C2C]">
                                  {fieldErrors[`variants.${idx}.stock`]}
                                </p>
                              )}
                            </div>

                            <div className="sm:col-span-1 flex items-center justify-end gap-1 pt-5">
                              <button
                                type="button"
                                onClick={() => removeVariantRow(variant.localId)}
                                disabled={variants.length <= 1}
                                aria-label="Remove variant"
                                className="rounded p-1.5 text-[#8A2C2C] hover:bg-[#8A2C2C]/10 disabled:opacity-30"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
                            <label className="inline-flex items-center gap-2 cursor-pointer text-muted">
                              <input
                                type="checkbox"
                                checked={variant.isActive}
                                onChange={(e) =>
                                  updateVariantRow(variant.localId, {
                                    isActive: e.target.checked,
                                  })
                                }
                                className="accent-chocolate"
                              />
                              <span>
                                {variant.isActive
                                  ? "Variant active for purchase"
                                  : "Variant inactive"}
                              </span>
                            </label>

                            <button
                              type="button"
                              onClick={() =>
                                updateVariantRow(variant.localId, {
                                  imagesExpanded: !variant.imagesExpanded,
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-[5px] bg-ivory px-2.5 py-1 font-medium text-foreground hover:bg-beige transition-colors"
                            >
                              {variant.imagesExpanded ? (
                                <ChevronDown className="h-3.5 w-3.5" />
                              ) : (
                                <ChevronRight className="h-3.5 w-3.5" />
                              )}
                              <Images className="h-3.5 w-3.5 text-muted-brown" />
                              <span>Variant Images (Optional)</span>
                              <span className="rounded-full bg-background px-1.5 py-0.2 text-[10px] text-muted-brown">
                                {variant.images.length}/{MAX_VARIANT_IMAGES}
                              </span>
                            </button>
                          </div>

                          {variant.imagesExpanded && (
                            <div className="mt-2 rounded-[6px] bg-cream-light/60 p-3">
                              <ProductMediaManager
                                compact
                                maxImages={MAX_VARIANT_IMAGES}
                                items={variant.images}
                                onChange={(updater) =>
                                  setVariants((prev) =>
                                    prev.map((row) =>
                                      row.localId === variant.localId
                                        ? {
                                            ...row,
                                            images:
                                              typeof updater === "function"
                                                ? updater(row.images)
                                                : updater,
                                          }
                                        : row
                                    )
                                  )
                                }
                                productName={`${name || "Product"} ${variant.color} ${variant.size}`.trim()}
                                error={fieldErrors[`variants.${idx}.images`]}
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={addVariantRow}
                      className="inline-flex items-center gap-1.5 rounded-[6px] bg-ivory px-3.5 py-2 text-xs font-medium text-foreground ring-1 ring-border-strong/50 hover:bg-beige transition-colors"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Variant</span>
                    </button>
                  </div>
                )}
              </section>
            </div>

            {/* RIGHT COLUMN (5 cols): Organization, Pricing, Summary */}
            <div className="lg:col-span-5 space-y-6">
              {/* Organization Card */}
              <section className="rounded-[8px] bg-cream-light p-5 space-y-4">
                <h3 className="font-serif text-lg text-foreground">
                  Organization
                </h3>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prod-category"
                    className="block text-xs font-medium text-foreground"
                  >
                    Category <span className="text-[#8A2C2C]">*</span>
                  </label>
                  <select
                    id="prod-category"
                    value={categoryId}
                    onChange={(e) => {
                      setCategoryId(e.target.value);
                      setFieldErrors((p) => ({ ...p, categoryId: "" }));
                    }}
                    className={cn(
                      "w-full rounded-[6px] bg-background px-3 py-2.5 text-xs text-foreground ring-1 focus:outline-none focus:ring-2",
                      fieldErrors.categoryId
                        ? "ring-[#8A2C2C]"
                        : "ring-border-strong/50 focus:ring-chocolate"
                    )}
                  >
                    <option value="">Select category...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.categoryId && (
                    <p className="text-[11px] text-[#8A2C2C]">
                      {fieldErrors.categoryId}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prod-status"
                    className="block text-xs font-medium text-foreground"
                  >
                    Product Status
                  </label>
                  <select
                    id="prod-status"
                    value={isActive ? "active" : "draft"}
                    onChange={(e) => setIsActive(e.target.value === "active")}
                    className="w-full rounded-[6px] bg-background px-3 py-2.5 text-xs text-foreground ring-1 ring-border-strong/50 focus:outline-none focus:ring-2 focus:ring-chocolate"
                  >
                    <option value="active">Active (Visible on Storefront)</option>
                    <option value="draft">Draft / Archived (Hidden)</option>
                  </select>
                </div>

                <div className="flex items-center justify-between rounded-[6px] bg-background px-3.5 py-3 ring-1 ring-border-strong/40">
                  <div>
                    <p className="text-xs font-medium text-foreground">
                      Featured Product
                    </p>
                    <p className="text-[11px] text-muted">
                      Highlight in curated storefront sections
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isFeatured}
                    onClick={() => setIsFeatured((v) => !v)}
                    className={cn(
                      "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors",
                      isFeatured ? "bg-chocolate" : "bg-taupe/60"
                    )}
                  >
                    <span
                      className={cn(
                        "pointer-events-none inline-block h-4 w-4 translate-y-0.5 rounded-full bg-background transition-transform",
                        isFeatured ? "translate-x-4.5" : "translate-x-0.5"
                      )}
                    />
                  </button>
                </div>
              </section>

              {/* Pricing Card */}
              <section className="rounded-[8px] bg-cream-light p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-lg text-foreground">Pricing</h3>
                  {discountPercent !== null && (
                    <span className="rounded-[4px] bg-[#E8EFE6] px-2 py-0.5 text-[11px] font-medium text-[#2F5233]">
                      {discountPercent}% OFF
                    </span>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prod-price"
                    className="block text-xs font-medium text-foreground"
                  >
                    Selling Price (INR) <span className="text-[#8A2C2C]">*</span>
                  </label>
                  <div className="flex items-center rounded-[6px] bg-background ring-1 ring-border-strong/50 focus-within:ring-2 focus-within:ring-chocolate">
                    <span className="pl-3.5 text-sm font-medium text-muted">
                      ₹
                    </span>
                    <input
                      id="prod-price"
                      type="text"
                      inputMode="decimal"
                      value={priceInr}
                      onChange={(e) => {
                        setPriceInr(e.target.value);
                        setFieldErrors((p) => ({ ...p, priceInr: "" }));
                      }}
                      placeholder="1499"
                      className="w-full bg-transparent px-2.5 py-2.5 text-sm text-foreground focus:outline-none"
                    />
                  </div>
                  {fieldErrors.priceInr && (
                    <p className="text-[11px] text-[#8A2C2C]">
                      {fieldErrors.priceInr}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prod-compare-price"
                    className="block text-xs font-medium text-foreground"
                  >
                    Compare-at Price (Optional)
                  </label>
                  <div className="flex items-center rounded-[6px] bg-background ring-1 ring-border-strong/50 focus-within:ring-2 focus-within:ring-chocolate">
                    <span className="pl-3.5 text-sm font-medium text-muted">
                      ₹
                    </span>
                    <input
                      id="prod-compare-price"
                      type="text"
                      inputMode="decimal"
                      value={compareInr}
                      onChange={(e) => {
                        setCompareInr(e.target.value);
                        setFieldErrors((p) => ({ ...p, compareInr: "" }));
                      }}
                      placeholder="1999"
                      className="w-full bg-transparent px-2.5 py-2.5 text-sm text-foreground focus:outline-none"
                    />
                  </div>
                  {fieldErrors.compareInr && (
                    <p className="text-[11px] text-[#8A2C2C]">
                      {fieldErrors.compareInr}
                    </p>
                  )}
                  <p className="text-[11px] text-muted">
                    Stored as exact integer paise in database.
                  </p>
                </div>

                {parsedPricePaise !== null && parsedPricePaise > 0 && (
                  <div className="rounded-[6px] bg-ivory/80 px-3.5 py-2.5 text-xs flex items-center justify-between">
                    <span className="text-muted">Storefront Preview</span>
                    <span className="font-medium text-foreground">
                      {formatMoney(parsedPricePaise, "INR")}
                      {parsedComparePaise && parsedComparePaise > parsedPricePaise
                        ? ` (was ${formatMoney(parsedComparePaise, "INR")})`
                        : ""}
                    </span>
                  </div>
                )}
              </section>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 bg-cream-light px-5 py-4 sm:px-7">
          <button
            type="button"
            onClick={requestClose}
            disabled={isPending}
            className="rounded-[6px] bg-ivory px-4 py-2 text-xs font-medium text-foreground hover:bg-beige transition-colors disabled:opacity-50"
          >
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={isPending}
              onClick={() => validateAndSave(false)}
              className="rounded-[6px] bg-background px-4 py-2 text-xs font-medium text-foreground ring-1 ring-border-strong/70 hover:bg-ivory transition-colors disabled:opacity-50"
            >
              {isPending ? "Saving..." : "Save as Draft"}
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => validateAndSave(true)}
              className="rounded-[6px] bg-chocolate px-5 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-50"
            >
              {isPending
                ? "Publishing..."
                : isEdit && isActive
                  ? "Save & Publish"
                  : "Publish Product"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
