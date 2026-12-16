import { NextResponse, type NextRequest } from "next/server";
import {
  getActiveCategories,
  getRelatedProductsByCategory,
  queryActiveProducts,
  type CatalogProduct,
} from "@/lib/catalog";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/transform";
import { enforceRateLimit } from "@/lib/rate-limit";
import { toSafeErrorPayload } from "@/lib/errors";

export interface SearchSuggestionItem {
  id: string;
  name: string;
  slug: string;
  productCode: string | null;
  pricePaise: number;
  compareAtPricePaise: number | null;
  imageUrl: string | null;
  categoryName: string | null;
  inStock: boolean;
  isRelated: boolean;
}

function toSuggestionItem(
  product: CatalogProduct,
  categoryNameById: Map<string, string>,
  isRelated = false
): SearchSuggestionItem {
  const rawImg = product.images[0]?.cloudinary_url ?? null;
  const inStock = product.variants.some(
    (v) => v.is_active && v.stock_quantity > 0
  );

  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    productCode: product.product_code ?? null,
    pricePaise: product.price_paise,
    compareAtPricePaise: product.compare_at_price_paise,
    imageUrl: optimizeCloudinaryUrl(rawImg, 480) ?? rawImg,
    categoryName: product.category_id
      ? (categoryNameById.get(product.category_id) ?? null)
      : null,
    inStock,
    isRelated,
  };
}

async function loadCuratedFallback(
  categoryNameById: Map<string, string>,
  limit = 4
): Promise<SearchSuggestionItem[]> {
  const featured = await queryActiveProducts({
    featuredOnly: true,
    page: 1,
    pageSize: limit,
  });

  const combined: CatalogProduct[] = [...featured.items];
  const seen = new Set(combined.map((p) => p.id));

  if (combined.length < limit) {
    const newest = await queryActiveProducts({
      sort: "newest",
      page: 1,
      pageSize: limit + 2,
    });
    for (const p of newest.items) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        combined.push(p);
      }
      if (combined.length >= limit) break;
    }
  }

  return combined
    .slice(0, limit)
    .map((p) => toSuggestionItem(p, categoryNameById, false));
}

export async function GET(request: NextRequest) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "unknown";
    enforceRateLimit(`search:${ip}`, 60, 60_000);

    const rawQ = request.nextUrl.searchParams.get("q") ?? "";
    const query = rawQ.trim().slice(0, 80);

    if (!query) {
      return NextResponse.json({
        success: true,
        data: {
          query: "",
          mode: "curated" as const,
          totalMatches: 0,
          items: [],
        },
      });
    }

    const categories = await getActiveCategories();
    const categoryNameById = new Map(categories.map((c) => [c.id, c.name]));

    const directResult = await queryActiveProducts({
      search: query,
      page: 1,
      pageSize: 4,
    });

    const items: SearchSuggestionItem[] = directResult.items.map((p) =>
      toSuggestionItem(p, categoryNameById, false)
    );
    const seenIds = new Set(items.map((i) => i.id));
    let totalMatches = directResult.total;

    // Also match against category names if direct text matches < 4
    if (items.length < 4) {
      const qLower = query.toLowerCase();
      const matchedCat = categories.find(
        (c) =>
          c.name.toLowerCase().includes(qLower) ||
          c.slug.toLowerCase().includes(qLower)
      );

      if (matchedCat) {
        const catProducts = await queryActiveProducts({
          categorySlug: matchedCat.slug,
          page: 1,
          pageSize: 4,
        });
        for (const p of catProducts.items) {
          if (!seenIds.has(p.id)) {
            seenIds.add(p.id);
            items.push(toSuggestionItem(p, categoryNameById, false));
          }
          if (items.length >= 4) break;
        }
        totalMatches = Math.max(totalMatches, catProducts.total);
      }
    }

    // Fill remaining slots (up to 4) with related products from the matched product's category
    if (items.length > 0 && items.length < 4) {
      const anchorWithCategory = directResult.items.find((p) => p.category_id);
      if (anchorWithCategory?.category_id) {
        const related = await getRelatedProductsByCategory(
          anchorWithCategory.category_id,
          anchorWithCategory.id,
          6
        );
        for (const rel of related) {
          if (!seenIds.has(rel.id)) {
            seenIds.add(rel.id);
            items.push(toSuggestionItem(rel, categoryNameById, true));
          }
          if (items.length >= 4) break;
        }
      }
    }

    // If still empty (0 matches), provide 4 curated suggestions so the panel stays helpful
    if (items.length === 0) {
      const suggestions = await loadCuratedFallback(categoryNameById, 4);
      return NextResponse.json({
        success: true,
        data: {
          query,
          mode: "empty_with_suggestions" as const,
          totalMatches: 0,
          items: suggestions,
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        query,
        mode: "matches" as const,
        totalMatches,
        items: items.slice(0, 4),
      },
    });
  } catch (error) {
    const { status, payload } = toSafeErrorPayload(error);
    return NextResponse.json({ success: false, error: payload }, { status });
  }
}
