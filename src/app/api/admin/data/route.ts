import { NextResponse, type NextRequest } from "next/server";
import { requireAdminUser } from "@/lib/auth";
import {
  parseHeroBannersRecord,
  parsePromoBannersRecord,
} from "@/lib/catalog";
import { parseSizeChartsConfig } from "@/lib/size-chart";
import { createAdminClient } from "@/lib/supabase/server";
import { toSafeErrorPayload, ValidationError } from "@/lib/errors";
import type { OrderStatus } from "@/types/database";

const VALID_ORDER_STATUSES: readonly OrderStatus[] = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
  "reconciliation_required",
];

const VALID_PRODUCT_SORTS = [
  "newest",
  "oldest",
  "price_asc",
  "price_desc",
  "name_asc",
] as const;

type AdminProductSort = (typeof VALID_PRODUCT_SORTS)[number];

function parseOrderStatus(value: string | null): OrderStatus | null {
  if (!value) return null;
  return (VALID_ORDER_STATUSES as readonly string[]).includes(value)
    ? (value as OrderStatus)
    : null;
}

function parseProductSort(value: string | null): AdminProductSort {
  if (value && (VALID_PRODUCT_SORTS as readonly string[]).includes(value)) {
    return value as AdminProductSort;
  }
  return "newest";
}

export async function GET(request: NextRequest) {
  try {
    await requireAdminUser();
    const admin = createAdminClient();
    const sp = request.nextUrl.searchParams;
    const section = sp.get("section");

    switch (section) {
      case "overview": {
        const [
          { count: totalOrders },
          { count: whatsappOrders },
          { count: pendingOrders },
          { count: shippedOrders },
          { count: outOfStockCount },
          { count: pendingEmails },
          { data: paidOrders },
          { data: recentOrders },
          { data: recentSubscribers },
        ] = await Promise.all([
          admin.from("orders").select("id", { count: "exact", head: true }),
          admin
            .from("payments")
            .select("id", { count: "exact", head: true })
            .eq("provider", "whatsapp"),
          admin
            .from("orders")
            .select("id", { count: "exact", head: true })
            .in("order_status", ["pending", "confirmed", "processing"]),
          admin
            .from("orders")
            .select("id", { count: "exact", head: true })
            .eq("order_status", "shipped"),
          admin
            .from("product_variants")
            .select("id", { count: "exact", head: true })
            .eq("stock_quantity", 0)
            .eq("is_active", true),
          admin
            .from("email_outbox")
            .select("id", { count: "exact", head: true })
            .in("status", ["pending", "failed"]),
          admin
            .from("orders")
            .select("total_paise")
            .eq("payment_status", "paid")
            .limit(1000),
          admin
            .from("orders")
            .select(
              "id, order_number, customer_name, total_paise, order_status, payment_status, created_at"
            )
            .order("created_at", { ascending: false })
            .limit(6),
          admin
            .from("newsletter_subscribers")
            .select("id, email, status, created_at")
            .order("created_at", { ascending: false })
            .limit(6),
        ]);

        const recentOrderIds = (recentOrders ?? []).map((o) => o.id);
        const providerByOrder = new Map<string, string>();
        if (recentOrderIds.length > 0) {
          const { data: recentPayments } = await admin
            .from("payments")
            .select("order_id, provider")
            .in("order_id", recentOrderIds);
          for (const p of recentPayments ?? []) {
            if (!providerByOrder.has(p.order_id)) {
              providerByOrder.set(p.order_id, p.provider);
            }
          }
        }

        const paidRevenuePaise = (paidOrders ?? []).reduce(
          (sum, o) => sum + o.total_paise,
          0
        );

        return NextResponse.json({
          success: true,
          data: {
            paidRevenuePaise,
            totalOrders: totalOrders ?? 0,
            whatsappOrders: whatsappOrders ?? 0,
            pendingOrders: pendingOrders ?? 0,
            shippedOrders: shippedOrders ?? 0,
            outOfStockCount: outOfStockCount ?? 0,
            pendingEmails: pendingEmails ?? 0,
            recentOrders: (recentOrders ?? []).map((o) => ({
              ...o,
              payment_provider: providerByOrder.get(o.id) ?? null,
            })),
            recentSubscribers: recentSubscribers ?? [],
          },
        });
      }

      case "orders": {
        const q = sp.get("q")?.trim() || "";
        const statusFilter = parseOrderStatus(sp.get("status")?.trim() ?? null);
        const status = statusFilter ?? "all";
        const channel = sp.get("channel")?.trim() === "whatsapp" ? "whatsapp" : "all";
        const fromDate = sp.get("from")?.trim() || "";
        const toDate = sp.get("to")?.trim() || "";
        const page = Math.max(1, Number.parseInt(sp.get("page") ?? "1", 10) || 1);
        const pageSize = 20;

        const { data: statusRows } = await admin
          .from("orders")
          .select("order_status")
          .limit(10000);
        const statusCounts: Record<string, number> = { all: 0 };
        for (const row of statusRows ?? []) {
          statusCounts.all += 1;
          statusCounts[row.order_status] =
            (statusCounts[row.order_status] ?? 0) + 1;
        }

        let whatsappOrderIds: string[] | null = null;
        if (channel === "whatsapp") {
          const { data: waPayments } = await admin
            .from("payments")
            .select("order_id")
            .eq("provider", "whatsapp")
            .limit(2000);
          whatsappOrderIds = Array.from(
            new Set((waPayments ?? []).map((p) => p.order_id))
          );
          if (whatsappOrderIds.length === 0) {
            return NextResponse.json({
              success: true,
              data: {
                orders: [],
                total: 0,
                page,
                pageSize,
                hasMore: false,
                statusCounts,
                filters: { q, status, channel, from: fromDate, to: toDate },
              },
            });
          }
        }

        let query = admin
          .from("orders")
          .select(
            "id, order_number, customer_name, customer_phone, created_at, total_paise, payment_status, order_status, courier_name, tracking_id",
            { count: "exact" }
          )
          .order("created_at", { ascending: false });

        if (whatsappOrderIds) {
          query = query.in("id", whatsappOrderIds);
        }
        if (statusFilter) {
          query = query.eq("order_status", statusFilter);
        }
        if (q) {
          const safe = q.replace(/[%_,]/g, " ").slice(0, 60);
          query = query.or(
            `order_number.ilike.%${safe}%,customer_name.ilike.%${safe}%,customer_phone.ilike.%${safe}%,tracking_id.ilike.%${safe}%`
          );
        }
        if (fromDate) {
          query = query.gte("created_at", `${fromDate}T00:00:00Z`);
        }
        if (toDate) {
          query = query.lte("created_at", `${toDate}T23:59:59Z`);
        }

        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;
        query = query.range(from, to);

        const { data: orders, count } = await query;
        const orderIds = (orders ?? []).map((o) => o.id);
        const providerByOrder = new Map<string, string>();
        const itemsByOrder = new Map<
          string,
          { name: string; quantity: number }[]
        >();
        if (orderIds.length > 0) {
          const [{ data: orderPayments }, { data: orderItems }] =
            await Promise.all([
              admin
                .from("payments")
                .select("order_id, provider")
                .in("order_id", orderIds),
              admin
                .from("order_items")
                .select("order_id, product_name, quantity")
                .in("order_id", orderIds),
            ]);
          for (const p of orderPayments ?? []) {
            if (!providerByOrder.has(p.order_id)) {
              providerByOrder.set(p.order_id, p.provider);
            }
          }
          for (const item of orderItems ?? []) {
            const list = itemsByOrder.get(item.order_id) ?? [];
            list.push({ name: item.product_name, quantity: item.quantity });
            itemsByOrder.set(item.order_id, list);
          }
        }

        const total = count ?? 0;
        const hasMore = from + (orders?.length ?? 0) < total;

        return NextResponse.json({
          success: true,
          data: {
            orders: (orders ?? []).map((o) => ({
              ...o,
              payment_provider: providerByOrder.get(o.id) ?? null,
              items: itemsByOrder.get(o.id) ?? [],
            })),
            total,
            page,
            pageSize,
            hasMore,
            statusCounts,
            filters: { q, status, channel, from: fromDate, to: toDate },
          },
        });
      }

      case "products": {
        const q = sp.get("q")?.trim() || "";
        const category = sp.get("category")?.trim() || "all";
        const rawStatus = sp.get("status")?.trim();
        const status =
          rawStatus === "active" || rawStatus === "draft" ? rawStatus : "all";
        const rawStock = sp.get("stock")?.trim();
        const stock =
          rawStock === "in_stock" || rawStock === "out_of_stock"
            ? rawStock
            : "all";
        const sort = parseProductSort(sp.get("sort")?.trim() ?? null);
        const page = Math.max(1, Number.parseInt(sp.get("page") ?? "1", 10) || 1);
        const pageSize = 15;

        const [
          { data: allProductsMeta },
          { data: allVariantsMeta },
          { data: categories },
          { data: sizes },
          { data: colors },
        ] = await Promise.all([
          admin.from("products").select("id, is_active"),
          admin
            .from("product_variants")
            .select("product_id, stock_quantity, is_active, sku"),
          admin
            .from("categories")
            .select("id, name")
            .order("display_order", { ascending: true }),
          admin
            .from("sizes")
            .select("id, name, display_order, is_active")
            .eq("is_active", true)
            .order("display_order", { ascending: true }),
          admin
            .from("colors")
            .select("id, name, hex_code, display_order, is_active")
            .eq("is_active", true)
            .order("display_order", { ascending: true }),
        ]);

        const inStockByProduct = new Map<string, boolean>();
        for (const v of allVariantsMeta ?? []) {
          const prev = inStockByProduct.get(v.product_id) ?? false;
          if (v.is_active && v.stock_quantity > 0) {
            inStockByProduct.set(v.product_id, true);
          } else if (!inStockByProduct.has(v.product_id)) {
            inStockByProduct.set(v.product_id, prev);
          }
        }

        const allMeta = allProductsMeta ?? [];
        const totalProducts = allMeta.length;
        const activeProducts = allMeta.filter((p) => p.is_active).length;
        const draftProducts = totalProducts - activeProducts;
        const outOfStockProducts = allMeta.filter(
          (p) => !(inStockByProduct.get(p.id) ?? false)
        ).length;

        let query = admin.from("products").select("*", { count: "exact" });

        if (category !== "all") {
          query = query.eq("category_id", category);
        }
        if (status === "active") {
          query = query.eq("is_active", true);
        } else if (status === "draft") {
          query = query.eq("is_active", false);
        }

        if (stock !== "all") {
          const matchingStockIds = allMeta
            .filter((p) => {
              const inStock = inStockByProduct.get(p.id) ?? false;
              return stock === "out_of_stock" ? !inStock : inStock;
            })
            .map((p) => p.id);

          if (matchingStockIds.length === 0) {
            return NextResponse.json({
              success: true,
              data: {
                products: [],
                categories: categories ?? [],
                sizes: sizes ?? [],
                colors: colors ?? [],
                summary: {
                  totalProducts,
                  activeProducts,
                  draftProducts,
                  outOfStockProducts,
                },
                pagination: { page: 1, pageSize, total: 0, totalPages: 1 },
                filters: { q, category, status, stock, sort },
              },
            });
          }
          query = query.in("id", matchingStockIds);
        }

        if (q) {
          const safeQ = q.replace(/[%_,]/g, " ").slice(0, 80);
          const lowerQ = safeQ.toLowerCase();
          const skuMatchIds = Array.from(
            new Set(
              (allVariantsMeta ?? [])
                .filter((v) => v.sku.toLowerCase().includes(lowerQ))
                .map((v) => v.product_id)
            )
          );

          if (skuMatchIds.length > 0) {
            query = query.or(
              `name.ilike.%${safeQ}%,slug.ilike.%${safeQ}%,product_code.ilike.%${safeQ}%,id.in.(${skuMatchIds.join(",")})`
            );
          } else {
            query = query.or(
              `name.ilike.%${safeQ}%,slug.ilike.%${safeQ}%,product_code.ilike.%${safeQ}%`
            );
          }
        }

        if (sort === "oldest") {
          query = query.order("created_at", { ascending: true });
        } else if (sort === "price_asc") {
          query = query.order("price_paise", { ascending: true });
        } else if (sort === "price_desc") {
          query = query.order("price_paise", { ascending: false });
        } else if (sort === "name_asc") {
          query = query.order("name", { ascending: true });
        } else {
          query = query.order("created_at", { ascending: false });
        }

        const from = (page - 1) * pageSize;
        const to = from + pageSize - 1;
        query = query.range(from, to);

        const { data: products, count } = await query;
        const filteredTotal = count ?? 0;
        const totalPages = Math.max(1, Math.ceil(filteredTotal / pageSize));

        const productIds = (products ?? []).map((p) => p.id);
        const [
          { data: images },
          { data: variants },
          { data: features },
          { data: sizeChartsRow },
        ] = await Promise.all([
          productIds.length > 0
            ? admin
                .from("product_images")
                .select(
                  "id, product_id, variant_id, cloudinary_url, alt_text, display_order"
                )
                .in("product_id", productIds)
                .order("display_order", { ascending: true })
            : Promise.resolve({ data: [] }),
          productIds.length > 0
            ? admin
                .from("product_variants")
                .select(
                  "id, product_id, sku, size, color, stock_quantity, price_paise, compare_at_price_paise, is_active"
                )
                .in("product_id", productIds)
            : Promise.resolve({ data: [] }),
          productIds.length > 0
            ? admin
                .from("product_features")
                .select(
                  "id, product_id, feature_key, feature_value, display_order"
                )
                .in("product_id", productIds)
                .order("display_order", { ascending: true })
            : Promise.resolve({ data: [] }),
          admin
            .from("site_settings")
            .select("value")
            .eq("key", "size_charts_config")
            .maybeSingle(),
        ]);

        const sizeChartsConfig = parseSizeChartsConfig(sizeChartsRow?.value);

        const enriched = (products ?? []).map((p) => {
          const sizeOverride = sizeChartsConfig.productOverrides[p.id];
          return {
            ...p,
            images: (images ?? []).filter(
              (i) => i.product_id === p.id && i.variant_id === null
            ),
            features: (features ?? []).filter((f) => f.product_id === p.id),
            variants: (variants ?? [])
              .filter((v) => v.product_id === p.id)
              .map((v) => ({
                ...v,
                images: (images ?? []).filter(
                  (i) => i.product_id === p.id && i.variant_id === v.id
                ),
              })),
            sizeChartMode: sizeOverride?.mode ?? "default",
            customSizeChart: sizeOverride?.customChart ?? null,
          };
        });

        return NextResponse.json({
          success: true,
          data: {
            products: enriched,
            categories: categories ?? [],
            sizes: sizes ?? [],
            colors: colors ?? [],
            defaultSizeChart: sizeChartsConfig.defaultChart,
            summary: {
              totalProducts,
              activeProducts,
              draftProducts,
              outOfStockProducts,
            },
            pagination: {
              page: Math.min(page, totalPages),
              pageSize,
              total: filteredTotal,
              totalPages,
            },
            filters: { q, category, status, stock, sort },
          },
        });
      }

      case "categories": {
        const { data: categories } = await admin
          .from("categories")
          .select("*")
          .order("display_order", { ascending: true });

        return NextResponse.json({
          success: true,
          data: { categories: categories ?? [] },
        });
      }

      case "sizes": {
        const [{ data: sizes }, { data: variants }, { data: sizeChartsRow }] =
          await Promise.all([
            admin
              .from("sizes")
              .select("*")
              .order("display_order", { ascending: true })
              .order("name", { ascending: true }),
            admin.from("product_variants").select("size_id, size"),
            admin
              .from("site_settings")
              .select("value")
              .eq("key", "size_charts_config")
              .maybeSingle(),
          ]);

        const sizeChartsConfig = parseSizeChartsConfig(sizeChartsRow?.value);

        const countById = new Map<string, number>();
        const countByName = new Map<string, number>();
        for (const v of variants ?? []) {
          if (v.size_id) {
            countById.set(v.size_id, (countById.get(v.size_id) ?? 0) + 1);
          }
          const norm = v.size.trim().toLowerCase();
          countByName.set(norm, (countByName.get(norm) ?? 0) + 1);
        }

        const enrichedSizes = (sizes ?? []).map((s) => ({
          ...s,
          assignedCount: Math.max(
            countById.get(s.id) ?? 0,
            countByName.get(s.name.trim().toLowerCase()) ?? 0
          ),
        }));

        return NextResponse.json({
          success: true,
          data: {
            sizes: enrichedSizes,
            defaultSizeChart: sizeChartsConfig.defaultChart,
          },
        });
      }

      case "colors": {
        const [{ data: colors }, { data: variants }] = await Promise.all([
          admin
            .from("colors")
            .select("*")
            .order("display_order", { ascending: true })
            .order("name", { ascending: true }),
          admin.from("product_variants").select("color_id, color"),
        ]);

        const countById = new Map<string, number>();
        const countByName = new Map<string, number>();
        for (const v of variants ?? []) {
          if (v.color_id) {
            countById.set(v.color_id, (countById.get(v.color_id) ?? 0) + 1);
          }
          const norm = v.color.trim().toLowerCase();
          countByName.set(norm, (countByName.get(norm) ?? 0) + 1);
        }

        const enrichedColors = (colors ?? []).map((c) => ({
          ...c,
          assignedCount: Math.max(
            countById.get(c.id) ?? 0,
            countByName.get(c.name.trim().toLowerCase()) ?? 0
          ),
        }));

        return NextResponse.json({
          success: true,
          data: { colors: enrichedColors },
        });
      }

      case "banners": {
        const { data: rows } = await admin
          .from("site_settings")
          .select("key, value")
          .in("key", ["hero_banner", "promo_banners"]);

        const rowMap = new Map((rows ?? []).map((r) => [r.key, r.value]));

        return NextResponse.json({
          success: true,
          data: {
            banners: parseHeroBannersRecord(rowMap.get("hero_banner")),
            promoBanners: parsePromoBannersRecord(rowMap.get("promo_banners")),
          },
        });
      }

      case "customers": {
        const [{ data: profiles }, { data: orders }] = await Promise.all([
          admin
            .from("profiles")
            .select("id, full_name, phone, created_at")
            .order("created_at", { ascending: false })
            .limit(100),
          admin
            .from("orders")
            .select("user_id")
            .not("user_id", "is", null)
            .limit(1000),
        ]);

        const orderCountByUser = new Map<string, number>();
        for (const o of orders ?? []) {
          if (o.user_id) {
            orderCountByUser.set(
              o.user_id,
              (orderCountByUser.get(o.user_id) ?? 0) + 1
            );
          }
        }

        const customers = (profiles ?? []).map((p) => ({
          id: p.id,
          full_name: p.full_name,
          phone: p.phone,
          created_at: p.created_at,
          orderCount: orderCountByUser.get(p.id) ?? 0,
        }));

        return NextResponse.json({
          success: true,
          data: { customers },
        });
      }

      case "newsletter": {
        const { data: subscribers } = await admin
          .from("newsletter_subscribers")
          .select("id, email, status, created_at")
          .order("created_at", { ascending: false })
          .limit(200);

        return NextResponse.json({
          success: true,
          data: { subscribers: subscribers ?? [] },
        });
      }

      case "settings": {
        const [
          { data: shippingRow },
          { data: whatsappRow },
          { data: footerRow },
          { data: outboxRows },
        ] = await Promise.all([
          admin
            .from("site_settings")
            .select("value")
            .eq("key", "shipping_config")
            .maybeSingle(),
          admin
            .from("site_settings")
            .select("value")
            .eq("key", "whatsapp_config")
            .maybeSingle(),
          admin
            .from("site_settings")
            .select("value")
            .eq("key", "footer_config")
            .maybeSingle(),
          admin
            .from("email_outbox")
            .select(
              "id, recipient_email, template_key, status, attempts, last_error, created_at"
            )
            .order("created_at", { ascending: false })
            .limit(20),
        ]);

        const rawShipping = shippingRow?.value as
          | Record<string, unknown>
          | undefined;
        const freeShippingThresholdPaise =
          typeof rawShipping?.free_shipping_threshold_paise === "number"
            ? rawShipping.free_shipping_threshold_paise
            : 0;
        const standardShippingPaise =
          typeof rawShipping?.standard_shipping_paise === "number"
            ? rawShipping.standard_shipping_paise
            : 0;

        const rawWhatsapp = whatsappRow?.value as
          | Record<string, unknown>
          | undefined;
        const whatsappNumber =
          typeof rawWhatsapp?.whatsapp_number === "string"
            ? rawWhatsapp.whatsapp_number
            : "";
        const whatsappEnabled =
          Boolean(whatsappNumber) && rawWhatsapp?.enabled !== false;
        const whatsappStoreNote =
          typeof rawWhatsapp?.store_note === "string"
            ? rawWhatsapp.store_note
            : "";

        const rawFooter = footerRow?.value as
          | Record<string, unknown>
          | undefined;
        const rawBusiness =
          rawFooter?.business_details &&
          typeof rawFooter.business_details === "object" &&
          !Array.isArray(rawFooter.business_details)
            ? (rawFooter.business_details as Record<string, unknown>)
            : {};

        const businessDetails = {
          address:
            typeof rawBusiness.address === "string" ? rawBusiness.address : "",
          phone: typeof rawBusiness.phone === "string" ? rawBusiness.phone : "",
          email: typeof rawBusiness.email === "string" ? rawBusiness.email : "",
          hours: typeof rawBusiness.hours === "string" ? rawBusiness.hours : "",
          mapUrl:
            typeof rawBusiness.map_url === "string" ? rawBusiness.map_url : "",
        };

        return NextResponse.json({
          success: true,
          data: {
            freeShippingThresholdPaise,
            standardShippingPaise,
            whatsappNumber,
            whatsappEnabled,
            whatsappStoreNote,
            businessDetails,
            outboxRows: outboxRows ?? [],
          },
        });
      }

      default:
        throw new ValidationError("Unknown admin data section.");
    }
  } catch (error) {
    const { status, payload } = toSafeErrorPayload(error);
    return NextResponse.json({ success: false, error: payload }, { status });
  }
}

