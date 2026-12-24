"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  AlertTriangle,
  Check,
  Layers,
  Package,
  Palette,
  Plus,
  Ruler,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { saveAdminProductAction } from "@/actions/admin-catalog";
import {
  ProductMediaManager,
  type ManagedMediaItem,
} from "@/components/admin/ProductMediaManager";
import { SizeChartEditor } from "@/components/admin/SizeChartEditor";
import type { AdminColorOption, AdminSizeOption } from "@/lib/admin/queries";
import {
  cloneSizeChart,
  type SizeChartData,
  type SizeChartMode,
} from "@/lib/size-chart";
import {
  calculateDiscountPercent,
  claimUniqueSku,
  generateProductSku,
  generateSlug,
  generateVariantSku,
  MAX_PRODUCT_IMAGES,
  MAX_VARIANT_COMMON_IMAGES,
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

export interface AdminProductFeatureRow {
  id: string;
  feature_key: string;
  feature_value: string;
  display_order: number;
}

export interface AdminProductVariantRow {
  id: string;
  sku: string;
  size: string;
  color: string;
  stock_quantity: number;
  price_paise?: number | null;
  compare_at_price_paise?: number | null;
  is_active: boolean;
  images?: AdminProductImageRow[];
}

export interface AdminProductRecord {
  id: string;
  category_id: string | null;
  name: string;
  slug: string;
  product_code?: string | null;
  description: string;
  price_paise: number;
  compare_at_price_paise: number | null;
  is_active: boolean;
  is_featured: boolean;
  product_type?: "single" | "variants";
  sizeChartMode?: SizeChartMode;
  customSizeChart?: SizeChartData | null;
  created_at: string;
  images: AdminProductImageRow[];
  features?: AdminProductFeatureRow[];
  variants: AdminProductVariantRow[];
}

const DEFAULT_IN_STOCK_QTY = 100;

type ProductTypeMode = "single" | "variants";

interface FeatureDraft {
  localId: string;
  featureKey: string;
  featureValue: string;
}

interface VariantDraft {
  localId: string;
  id?: string;
  color: string;
  size: string;
  sku: string;
  skuManuallyEdited: boolean;
  originalPriceInr: string;
  salePriceInr: string;
  stock: string;
  isActive: boolean;
}

interface ProductFormModalProps {
  open: boolean;
  product: AdminProductRecord | null;
  categories: CategoryOption[];
  sizes: AdminSizeOption[];
  colors: AdminColorOption[];
  defaultSizeChart: SizeChartData;
  onClose: () => void;
  onSaved: (message: string) => void;
}

function inferProductType(product: AdminProductRecord | null): ProductTypeMode {
  if (!product) return "single";
  if (product.product_type === "single" || product.product_type === "variants") {
    return product.product_type;
  }
  if (product.variants.length > 1) return "variants";
  if (product.variants.length === 1) {
    const v = product.variants[0];
    const isDefaultSingle =
      v.size.toLowerCase() === "one size" &&
      (v.color.toLowerCase() === "default" ||
        v.color.toLowerCase() === "standard");
    return isDefaultSingle ? "single" : "variants";
  }
  return "single";
}

function toManagedImages(
  rows: AdminProductImageRow[] | undefined
): ManagedMediaItem[] {
  return [...(rows ?? [])]
    .sort((a, b) => a.display_order - b.display_order)
    .map((img) => ({
      localId: `img-${img.id}`,
      id: img.id,
      cloudinaryUrl: img.cloudinary_url,
      altText: img.alt_text,
      previewUrl: img.cloudinary_url,
      status: "ready",
      progress: 100,
    }));
}

function colorKey(color: string) {
  return color.trim().toLowerCase();
}

function pairKey(color: string, size: string) {
  return `${colorKey(color)}::${size.trim().toLowerCase()}`;
}

export function ProductFormModal({
  open,
  product,
  categories,
  sizes,
  colors,
  defaultSizeChart,
  onClose,
  onSaved,
}: ProductFormModalProps) {
  if (!open) return null;
  return (
    <ProductFormModalContent
      key={product?.id ?? "new"}
      product={product}
      categories={categories}
      initialSizes={sizes}
      initialColors={colors}
      defaultSizeChart={defaultSizeChart}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function ProductFormModalContent({
  product,
  categories,
  initialSizes,
  initialColors,
  defaultSizeChart,
  onClose,
  onSaved,
}: {
  product: AdminProductRecord | null;
  categories: CategoryOption[];
  initialSizes: AdminSizeOption[];
  initialColors: AdminColorOption[];
  defaultSizeChart: SizeChartData;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const isEdit = Boolean(product);
  const [isPending, startTransition] = useTransition();
  const nameInputRef = useRef<HTMLInputElement>(null);

  const initialType = inferProductType(product);
  const defaultCategoryId = product
    ? (product.category_id ?? categories[0]?.id ?? "")
    : (categories[0]?.id ?? "");

  const availableSizes = initialSizes;
  const availableColors = initialColors;

  // 1. Product Type
  const [productType, setProductType] = useState<ProductTypeMode>(initialType);

  // 2. Core Product Fields
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [productCode, setProductCode] = useState(product?.product_code ?? "");
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(Boolean(product));
  const [description, setDescription] = useState(product?.description ?? "");
  const [categoryId, setCategoryId] = useState(defaultCategoryId);
  const [isActive, setIsActive] = useState(product ? product.is_active : true);
  const [isFeatured, setIsFeatured] = useState(
    product ? product.is_featured : false
  );
  const [sizeChartMode, setSizeChartMode] = useState<SizeChartMode>(
    product?.sizeChartMode ?? "default"
  );
  const [customSizeChart, setCustomSizeChart] = useState<SizeChartData>(() =>
    product?.customSizeChart
      ? cloneSizeChart(product.customSizeChart)
      : cloneSizeChart(defaultSizeChart)
  );

  // 3. Single Product Pricing (Regular Price + optional Sale Price)
  const hasExistingDiscount = Boolean(
    product?.compare_at_price_paise &&
      product.compare_at_price_paise > product.price_paise
  );
  const [regularPriceInr, setRegularPriceInr] = useState(() => {
    if (!product) return "";
    return hasExistingDiscount
      ? paiseToRupeesInput(product.compare_at_price_paise)
      : paiseToRupeesInput(product.price_paise);
  });
  const [salePriceInr, setSalePriceInr] = useState(() => {
    if (!product || !hasExistingDiscount) return "";
    return paiseToRupeesInput(product.price_paise);
  });

  // Single Product Stock & SKU
  const existingSingleVariant =
    product && product.variants.length > 0 ? product.variants[0] : null;
  const [simpleStock, setSimpleStock] = useState(
    existingSingleVariant
      ? existingSingleVariant.stock_quantity > 0
        ? String(existingSingleVariant.stock_quantity)
        : "0"
      : String(DEFAULT_IN_STOCK_QTY)
  );
  const [simpleSku, setSimpleSku] = useState(existingSingleVariant?.sku ?? "");
  const [simpleSkuManuallyEdited, setSimpleSkuManuallyEdited] = useState(
    Boolean(existingSingleVariant?.sku)
  );

  // 4. Main Product Images
  const [mediaItems, setMediaItems] = useState<ManagedMediaItem[]>(() =>
    toManagedImages(product?.images)
  );

  // 5. Variants & Multi-Select State (Size × Color Matrix)
  const [variants, setVariants] = useState<VariantDraft[]>(() => {
    if (product && product.variants.length > 0 && initialType === "variants") {
      return product.variants.map((v) => {
        const sellingPaise = v.price_paise ?? product.price_paise;
        const comparePaise =
          v.compare_at_price_paise !== undefined
            ? v.compare_at_price_paise
            : product.compare_at_price_paise;
        const hasVarDiscount = Boolean(
          comparePaise && comparePaise > sellingPaise
        );
        return {
          localId: `var-${v.id}`,
          id: v.id,
          color: v.color,
          size: v.size,
          sku: v.sku,
          skuManuallyEdited: true,
          originalPriceInr: hasVarDiscount
            ? paiseToRupeesInput(comparePaise)
            : paiseToRupeesInput(sellingPaise),
          salePriceInr: hasVarDiscount ? paiseToRupeesInput(sellingPaise) : "",
          stock: String(v.stock_quantity),
          isActive: v.is_active,
        };
      });
    }
    return [];
  });

  // Color-wise images (shared across all sizes of each color)
  const [colorImagesByColor, setColorImagesByColor] = useState<
    Record<string, ManagedMediaItem[]>
  >(() => {
    const map: Record<string, ManagedMediaItem[]> = {};
    if (product && product.variants.length > 0 && initialType === "variants") {
      for (const v of product.variants) {
        const key = colorKey(v.color);
        if (!map[key] && (v.images?.length ?? 0) > 0) {
          map[key] = toManagedImages(v.images);
        }
      }
    }
    return map;
  });

  // Per-color "Same price for all sizes" toggle + shared original & sale price
  const [samePriceByColor, setSamePriceByColor] = useState<
    Record<string, boolean>
  >(() => {
    const map: Record<string, boolean> = {};
    if (product && product.variants.length > 0 && initialType === "variants") {
      const pricePairsByColor = new Map<string, Set<string>>();
      for (const v of product.variants) {
        const key = colorKey(v.color);
        const set = pricePairsByColor.get(key) ?? new Set<string>();
        const sellingPaise = v.price_paise ?? product.price_paise;
        const comparePaise =
          v.compare_at_price_paise !== undefined
            ? v.compare_at_price_paise
            : product.compare_at_price_paise;
        set.add(`${sellingPaise}::${comparePaise ?? ""}`);
        pricePairsByColor.set(key, set);
      }
      for (const [key, pairSet] of pricePairsByColor.entries()) {
        map[key] = pairSet.size <= 1;
      }
    }
    return map;
  });

  const [colorOriginalPriceByColor, setColorOriginalPriceByColor] = useState<
    Record<string, string>
  >(() => {
    const map: Record<string, string> = {};
    if (product && product.variants.length > 0 && initialType === "variants") {
      for (const v of product.variants) {
        const key = colorKey(v.color);
        if (map[key] === undefined) {
          const sellingPaise = v.price_paise ?? product.price_paise;
          const comparePaise =
            v.compare_at_price_paise !== undefined
              ? v.compare_at_price_paise
              : product.compare_at_price_paise;
          const hasVarDiscount = Boolean(
            comparePaise && comparePaise > sellingPaise
          );
          map[key] = hasVarDiscount
            ? paiseToRupeesInput(comparePaise)
            : paiseToRupeesInput(sellingPaise);
        }
      }
    }
    return map;
  });

  const [colorSalePriceByColor, setColorSalePriceByColor] = useState<
    Record<string, string>
  >(() => {
    const map: Record<string, string> = {};
    if (product && product.variants.length > 0 && initialType === "variants") {
      for (const v of product.variants) {
        const key = colorKey(v.color);
        if (map[key] === undefined) {
          const sellingPaise = v.price_paise ?? product.price_paise;
          const comparePaise =
            v.compare_at_price_paise !== undefined
              ? v.compare_at_price_paise
              : product.compare_at_price_paise;
          const hasVarDiscount = Boolean(
            comparePaise && comparePaise > sellingPaise
          );
          map[key] = hasVarDiscount ? paiseToRupeesInput(sellingPaise) : "";
        }
      }
    }
    return map;
  });

  const [selectedColors, setSelectedColors] = useState<string[]>(() => {
    if (product && initialType === "variants") {
      return Array.from(new Set(product.variants.map((v) => v.color)));
    }
    return [];
  });

  const [activeVariantColor, setActiveVariantColor] = useState<string | null>(
    () => {
      if (product && initialType === "variants" && product.variants.length > 0) {
        return product.variants[0].color;
      }
      return null;
    }
  );

  const [selectedSizes, setSelectedSizes] = useState<string[]>(() => {
    if (product && initialType === "variants") {
      return Array.from(new Set(product.variants.map((v) => v.size)));
    }
    return [];
  });

  // 6. Dynamic Product Features (Key-Value pairs)
  const [features, setFeatures] = useState<FeatureDraft[]>(() =>
    [...(product?.features ?? [])]
      .sort((a, b) => a.display_order - b.display_order)
      .map((f) => ({
        localId: `feat-${f.id}`,
        featureKey: f.feature_key,
        featureValue: f.feature_value,
      }))
  );

  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    nameInputRef.current?.focus();
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !isPending) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isPending, onClose]);

  const colorHexByName = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of availableColors) {
      map.set(c.name.trim().toLowerCase(), c.hex_code);
    }
    return map;
  }, [availableColors]);

  const inStockVariantCount = useMemo(() => {
    return variants.filter((v) => {
      if (!v.isActive) return false;
      const qty = Number.parseInt(v.stock || "0", 10);
      return Number.isFinite(qty) && qty > 0;
    }).length;
  }, [variants]);

  const anyUploading = useMemo(() => {
    const mainUploading =
      productType === "single" &&
      mediaItems.some((m) => m.status === "uploading");
    const colorUploading =
      productType === "variants" &&
      Object.values(colorImagesByColor).some((imgs) =>
        imgs.some((m) => m.status === "uploading")
      );
    return mainUploading || colorUploading;
  }, [mediaItems, colorImagesByColor, productType]);

  const discountPreview = useMemo(() => {
    const reg = rupeesToPaise(regularPriceInr);
    const sale = rupeesToPaise(salePriceInr);
    if (!reg || !sale || sale >= reg) return null;
    return calculateDiscountPercent(sale, reg);
  }, [regularPriceInr, salePriceInr]);

  function syncVariantMatrix(nextColors: string[], nextSizes: string[]) {
    setVariants((prev) => {
      const existingByKey = new Map<string, VariantDraft>();
      for (const v of prev) {
        existingByKey.set(pairKey(v.color, v.size), v);
      }

      const defaultOriginalPrice =
        regularPriceInr || prev[0]?.originalPriceInr || "";
      const defaultSalePrice = salePriceInr || prev[0]?.salePriceInr || "";
      const nextList: VariantDraft[] = [];
      const usedSkus = new Set<string>();
      for (const color of nextColors) {
        for (const size of nextSizes) {
          const existing = existingByKey.get(pairKey(color, size));
          if (existing?.sku.trim()) {
            usedSkus.add(existing.sku.trim().toUpperCase());
          }
        }
      }

      let idx = 0;

      for (const color of nextColors) {
        const cKey = colorKey(color);
        const sharedOriginalPrice = colorOriginalPriceByColor[cKey];
        const sharedSalePrice = colorSalePriceByColor[cKey];
        for (const size of nextSizes) {
          const key = pairKey(color, size);
          const existing = existingByKey.get(key);
          if (existing) {
            nextList.push(existing);
          } else {
            const rawSku = generateVariantSku(name || slug, size, color, idx);
            nextList.push({
              localId: `var-${Date.now()}-${idx}`,
              color,
              size,
              sku: claimUniqueSku(rawSku, usedSkus),
              skuManuallyEdited: false,
              originalPriceInr: sharedOriginalPrice ?? defaultOriginalPrice,
              salePriceInr: sharedSalePrice ?? defaultSalePrice,
              stock: String(DEFAULT_IN_STOCK_QTY),
              isActive: true,
            });
          }
          idx += 1;
        }
      }

      return nextList;
    });
  }

  function toggleColorSelection(colorName: string) {
    const exists = selectedColors.some(
      (c) => c.toLowerCase() === colorName.toLowerCase()
    );
    const nextColors = exists
      ? selectedColors.filter(
          (c) => c.toLowerCase() !== colorName.toLowerCase()
        )
      : [...selectedColors, colorName];
    setSelectedColors(nextColors);
    if (!exists) {
      setActiveVariantColor(colorName);
    } else if (
      activeVariantColor &&
      activeVariantColor.toLowerCase() === colorName.toLowerCase()
    ) {
      setActiveVariantColor(nextColors[0] ?? null);
    }
    syncVariantMatrix(nextColors, selectedSizes);
  }

  function toggleSizeSelection(sizeName: string) {
    const exists = selectedSizes.some(
      (s) => s.toLowerCase() === sizeName.toLowerCase()
    );
    const nextSizes = exists
      ? selectedSizes.filter((s) => s.toLowerCase() !== sizeName.toLowerCase())
      : [...selectedSizes, sizeName];
    setSelectedSizes(nextSizes);
    syncVariantMatrix(selectedColors, nextSizes);
  }

  function handleNameChange(nextName: string) {
    setName(nextName);
    if (!slugManuallyEdited) {
      setSlug(generateSlug(nextName));
    }
    if (!simpleSkuManuallyEdited) {
      setSimpleSku(generateProductSku(nextName));
    }
    setVariants((prev) => {
      const usedSkus = new Set<string>(
        prev
          .filter((v) => v.skuManuallyEdited && v.sku.trim())
          .map((v) => v.sku.trim().toUpperCase())
      );
      return prev.map((v, idx) =>
        v.skuManuallyEdited
          ? v
          : {
              ...v,
              sku: claimUniqueSku(
                generateVariantSku(nextName || slug, v.size, v.color, idx),
                usedSkus
              ),
            }
      );
    });
  }

  function updateVariant(localId: string, patch: Partial<VariantDraft>) {
    setVariants((prev) =>
      prev.map((v) => (v.localId === localId ? { ...v, ...patch } : v))
    );
  }

  function updateColorMedia(
    colorName: string,
    updater:
      | ManagedMediaItem[]
      | ((prev: ManagedMediaItem[]) => ManagedMediaItem[])
  ) {
    const key = colorKey(colorName);
    setColorImagesByColor((prev) => {
      const current = prev[key] ?? [];
      const nextImages =
        typeof updater === "function" ? updater(current) : updater;
      return { ...prev, [key]: nextImages };
    });
  }

  function toggleSamePriceForColor(colorName: string, checked: boolean) {
    const key = colorKey(colorName);
    setSamePriceByColor((prev) => ({ ...prev, [key]: checked }));
    if (checked) {
      const colorVariants = variants.filter(
        (v) => colorKey(v.color) === key
      );
      const firstWithOriginal = colorVariants.find(
        (v) => v.originalPriceInr.trim().length > 0
      );
      const nextOriginalPrice =
        colorOriginalPriceByColor[key] ||
        firstWithOriginal?.originalPriceInr ||
        regularPriceInr ||
        "";
      const nextSalePrice =
        colorSalePriceByColor[key] !== undefined
          ? colorSalePriceByColor[key]
          : (firstWithOriginal?.salePriceInr ?? salePriceInr ?? "");
      setColorOriginalPriceByColor((prev) => ({
        ...prev,
        [key]: nextOriginalPrice,
      }));
      setColorSalePriceByColor((prev) => ({
        ...prev,
        [key]: nextSalePrice,
      }));
      setVariants((prev) =>
        prev.map((v) =>
          colorKey(v.color) === key
            ? {
                ...v,
                originalPriceInr: nextOriginalPrice,
                salePriceInr: nextSalePrice,
              }
            : v
        )
      );
    }
  }

  function handleColorSharedOriginalPriceChange(
    colorName: string,
    nextOriginalPrice: string
  ) {
    const key = colorKey(colorName);
    setColorOriginalPriceByColor((prev) => ({
      ...prev,
      [key]: nextOriginalPrice,
    }));
    setVariants((prev) =>
      prev.map((v) =>
        colorKey(v.color) === key
          ? { ...v, originalPriceInr: nextOriginalPrice }
          : v
      )
    );
  }

  function handleColorSharedSalePriceChange(
    colorName: string,
    nextSalePrice: string
  ) {
    const key = colorKey(colorName);
    setColorSalePriceByColor((prev) => ({
      ...prev,
      [key]: nextSalePrice,
    }));
    setVariants((prev) =>
      prev.map((v) =>
        colorKey(v.color) === key ? { ...v, salePriceInr: nextSalePrice } : v
      )
    );
  }

  function removeVariant(localId: string) {
    setVariants((prev) => prev.filter((v) => v.localId !== localId));
  }

  function addFeatureRow() {
    setFeatures((prev) => [
      ...prev,
      {
        localId: `feat-${Date.now()}-${prev.length}`,
        featureKey: "",
        featureValue: "",
      },
    ]);
  }

  function updateFeatureRow(localId: string, patch: Partial<FeatureDraft>) {
    setFeatures((prev) =>
      prev.map((f) => (f.localId === localId ? { ...f, ...patch } : f))
    );
  }

  function removeFeatureRow(localId: string) {
    setFeatures((prev) => prev.filter((f) => f.localId !== localId));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (anyUploading) {
      setFormError(
        "Please wait for all image uploads to complete before saving."
      );
      return;
    }

    const cleanName = name.trim();
    const cleanSlug = (slug.trim() || generateSlug(cleanName)).toLowerCase();
    if (cleanName.length < 2) {
      setFormError("Product name must be at least 2 characters.");
      return;
    }
    if (!categoryId) {
      setFormError("Please select a category.");
      return;
    }

    const maxCommonAllowed =
      productType === "single"
        ? MAX_PRODUCT_IMAGES
        : MAX_VARIANT_COMMON_IMAGES;

    const readyMainImages = mediaItems
      .filter((m) => m.status === "ready" && m.cloudinaryUrl.trim().length > 0)
      .slice(0, maxCommonAllowed)
      .map((m, idx) => ({
        ...(m.id ? { id: m.id } : {}),
        cloudinaryUrl: m.cloudinaryUrl.trim(),
        altText: m.altText.trim() || cleanName,
        displayOrder: idx,
      }));

    const cleanedFeatures: { featureKey: string; featureValue: string }[] = [];
    for (let i = 0; i < features.length; i++) {
      const k = features[i].featureKey.trim();
      const val = features[i].featureValue.trim();
      if (!k && !val) continue;
      if (!k || !val) {
        setFormError(
          `Product Feature #${i + 1} must have both a Key and a Value.`
        );
        return;
      }
      cleanedFeatures.push({ featureKey: k, featureValue: val });
    }

    let finalPricePaise: number;
    let finalCompareAtPaise: number | null = null;
    let finalVariants: {
      id?: string;
      sku: string;
      size: string;
      color: string;
      stockQuantity: number;
      pricePaise?: number | null;
      compareAtPricePaise?: number | null;
      isActive: boolean;
      images: {
        id?: string;
        cloudinaryUrl: string;
        altText: string;
        displayOrder: number;
      }[];
    }[] = [];

    if (productType === "single") {
      const regPaise = rupeesToPaise(regularPriceInr);
      const salePaise = salePriceInr.trim()
        ? rupeesToPaise(salePriceInr)
        : null;

      if (!regPaise || regPaise <= 0) {
        setFormError("Please enter a valid regular price greater than 0.");
        return;
      }
      if (salePriceInr.trim() && (!salePaise || salePaise <= 0)) {
        setFormError("Please enter a valid sale price greater than 0.");
        return;
      }
      if (salePaise !== null && salePaise > regPaise) {
        setFormError("Sale price cannot be higher than the regular price.");
        return;
      }

      finalPricePaise = salePaise ?? regPaise;
      finalCompareAtPaise =
        salePaise !== null && salePaise < regPaise ? regPaise : null;

      const parsedStock =
        simpleStock.trim() === ""
          ? Number.NaN
          : Number.parseInt(simpleStock, 10);
      if (!Number.isInteger(parsedStock) || parsedStock < 0) {
        setFormError("Stock quantity must be a non-negative whole number.");
        return;
      }

      const skuValue =
        simpleSku.trim() ||
        generateProductSku(cleanName) ||
        `ZC-${Date.now()}`;

      finalVariants = [
        {
          ...(existingSingleVariant && initialType === "single"
            ? { id: existingSingleVariant.id }
            : {}),
          sku: skuValue,
          size: "One Size",
          color: "Standard",
          stockQuantity: parsedStock,
          pricePaise: null,
          isActive: true,
          images: [],
        },
      ];
    } else {
      if (variants.length === 0) {
        setFormError(
          "Please select at least one Color and one Size to generate product variants."
        );
        return;
      }

      const parsedVariantPrices: {
        sellingPaise: number;
        compareAtPaise: number | null;
      }[] = [];
      const usedSubmitSkus = new Set<string>();
      for (let i = 0; i < variants.length; i++) {
        const v = variants[i];
        const color = v.color.trim();
        const size = v.size.trim();
        const cKey = colorKey(color);
        const isSamePrice = samePriceByColor[cKey] ?? true;
        const effectiveOrigStr = isSamePrice
          ? (colorOriginalPriceByColor[cKey] ?? v.originalPriceInr)
          : v.originalPriceInr;
        const effectiveSaleStr = isSamePrice
          ? (colorSalePriceByColor[cKey] ?? v.salePriceInr)
          : v.salePriceInr;

        const origPaise = rupeesToPaise(effectiveOrigStr);
        const salePaise = effectiveSaleStr.trim()
          ? rupeesToPaise(effectiveSaleStr)
          : null;
        const vStock =
          v.stock.trim() === "" ? Number.NaN : Number.parseInt(v.stock, 10);
        const rawSku =
          v.sku.trim() || generateVariantSku(cleanName, size, color, i);
        const sku = v.skuManuallyEdited
          ? rawSku
          : claimUniqueSku(rawSku, usedSubmitSkus);
        if (v.skuManuallyEdited) {
          usedSubmitSkus.add(sku.trim().toUpperCase());
        }

        if (!color || !size) {
          setFormError(`Variant #${i + 1} requires both a color and a size.`);
          return;
        }
        if (!origPaise || origPaise <= 0) {
          setFormError(
            isSamePrice
              ? `Please enter a valid original price greater than 0 for ${color}.`
              : `Variant ${color} / ${size} requires a valid original price greater than 0.`
          );
          return;
        }
        if (effectiveSaleStr.trim() && (!salePaise || salePaise <= 0)) {
          setFormError(
            isSamePrice
              ? `Please enter a valid sale price greater than 0 for ${color}.`
              : `Variant ${color} / ${size} requires a valid sale price greater than 0.`
          );
          return;
        }
        if (salePaise !== null && salePaise > origPaise) {
          setFormError(
            isSamePrice
              ? `Sale price for ${color} cannot be higher than the original price.`
              : `Sale price for ${color} / ${size} cannot be higher than the original price.`
          );
          return;
        }
        if (!Number.isInteger(vStock) || vStock < 0) {
          setFormError(
            `Variant ${color} / ${size} stock quantity must be 0 or greater.`
          );
          return;
        }

        const sellingPaise = salePaise ?? origPaise;
        const compareAtPaise =
          salePaise !== null && salePaise < origPaise ? origPaise : null;

        parsedVariantPrices.push({ sellingPaise, compareAtPaise });
        const readyColorImages = (colorImagesByColor[cKey] ?? [])
          .filter(
            (m) => m.status === "ready" && m.cloudinaryUrl.trim().length > 0
          )
          .map((m, idx) => ({
            cloudinaryUrl: m.cloudinaryUrl.trim(),
            altText: m.altText.trim() || `${cleanName} - ${color}`,
            displayOrder: idx,
          }));

        finalVariants.push({
          ...(v.id ? { id: v.id } : {}),
          sku,
          size,
          color,
          stockQuantity: vStock,
          pricePaise: sellingPaise,
          compareAtPricePaise: compareAtPaise,
          isActive: v.isActive,
          images: readyColorImages,
        });
      }

      const lowestVariant = parsedVariantPrices.reduce((min, cur) =>
        cur.sellingPaise < min.sellingPaise ? cur : min
      );
      finalPricePaise = lowestVariant.sellingPaise;
      finalCompareAtPaise = lowestVariant.compareAtPaise;
    }

    startTransition(async () => {
      const res = await saveAdminProductAction({
        id: product?.id,
        productType,
        categoryId,
        name: cleanName,
        slug: cleanSlug,
        productCode: productCode.trim(),
        description: description.trim(),
        pricePaise: finalPricePaise,
        compareAtPricePaise: finalCompareAtPaise,
        isActive,
        isFeatured,
        sizeChartMode,
        customSizeChart: sizeChartMode === "custom" ? customSizeChart : null,
        images: readyMainImages,
        features: cleanedFeatures,
        variants: finalVariants,
      });

      if (!res.success) {
        setFormError(res.error.message);
        if (res.error.fieldErrors) {
          setFieldErrors(res.error.fieldErrors);
        }
        return;
      }

      onSaved(
        isEdit
          ? `"${cleanName}" updated successfully.`
          : `"${cleanName}" created successfully.`
      );
    });
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEdit ? "Edit Product" : "Add Product"}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5"
    >
      <div
        className="fixed inset-0 bg-espresso/60 backdrop-blur-[2px]"
        onClick={() => {
          if (!isPending) onClose();
        }}
        aria-hidden="true"
      />

      <div className="relative z-10 flex w-full max-w-4xl max-h-[92vh] flex-col overflow-hidden rounded-[10px] border border-border bg-cream-light shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-border bg-ivory/80 px-5 py-4 shrink-0">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-muted">
              Catalog Management
            </p>
            <h2 className="mt-0.5 font-serif text-2xl text-foreground">
              {isEdit ? "Edit Product" : "Add New Product"}
            </h2>
          </div>
          <button
            type="button"
            disabled={isPending}
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-muted hover:bg-cream-light hover:text-foreground transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-5 space-y-6"
        >
          {/* 1. Product Type Selection */}
          <section className="space-y-2.5">
            <label className="block text-xs font-semibold uppercase tracking-[0.16em] text-muted">
              Product Type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setProductType("single")}
                className={cn(
                  "flex items-start gap-3 rounded-[8px] border p-4 text-left transition-all",
                  productType === "single"
                    ? "border-chocolate bg-ivory ring-1 ring-chocolate"
                    : "border-border bg-background hover:border-border-strong"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px]",
                    productType === "single"
                      ? "bg-chocolate text-cream-light"
                      : "bg-ivory text-muted"
                  )}
                >
                  <Package className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Single Product
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    One price, stock availability, and product image gallery.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setProductType("variants")}
                className={cn(
                  "flex items-start gap-3 rounded-[8px] border p-4 text-left transition-all",
                  productType === "variants"
                    ? "border-chocolate bg-ivory ring-1 ring-chocolate"
                    : "border-border bg-background hover:border-border-strong"
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px]",
                    productType === "variants"
                      ? "bg-chocolate text-cream-light"
                      : "bg-ivory text-muted"
                  )}
                >
                  <Layers className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Product with Variants
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted">
                    Size &amp; color combinations with separate price, stock,
                    and images.
                  </p>
                </div>
              </button>
            </div>
          </section>

          {/* 2. Basic Details */}
          <section className="rounded-[8px] border border-border bg-background p-4 sm:p-5 space-y-4">
            <h3 className="font-serif text-lg text-foreground">
              Basic Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pf-name"
                  className="block text-xs font-medium mb-1"
                >
                  Product Name *
                </label>
                <input
                  ref={nameInputRef}
                  id="pf-name"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="Enter product name"
                  className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light px-3 py-2 text-xs"
                />
                {fieldErrors.name && (
                  <p className="mt-1 text-[11px] text-[#8A2C2C]">
                    {fieldErrors.name[0]}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="pf-slug"
                  className="block text-xs font-medium mb-1"
                >
                  URL Slug *
                </label>
                <input
                  id="pf-slug"
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setSlug(e.target.value);
                  }}
                  placeholder="Enter slug"
                  className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light px-3 py-2 text-xs"
                />
                {fieldErrors.slug && (
                  <p className="mt-1 text-[11px] text-[#8A2C2C]">
                    {fieldErrors.slug[0]}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="pf-category"
                  className="block text-xs font-medium mb-1"
                >
                  Category *
                </label>
                <select
                  id="pf-category"
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light px-3 py-2 text-xs"
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="pf-product-code"
                  className="block text-xs font-medium mb-1"
                >
                  Product Code
                </label>
                <input
                  id="pf-product-code"
                  type="text"
                  maxLength={40}
                  value={productCode}
                  onChange={(e) => setProductCode(e.target.value)}
                  placeholder="e.g. ZC-101"
                  className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light px-3 py-2 text-xs uppercase placeholder:normal-case"
                />
                {fieldErrors.productCode && (
                  <p className="mt-1 text-[11px] text-[#8A2C2C]">
                    {fieldErrors.productCode[0]}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-chocolate rounded"
                />
                <span>Active on storefront</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 accent-chocolate rounded"
                />
                <span>Featured / Best Seller</span>
              </label>
            </div>

            <div>
              <label
                htmlFor="pf-description"
                className="block text-xs font-medium mb-1"
              >
                Description
              </label>
              <textarea
                id="pf-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Enter product description"
                className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light px-3 py-2 text-xs"
              />
            </div>
          </section>

          {/* 3A. Single Product Mode: Pricing & Stock */}
          {productType === "single" && (
            <section className="rounded-[8px] border border-border bg-background p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-lg text-foreground">
                  Pricing &amp; Inventory
                </h3>
                {discountPreview && (
                  <span className="rounded-full bg-ivory border border-border px-2.5 py-0.5 text-[11px] font-medium text-chocolate">
                    {discountPreview}% OFF
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label
                    htmlFor="pf-regular-price"
                    className="block text-xs font-medium mb-1"
                  >
                    Regular Price (INR) *
                  </label>
                  <input
                    id="pf-regular-price"
                    type="text"
                    inputMode="decimal"
                    required
                    value={regularPriceInr}
                    onChange={(e) => setRegularPriceInr(e.target.value)}
                    placeholder="Enter regular price"
                    className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <label
                    htmlFor="pf-sale-price"
                    className="block text-xs font-medium mb-1"
                  >
                    Sale Price (INR)
                  </label>
                  <input
                    id="pf-sale-price"
                    type="text"
                    inputMode="decimal"
                    value={salePriceInr}
                    onChange={(e) => setSalePriceInr(e.target.value)}
                    placeholder="Enter sale price"
                    className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light px-3 py-2 text-xs"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium mb-1">
                    Stock Availability
                  </span>
                  <label
                    htmlFor="pf-stock"
                    className="flex w-full items-center justify-between rounded-[5px] border border-border-strong/70 bg-cream-light px-3 py-2 text-xs cursor-pointer select-none"
                  >
                    <span className="inline-flex items-center gap-2">
                      <input
                        id="pf-stock"
                        type="checkbox"
                        checked={Number.parseInt(simpleStock || "0", 10) > 0}
                        onChange={(e) =>
                          setSimpleStock(
                            e.target.checked
                              ? existingSingleVariant &&
                                existingSingleVariant.stock_quantity > 0
                                ? String(existingSingleVariant.stock_quantity)
                                : String(DEFAULT_IN_STOCK_QTY)
                              : "0"
                          )
                        }
                        className="h-4 w-4 accent-chocolate rounded"
                      />
                      <span className="font-medium text-foreground">
                        {Number.parseInt(simpleStock || "0", 10) > 0
                          ? "In Stock"
                          : "Out of Stock"}
                      </span>
                    </span>
                    <span
                      className={
                        Number.parseInt(simpleStock || "0", 10) > 0
                          ? "text-[11px] font-medium text-[#1B6B46]"
                          : "text-[11px] font-medium text-[#8A2C2C]"
                      }
                    >
                      {Number.parseInt(simpleStock || "0", 10) > 0
                        ? "Available"
                        : "Unavailable"}
                    </span>
                  </label>
                </div>

                <div>
                  <label
                    htmlFor="pf-sku"
                    className="block text-xs font-medium mb-1"
                  >
                    SKU *
                  </label>
                  <input
                    id="pf-sku"
                    required
                    value={simpleSku}
                    onChange={(e) => {
                      setSimpleSkuManuallyEdited(true);
                      setSimpleSku(e.target.value);
                    }}
                    placeholder="Enter SKU"
                    className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light px-3 py-2 text-xs"
                  />
                </div>
              </div>
            </section>
          )}

          {/* 4. Product Images (Single Product Mode Only) */}
          {productType === "single" && (
            <section className="rounded-[8px] border border-border bg-background p-4 sm:p-5">
              <ProductMediaManager
                items={mediaItems}
                onChange={setMediaItems}
                productName={name}
                folder="products"
                maxImages={MAX_PRODUCT_IMAGES}
                title="Product Images"
                subtitle="Upload up to 5 images to Cloudinary (auto-compressed to crisp WebP • Max 1 MB each). Drag to reorder or star to set primary."
                error={fieldErrors.images?.[0]}
              />
            </section>
          )}

          {/* 3B. Product with Variants Mode: Dynamic Supabase Colors + Sizes + Matrix */}
          {productType === "variants" && (
            <section className="rounded-[8px] border border-border bg-background p-4 sm:p-5 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                <div>
                  <h3 className="font-serif text-lg text-foreground">
                    Size &amp; Color Variants
                  </h3>
                  <p className="text-[11px] text-muted">
                    Select colors and sizes from Supabase to generate inventory
                    combinations with independent stock, price, and images.
                  </p>
                </div>
                <div className="rounded-full border border-border bg-ivory px-3 py-1 text-xs font-medium text-foreground">
                  In Stock:{" "}
                  <span className="text-chocolate font-semibold">
                    {inStockVariantCount}
                  </span>{" "}
                  / {variants.length} variants
                </div>
              </div>

              {/* Colors Multi-Select */}
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  <Palette className="h-3.5 w-3.5 text-chocolate" />
                  <span>Select Colors ({selectedColors.length})</span>
                </span>

                {availableColors.length === 0 ? (
                  <p className="text-xs text-muted">
                    No colors available. Add colors from the{" "}
                    <strong>Colors</strong> tab first.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {availableColors.map((color) => {
                      const active = selectedColors.some(
                        (c) => c.toLowerCase() === color.name.toLowerCase()
                      );
                      return (
                        <button
                          key={color.id}
                          type="button"
                          onClick={() => toggleColorSelection(color.name)}
                          className={cn(
                            "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition-colors",
                            active
                              ? "border-chocolate bg-chocolate text-cream-light font-medium"
                              : "border-border bg-cream-light text-foreground hover:border-border-strong"
                          )}
                        >
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: color.hex_code }}
                            aria-hidden="true"
                          />
                          <span>{color.name}</span>
                          {active && <Check className="h-3 w-3" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Sizes Multi-Select */}
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  <Ruler className="h-3.5 w-3.5 text-chocolate" />
                  <span>Select Sizes ({selectedSizes.length})</span>
                </span>

                {availableSizes.length === 0 ? (
                  <p className="text-xs text-muted">
                    No sizes available. Add sizes from the{" "}
                    <strong>Sizes</strong> tab first.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {availableSizes.map((size) => {
                      const active = selectedSizes.some(
                        (s) => s.toLowerCase() === size.name.toLowerCase()
                      );
                      return (
                        <button
                          key={size.id}
                          type="button"
                          onClick={() => toggleSizeSelection(size.name)}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-[5px] border px-3 py-1.5 text-xs transition-colors",
                            active
                              ? "border-chocolate bg-chocolate text-cream-light font-medium"
                              : "border-border bg-cream-light text-foreground hover:border-border-strong"
                          )}
                        >
                          <span>{size.name}</span>
                          {active && <Check className="h-3 w-3" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Generated Size × Color Variant Matrix (Color-Wise Tab Switcher) */}
              {variants.length === 0 ? (
                <div className="rounded-[6px] border border-dashed border-border px-4 py-6 text-center text-xs text-muted">
                  Select at least one <strong>Color</strong> and one{" "}
                  <strong>Size</strong> above to configure stock, pricing, and
                  variant images.
                </div>
              ) : (
                (() => {
                  const effectiveColor =
                    selectedColors.find(
                      (c) =>
                        activeVariantColor &&
                        c.toLowerCase() === activeVariantColor.toLowerCase()
                    ) ??
                    selectedColors[0] ??
                    variants[0]?.color ??
                    null;

                  const visibleVariants = effectiveColor
                    ? variants.filter(
                        (v) =>
                          v.color.trim().toLowerCase() ===
                          effectiveColor.trim().toLowerCase()
                      )
                    : variants;

                  return (
                    <div className="space-y-4">
                      {/* Color Switcher Tabs */}
                      {selectedColors.length > 0 && (
                        <div
                          role="tablist"
                          aria-label="Switch color variant options"
                          className="flex flex-wrap items-center gap-2 border-b border-border pb-3"
                        >
                          {selectedColors.map((colorName) => {
                            const isCurrent =
                              effectiveColor !== null &&
                              colorName.toLowerCase() ===
                                effectiveColor.toLowerCase();
                            const tabHex = colorHexByName.get(
                              colorName.trim().toLowerCase()
                            );
                            const isColorInStock = variants.some(
                              (v) =>
                                v.isActive &&
                                v.color.trim().toLowerCase() ===
                                  colorName.trim().toLowerCase() &&
                                (Number.parseInt(v.stock || "0", 10) || 0) > 0
                            );

                            return (
                              <button
                                key={colorName}
                                type="button"
                                role="tab"
                                aria-selected={isCurrent}
                                onClick={() => setActiveVariantColor(colorName)}
                                className={cn(
                                  "inline-flex items-center gap-2 rounded-[6px] border px-3.5 py-2 text-xs font-medium transition-colors",
                                  isCurrent
                                    ? "border-chocolate bg-chocolate text-cream-light shadow-xs"
                                    : "border-border bg-cream-light text-foreground hover:border-border-strong"
                                )}
                              >
                                {tabHex && (
                                  <span
                                    className="h-3.5 w-3.5 rounded-full border border-black/20 shrink-0"
                                    style={{ backgroundColor: tabHex }}
                                    aria-hidden="true"
                                  />
                                )}
                                <span>{colorName}</span>
                                <span
                                  className={cn(
                                    "rounded-full px-1.5 py-0.5 text-[10px]",
                                    isCurrent
                                      ? "bg-cream-light/20 text-cream-light"
                                      : isColorInStock
                                        ? "bg-[#E8EFE6] text-[#2F5233]"
                                        : "bg-[#F6EAE7] text-[#8A2C2C]"
                                  )}
                                >
                                  {isColorInStock ? "In Stock" : "Out of Stock"}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {effectiveColor && (
                        <>
                          {/* Color-Wise Image Upload (Up to 2 images per color/variant) */}
                          {(() => {
                            const cKey = colorKey(effectiveColor);
                            const colorItems = colorImagesByColor[cKey] ?? [];
                            return (
                              <div className="rounded-[8px] border border-border bg-cream-light p-4 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="text-xs font-medium text-foreground">
                                    {effectiveColor} Variant Images
                                  </span>
                                  <span className="rounded-full border border-border bg-ivory px-2.5 py-0.5 text-[11px] font-medium text-foreground">
                                    {colorItems.length} / {MAX_VARIANT_IMAGES}{" "}
                                    images
                                  </span>
                                </div>
                                <ProductMediaManager
                                  items={colorItems}
                                  onChange={(updater) =>
                                    updateColorMedia(effectiveColor, updater)
                                  }
                                  productName={`${name || "Product"} ${effectiveColor}`}
                                  folder="variants"
                                  maxImages={MAX_VARIANT_IMAGES}
                                  title={`${effectiveColor} Images`}
                                  subtitle={`Upload up to ${MAX_VARIANT_IMAGES} images for ${effectiveColor}. Shown on storefront when ${effectiveColor} is selected.`}
                                  compact
                                />
                              </div>
                            );
                          })()}

                          {/* Color-Wise Pricing Mode Toggle */}
                          {(() => {
                            const activeColorKey = colorKey(effectiveColor);
                            const isSamePrice =
                              samePriceByColor[activeColorKey] ?? true;
                            const sharedOriginalVal =
                              colorOriginalPriceByColor[activeColorKey] ??
                              visibleVariants[0]?.originalPriceInr ??
                              "";
                            const sharedSaleVal =
                              colorSalePriceByColor[activeColorKey] ??
                              visibleVariants[0]?.salePriceInr ??
                              "";
                            const sharedOrigPaise =
                              rupeesToPaise(sharedOriginalVal);
                            const sharedSalePaise = sharedSaleVal.trim()
                              ? rupeesToPaise(sharedSaleVal)
                              : null;
                            const sharedDiscount =
                              sharedOrigPaise &&
                              sharedSalePaise &&
                              sharedSalePaise < sharedOrigPaise
                                ? calculateDiscountPercent(
                                    sharedSalePaise,
                                    sharedOrigPaise
                                  )
                                : null;

                            return (
                              <div className="rounded-[8px] border border-border bg-cream-light p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                  <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={isSamePrice}
                                      onChange={(e) =>
                                        toggleSamePriceForColor(
                                          effectiveColor,
                                          e.target.checked
                                        )
                                      }
                                      className="h-4 w-4 accent-chocolate rounded"
                                    />
                                    <span>
                                      Same price for all sizes ({effectiveColor})
                                    </span>
                                  </label>

                                  <div className="flex items-center gap-2">
                                    {isSamePrice && sharedDiscount && (
                                      <span className="rounded-full bg-ivory border border-border px-2.5 py-0.5 text-[11px] font-medium text-chocolate">
                                        {sharedDiscount}% OFF
                                      </span>
                                    )}
                                    <span className="text-[11px] text-muted">
                                      {isSamePrice
                                        ? "Applies to every size below"
                                        : "Set separate prices for each size below"}
                                    </span>
                                  </div>
                                </div>

                                {isSamePrice && (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-lg">
                                    <div>
                                      <label className="block text-[11px] font-medium mb-1">
                                        Original Price (INR) *
                                      </label>
                                      <input
                                        required
                                        type="text"
                                        inputMode="decimal"
                                        value={sharedOriginalVal}
                                        onChange={(e) =>
                                          handleColorSharedOriginalPriceChange(
                                            effectiveColor,
                                            e.target.value
                                          )
                                        }
                                        placeholder="Enter original price"
                                        className="w-full rounded-[5px] border border-border-strong/70 bg-background px-2.5 py-1.5 text-xs"
                                      />
                                    </div>

                                    <div>
                                      <label className="block text-[11px] font-medium mb-1">
                                        Sale Price (INR)
                                      </label>
                                      <input
                                        type="text"
                                        inputMode="decimal"
                                        value={sharedSaleVal}
                                        onChange={(e) =>
                                          handleColorSharedSalePriceChange(
                                            effectiveColor,
                                            e.target.value
                                          )
                                        }
                                        placeholder="Enter sale price"
                                        className="w-full rounded-[5px] border border-border-strong/70 bg-background px-2.5 py-1.5 text-xs"
                                      />
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })()}
                        </>
                      )}

                      {/* Size-Wise Stock, SKU, and (when unchecked) Individual Original & Sale Price */}
                      <div className="space-y-3">
                        {visibleVariants.map((variant) => {
                          const vColorKey = colorKey(variant.color);
                          const isSamePrice =
                            samePriceByColor[vColorKey] ?? true;
                          const swatchHex = colorHexByName.get(vColorKey);
                          const displayOrigStr = isSamePrice
                            ? (colorOriginalPriceByColor[vColorKey] ??
                              variant.originalPriceInr)
                            : variant.originalPriceInr;
                          const displaySaleStr = isSamePrice
                            ? (colorSalePriceByColor[vColorKey] ??
                              variant.salePriceInr)
                            : variant.salePriceInr;
                          const origPaise = rupeesToPaise(displayOrigStr);
                          const salePaise = displaySaleStr.trim()
                            ? rupeesToPaise(displaySaleStr)
                            : null;
                          const hasVarDiscount = Boolean(
                            origPaise && salePaise && salePaise < origPaise
                          );
                          const sellingPaise = hasVarDiscount
                            ? salePaise
                            : origPaise;

                          return (
                            <div
                              key={variant.localId}
                              className="rounded-[8px] border border-border bg-cream-light p-4 space-y-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                                <div className="flex items-center gap-2">
                                  {swatchHex && (
                                    <span
                                      className="h-4 w-4 rounded-full border border-black/15 shrink-0"
                                      style={{ backgroundColor: swatchHex }}
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span className="text-xs font-semibold text-foreground">
                                    {variant.color} / {variant.size}
                                  </span>
                                  {sellingPaise !== null && (
                                    <span className="text-[11px] font-medium text-chocolate">
                                      {formatMoney(sellingPaise, "INR")}
                                    </span>
                                  )}
                                  {hasVarDiscount && origPaise !== null && (
                                    <span className="text-[11px] text-muted line-through">
                                      {formatMoney(origPaise, "INR")}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-2">
                                  <label className="inline-flex items-center gap-1.5 text-[11px] text-muted cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={variant.isActive}
                                      onChange={(e) =>
                                        updateVariant(variant.localId, {
                                          isActive: e.target.checked,
                                        })
                                      }
                                      className="h-3.5 w-3.5 accent-chocolate rounded"
                                    />
                                    <span>Active</span>
                                  </label>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeVariant(variant.localId)
                                    }
                                    aria-label={`Remove variant ${variant.color} ${variant.size}`}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-[5px] border border-border bg-background text-muted hover:border-[#8A2C2C] hover:text-[#8A2C2C]"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>

                              <div
                                className={cn(
                                  "grid grid-cols-1 gap-3",
                                  isSamePrice
                                    ? "sm:grid-cols-2"
                                    : "sm:grid-cols-2 lg:grid-cols-4"
                                )}
                              >
                                {!isSamePrice && (
                                  <>
                                    <div>
                                      <label className="block text-[11px] font-medium mb-1">
                                        Original Price (INR) *
                                      </label>
                                      <input
                                        required
                                        type="text"
                                        inputMode="decimal"
                                        value={variant.originalPriceInr}
                                        onChange={(e) =>
                                          updateVariant(variant.localId, {
                                            originalPriceInr: e.target.value,
                                          })
                                        }
                                        placeholder="Enter original price"
                                        className="w-full rounded-[5px] border border-border-strong/70 bg-background px-2.5 py-1.5 text-xs"
                                      />
                                    </div>

                                    <div>
                                      <label className="block text-[11px] font-medium mb-1">
                                        Sale Price (INR)
                                      </label>
                                      <input
                                        type="text"
                                        inputMode="decimal"
                                        value={variant.salePriceInr}
                                        onChange={(e) =>
                                          updateVariant(variant.localId, {
                                            salePriceInr: e.target.value,
                                          })
                                        }
                                        placeholder="Enter sale price"
                                        className="w-full rounded-[5px] border border-border-strong/70 bg-background px-2.5 py-1.5 text-xs"
                                      />
                                    </div>
                                  </>
                                )}

                                <div>
                                  <span className="block text-[11px] font-medium mb-1">
                                    Stock Availability
                                  </span>
                                  <label className="flex w-full items-center justify-between rounded-[5px] border border-border-strong/70 bg-background px-2.5 py-1.5 text-xs cursor-pointer select-none">
                                    <span className="inline-flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={
                                          Number.parseInt(
                                            variant.stock || "0",
                                            10
                                          ) > 0
                                        }
                                        onChange={(e) =>
                                          updateVariant(variant.localId, {
                                            stock: e.target.checked
                                              ? String(DEFAULT_IN_STOCK_QTY)
                                              : "0",
                                          })
                                        }
                                        className="h-3.5 w-3.5 accent-chocolate rounded"
                                      />
                                      <span className="font-medium text-foreground">
                                        {Number.parseInt(
                                          variant.stock || "0",
                                          10
                                        ) > 0
                                          ? "In Stock"
                                          : "Out of Stock"}
                                      </span>
                                    </span>
                                  </label>
                                </div>

                                <div>
                                  <label className="block text-[11px] font-medium mb-1">
                                    SKU *
                                  </label>
                                  <input
                                    required
                                    value={variant.sku}
                                    onChange={(e) =>
                                      updateVariant(variant.localId, {
                                        sku: e.target.value,
                                        skuManuallyEdited: true,
                                      })
                                    }
                                    placeholder="Enter variant SKU"
                                    className="w-full rounded-[5px] border border-border-strong/70 bg-background px-2.5 py-1.5 text-xs"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()
              )}
            </section>
          )}

          {/* 4. Common Product Images (Variants Mode: Max 2) */}
          {productType === "variants" && (
            <section className="rounded-[8px] border border-border bg-background p-4 sm:p-5">
              <ProductMediaManager
                items={mediaItems}
                onChange={setMediaItems}
                productName={name}
                folder="products"
                maxImages={MAX_VARIANT_COMMON_IMAGES}
                title="Common Product Images"
                subtitle={`Upload up to ${MAX_VARIANT_COMMON_IMAGES} common images (shown alongside the selected variant images on the product page • Max 1 MB each).`}
                error={fieldErrors.images?.[0]}
              />
            </section>
          )}

          {/* 4B. Size Chart Configuration */}
          <section className="rounded-[8px] border border-border bg-background p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg text-foreground inline-flex items-center gap-2">
                  <Ruler className="h-4 w-4 text-chocolate" />
                  <span>Product Size Chart</span>
                </h3>
                <p className="text-[11px] text-muted mt-0.5">
                  Choose the global default size chart or customize a special size chart for this product.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(
                [
                  {
                    value: "default",
                    title: "Default Size Chart",
                    desc: "Uses the global chart from Admin → Sizes.",
                  },
                  {
                    value: "custom",
                    title: "Custom Size Chart",
                    desc: "Edit special measurements for this product.",
                  },
                  {
                    value: "none",
                    title: "No Size Chart",
                    desc: "Hide size chart on this product page.",
                  },
                ] as const
              ).map((opt) => {
                const active = sizeChartMode === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSizeChartMode(opt.value)}
                    className={cn(
                      "flex items-start gap-2.5 rounded-[7px] border p-3.5 text-left transition-colors",
                      active
                        ? "border-chocolate bg-ivory"
                        : "border-border bg-cream-light hover:border-border-strong"
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                        active
                          ? "border-chocolate bg-chocolate text-cream-light"
                          : "border-taupe/70 bg-background"
                      )}
                    >
                      {active && <Check className="h-2.5 w-2.5" strokeWidth={2.5} />}
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-foreground leading-tight">
                        {opt.title}
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-muted">
                        {opt.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {sizeChartMode === "custom" && (
              <div className="rounded-[6px] border border-border bg-cream-light p-3.5">
                <SizeChartEditor
                  value={customSizeChart}
                  onChange={setCustomSizeChart}
                  disabled={isPending}
                  compact
                />
              </div>
            )}
          </section>

          {/* 5. Dynamic Product Features (Key-Value Management) */}
          <section className="rounded-[8px] border border-border bg-background p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg text-foreground inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-chocolate" />
                  <span>Product Features ({features.length})</span>
                </h3>
                <p className="text-[11px] text-muted mt-0.5">
                  Add unlimited key-value specifications saved directly in
                  Supabase.
                </p>
              </div>
              <button
                type="button"
                onClick={addFeatureRow}
                className="inline-flex items-center gap-1.5 rounded-[5px] border border-border-strong bg-cream-light px-3 py-1.5 text-xs font-medium text-foreground hover:border-chocolate hover:text-chocolate transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Feature</span>
              </button>
            </div>

            {features.length === 0 ? (
              <p className="rounded-[6px] border border-dashed border-border px-4 py-5 text-center text-xs text-muted">
                No product features added yet. Click <strong>Add Feature</strong>{" "}
                to add key-value details.
              </p>
            ) : (
              <div className="space-y-2.5">
                {features.map((feat, idx) => (
                  <div
                    key={feat.localId}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                  >
                    <div className="sm:col-span-5">
                      <input
                        value={feat.featureKey}
                        onChange={(e) =>
                          updateFeatureRow(feat.localId, {
                            featureKey: e.target.value,
                          })
                        }
                        placeholder="Enter feature key"
                        aria-label={`Feature ${idx + 1} key`}
                        className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-6">
                      <input
                        value={feat.featureValue}
                        onChange={(e) =>
                          updateFeatureRow(feat.localId, {
                            featureValue: e.target.value,
                          })
                        }
                        placeholder="Enter feature value"
                        aria-label={`Feature ${idx + 1} value`}
                        className="w-full rounded-[5px] border border-border-strong/70 bg-cream-light px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeFeatureRow(feat.localId)}
                        aria-label={`Remove feature ${idx + 1}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[5px] border border-border bg-cream-light text-muted hover:border-[#8A2C2C] hover:text-[#8A2C2C]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[6px] border border-[#8A2C2C]/30 bg-[#8A2C2C]/5 px-4 py-3 text-xs text-[#8A2C2C]"
            >
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
            <button
              type="button"
              disabled={isPending}
              onClick={onClose}
              className="rounded-[5px] border border-border-strong bg-background px-4 py-2 text-xs font-medium text-foreground hover:border-chocolate transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending || anyUploading}
              className="rounded-[5px] bg-chocolate px-6 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors disabled:opacity-50"
            >
              {isPending
                ? "Saving..."
                : anyUploading
                  ? "Uploading images..."
                  : isEdit
                    ? "Save Changes"
                    : "Create Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
