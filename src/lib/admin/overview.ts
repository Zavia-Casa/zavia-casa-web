import { createAdminClient } from "@/lib/supabase/server";
import type { AdminOverviewData } from "@/lib/admin/queries";

/**
 * Fetches admin dashboard overview metrics and recent activity.
 * Shared between the server-rendered /admin page and GET /api/admin/data?section=overview.
 */
export async function fetchAdminOverviewData(): Promise<AdminOverviewData> {
  const admin = createAdminClient();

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

  return {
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
  };
}

