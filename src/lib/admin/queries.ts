import type { QueryClient } from "@tanstack/react-query";
import type { HeroBannerConfig, PromoBannersConfig } from "@/lib/catalog";
import type { OrderStatus } from "@/types/database";

export interface AdminOverviewData {
  paidRevenuePaise: number;
  totalOrders: number;
  whatsappOrders: number;
  pendingOrders: number;
  shippedOrders: number;
  outOfStockCount: number;
  pendingEmails: number;
  recentOrders: {
    id: string;
    order_number: string;
    customer_name: string;
    total_paise: number;
    order_status: string;
    payment_status: string;
    payment_provider: string | null;
    created_at: string;
  }[];
  recentSubscribers: {
    id: string;
    email: string;
    status: string;
    created_at: string;
  }[];
}

export interface AdminOrdersFilters {
  q?: string;
  status?: string;
  channel?: string;
  from?: string;
  to?: string;
  page?: number;
}

export interface AdminOrdersData {
  orders: {
    id: string;
    order_number: string;
    customer_name: string;
    customer_phone: string;
    created_at: string;
    total_paise: number;
    payment_status: string;
    payment_provider: string | null;
    order_status: OrderStatus;
    courier_name: string | null;
    tracking_id: string | null;
    items?: { name: string; quantity: number }[];
  }[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  statusCounts?: Record<string, number>;
  filters: {
    q: string;
    status: string;
    channel: string;
    from: string;
    to: string;
  };
}

export interface AdminProductsFilters {
  q?: string;
  category?: string;
  status?: string;
  stock?: string;
  sort?: string;
  page?: number;
}

export interface AdminProductsData {
  products: {
    id: string;
    category_id: string | null;
    name: string;
    slug: string;
    product_code: string | null;
    description: string;
    price_paise: number;
    compare_at_price_paise: number | null;
    is_active: boolean;
    is_featured: boolean;
    product_type?: "single" | "variants";
    sizeChartMode?: SizeChartMode;
    customSizeChart?: SizeChartData | null;
    created_at: string;
    updated_at: string;
    images: {
      id: string;
      product_id: string;
      variant_id: string | null;
      cloudinary_url: string;
      alt_text: string;
      display_order: number;
    }[];
    features?: {
      id: string;
      product_id: string;
      feature_key: string;
      feature_value: string;
      display_order: number;
    }[];
    variants: {
      id: string;
      product_id: string;
      sku: string;
      size: string;
      color: string;
      stock_quantity: number;
      price_paise?: number | null;
      compare_at_price_paise?: number | null;
      is_active: boolean;
      images: {
        id: string;
        product_id: string;
        variant_id: string | null;
        cloudinary_url: string;
        alt_text: string;
        display_order: number;
      }[];
    }[];
  }[];
  categories: { id: string; name: string }[];
  sizes: AdminSizeOption[];
  colors: AdminColorOption[];
  summary: {
    totalProducts: number;
    activeProducts: number;
    draftProducts: number;
    outOfStockProducts: number;
  };
  defaultSizeChart: SizeChartData;
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  filters: {
    q: string;
    category: string;
    status: "all" | "active" | "draft";
    stock: "all" | "in_stock" | "out_of_stock";
    sort: "newest" | "oldest" | "price_asc" | "price_desc" | "name_asc";
  };
}

import type {
  SizeChartData,
  SizeChartMode,
} from "@/lib/size-chart";

export interface AdminSizeOption {
  id: string;
  name: string;
  display_order: number;
  is_active: boolean;
}

export interface AdminColorOption {
  id: string;
  name: string;
  hex_code: string;
  display_order: number;
  is_active: boolean;
}

export interface AdminSizesData {
  sizes: (AdminSizeOption & { assignedCount: number })[];
  defaultSizeChart: SizeChartData;
}

export interface AdminColorsData {
  colors: (AdminColorOption & { assignedCount: number })[];
}

export interface AdminCategoriesData {
  categories: {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    image_url: string | null;
    is_active: boolean;
    display_order: number;
  }[];
}

export interface AdminBannersData {
  banners: HeroBannerConfig[];
  promoBanners: PromoBannersConfig | null;
}

export interface AdminCustomersData {
  customers: {
    id: string;
    full_name: string;
    phone: string | null;
    created_at: string;
    orderCount: number;
  }[];
}

export interface AdminNewsletterData {
  subscribers: {
    id: string;
    email: string;
    status: string;
    created_at: string;
  }[];
}

export interface AdminSettingsData {
  freeShippingThresholdPaise: number;
  standardShippingPaise: number;
  whatsappNumber: string;
  whatsappEnabled: boolean;
  whatsappStoreNote: string;
  businessDetails: {
    address: string;
    phone: string;
    email: string;
    hours: string;
    mapUrl: string;
  };
  outboxRows: {
    id: string;
    recipient_email: string;
    template_key: string;
    status: string;
    attempts: number;
    last_error: string | null;
    created_at: string;
  }[];
}

export const adminQueryKeys = {
  all: ["admin"] as const,
  overview: () => ["admin", "overview"] as const,
  orders: (filters: AdminOrdersFilters = {}) =>
    [
      "admin",
      "orders",
      {
        q: filters.q ?? "",
        status: filters.status ?? "all",
        channel: filters.channel ?? "all",
        from: filters.from ?? "",
        to: filters.to ?? "",
        page: filters.page ?? 1,
      },
    ] as const,
  ordersAll: () => ["admin", "orders"] as const,
  products: (filters: AdminProductsFilters = {}) =>
    [
      "admin",
      "products",
      {
        q: filters.q ?? "",
        category: filters.category ?? "all",
        status: filters.status ?? "all",
        stock: filters.stock ?? "all",
        sort: filters.sort ?? "newest",
        page: filters.page ?? 1,
      },
    ] as const,
  productsAll: () => ["admin", "products"] as const,
  categories: () => ["admin", "categories"] as const,
  sizes: () => ["admin", "sizes"] as const,
  colors: () => ["admin", "colors"] as const,
  banners: () => ["admin", "banners"] as const,
  customers: () => ["admin", "customers"] as const,
  newsletter: () => ["admin", "newsletter"] as const,
  settings: () => ["admin", "settings"] as const,
};

async function fetchAdminApi<T>(
  section: string,
  params?: Record<string, string | number | undefined>
): Promise<T> {
  const sp = new URLSearchParams({ section });
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== "") {
        sp.set(k, String(v));
      }
    }
  }

  const res = await fetch(`/api/admin/data?${sp.toString()}`, {
    method: "GET",
    credentials: "same-origin",
    cache: "no-store",
  });

  const json = (await res.json()) as {
    success: boolean;
    data?: T;
    error?: { message?: string };
  };

  if (!res.ok || !json.success || json.data === undefined) {
    throw new Error(json.error?.message || "Failed to load admin data.");
  }

  return json.data;
}

export const adminFetchers = {
  overview: () => fetchAdminApi<AdminOverviewData>("overview"),
  orders: (filters: AdminOrdersFilters = {}) =>
    fetchAdminApi<AdminOrdersData>("orders", {
      q: filters.q,
      status: filters.status,
      channel: filters.channel,
      from: filters.from,
      to: filters.to,
      page: filters.page,
    }),
  products: (filters: AdminProductsFilters = {}) =>
    fetchAdminApi<AdminProductsData>("products", {
      q: filters.q,
      category: filters.category,
      status: filters.status,
      stock: filters.stock,
      sort: filters.sort,
      page: filters.page,
    }),
  categories: () => fetchAdminApi<AdminCategoriesData>("categories"),
  sizes: () => fetchAdminApi<AdminSizesData>("sizes"),
  colors: () => fetchAdminApi<AdminColorsData>("colors"),
  banners: () => fetchAdminApi<AdminBannersData>("banners"),
  customers: () => fetchAdminApi<AdminCustomersData>("customers"),
  newsletter: () => fetchAdminApi<AdminNewsletterData>("newsletter"),
  settings: () => fetchAdminApi<AdminSettingsData>("settings"),
};

/**
 * Prefetches the TanStack Query data for a given admin sidebar route
 * so tab transitions render instantaneously from cache.
 */
export function prefetchAdminRoute(queryClient: QueryClient, href: string) {
  switch (href) {
    case "/admin":
      void queryClient.prefetchQuery({
        queryKey: adminQueryKeys.overview(),
        queryFn: adminFetchers.overview,
      });
      break;
    case "/admin/orders":
      void queryClient.prefetchQuery({
        queryKey: adminQueryKeys.orders(),
        queryFn: () => adminFetchers.orders(),
      });
      break;
    case "/admin/products":
      void queryClient.prefetchQuery({
        queryKey: adminQueryKeys.products(),
        queryFn: () => adminFetchers.products(),
      });
      break;
    case "/admin/categories":
      void queryClient.prefetchQuery({
        queryKey: adminQueryKeys.categories(),
        queryFn: adminFetchers.categories,
      });
      break;
    case "/admin/sizes":
      void queryClient.prefetchQuery({
        queryKey: adminQueryKeys.sizes(),
        queryFn: adminFetchers.sizes,
      });
      break;
    case "/admin/colors":
      void queryClient.prefetchQuery({
        queryKey: adminQueryKeys.colors(),
        queryFn: adminFetchers.colors,
      });
      break;
    case "/admin/banners":
      void queryClient.prefetchQuery({
        queryKey: adminQueryKeys.banners(),
        queryFn: adminFetchers.banners,
      });
      break;
    case "/admin/customers":
      void queryClient.prefetchQuery({
        queryKey: adminQueryKeys.customers(),
        queryFn: adminFetchers.customers,
      });
      break;
    case "/admin/newsletter":
      void queryClient.prefetchQuery({
        queryKey: adminQueryKeys.newsletter(),
        queryFn: adminFetchers.newsletter,
      });
      break;
    case "/admin/settings":
      void queryClient.prefetchQuery({
        queryKey: adminQueryKeys.settings(),
        queryFn: adminFetchers.settings,
      });
      break;
  }
}

