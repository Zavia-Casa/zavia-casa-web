import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Package,
  ShoppingBag,
  Truck,
  User,
} from "lucide-react";
import { AccountSkeleton } from "@/components/ui/Skeleton";
import { getAuthenticatedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cn, formatMoney } from "@/lib/utils";
import { ProfileForm, SignOutButton } from "@/components/storefront/AuthForms";
import { AccountAddressesClient } from "@/components/storefront/AccountAddressesClient";

export const metadata: Metadata = {
  title: "My Account",
  description: "Manage your Zavia Casa profile, saved addresses, and track orders.",
  robots: { index: false, follow: false },
};

const TRACK_STEPS = [
  { key: "confirmed", label: "Confirmed" },
  { key: "processing", label: "Preparing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
] as const;

function getTrackStepIndex(status: string): number {
  switch (status) {
    case "pending":
      return 0;
    case "confirmed":
      return 1;
    case "processing":
      return 2;
    case "shipped":
      return 3;
    case "delivered":
      return 4;
    default:
      return 0;
  }
}

async function AccountContent() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();

  const [{ data: profile }, { data: orders }, { data: savedAddresses }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, phone")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("orders")
        .select(
          "id, order_number, total_paise, order_status, payment_status, courier_name, tracking_id, tracking_url, created_at"
        )
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("user_addresses")
        .select(
          "id, label, full_name, phone, address_line1, landmark, city, district, state, postal_code, is_default"
        )
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false }),
    ]);

  const displayName = profile?.full_name?.trim() || "";
  const initials = displayName
    ? displayName
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() ?? "")
        .join("")
    : (user.email?.[0]?.toUpperCase() ?? "Z");
  const orderList = orders ?? [];
  const addressList = savedAddresses ?? [];
  const trackableOrders = orderList.filter(
    (o) => o.order_status !== "cancelled" && o.order_status !== "refunded"
  );

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Top Account Hero Card */}
      <section className="rounded-[12px] bg-ivory p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
        <div className="flex items-center gap-4 sm:gap-5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-chocolate font-serif text-2xl text-cream-light">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
              Customer Account
            </p>
            <h1 className="mt-1 font-serif text-2xl sm:text-4xl font-normal text-foreground truncate">
              Welcome{displayName ? `, ${displayName}` : ""}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
              <span className="truncate">{user.email}</span>
              <span aria-hidden="true">•</span>
              <span>
                {orderList.length} {orderList.length === 1 ? "Order" : "Orders"}
              </span>
              <span aria-hidden="true">•</span>
              <span>
                {addressList.length}{" "}
                {addressList.length === 1 ? "Address" : "Addresses"}
              </span>
            </div>
          </div>
        </div>

        <div className="shrink-0">
          <SignOutButton />
        </div>
      </section>

      {/* Row 1: Profile Details + Saved Addresses */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        <section className="lg:col-span-5 rounded-[12px] bg-ivory p-6 sm:p-7">
          <div className="flex items-center gap-2.5 mb-5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-chocolate">
              <User className="h-4 w-4" strokeWidth={1.7} />
            </span>
            <div>
              <h2 className="font-serif text-2xl text-foreground leading-none">
                Profile Details
              </h2>
              <p className="mt-1 text-[11px] text-muted">
                Update your personal contact information
              </p>
            </div>
          </div>

          <ProfileForm
            initialFullName={displayName}
            initialPhone={profile?.phone ?? ""}
            email={user.email ?? ""}
          />
        </section>

        <div className="lg:col-span-7">
          <AccountAddressesClient
            initialAddresses={addressList}
            defaultFullName={displayName}
            defaultPhone={profile?.phone ?? ""}
          />
        </div>
      </div>

      {/* Row 2: Track Order Section */}
      <section className="rounded-[12px] bg-ivory p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-chocolate">
              <Truck className="h-4 w-4" strokeWidth={1.7} />
            </span>
            <div>
              <h2 className="font-serif text-2xl text-foreground leading-none">
                Track Order
              </h2>
              <p className="mt-1 text-[11px] text-muted">
                Live shipment status for your active Zavia Casa orders
              </p>
            </div>
          </div>

          <Link
            href="/orders/track"
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-white px-3.5 py-2 text-xs font-medium text-foreground ring-1 ring-taupe/40 hover:bg-chocolate hover:text-cream-light hover:ring-chocolate transition-colors"
          >
            <span>Track Guest Order</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {trackableOrders.length === 0 ? (
          <div className="rounded-[8px] bg-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-sm font-medium text-foreground">
                No active shipments to track right now
              </p>
              <p className="text-xs text-muted">
                Once you place an order, live courier updates and tracking IDs
                will appear here automatically.
              </p>
            </div>
            <Link
              href="/shop"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-[6px] bg-chocolate px-5 py-2.5 text-xs font-medium text-cream-light hover:bg-espresso transition-colors"
            >
              <span>Shop Now</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {trackableOrders.slice(0, 3).map((order) => {
              const activeStep = getTrackStepIndex(order.order_status);
              return (
                <div
                  key={order.id}
                  className="rounded-[8px] bg-white p-5 space-y-4 ring-1 ring-taupe/25"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/account/orders/${order.id}`}
                          className="text-sm font-semibold text-foreground hover:text-chocolate underline underline-offset-4"
                        >
                          Order #{order.order_number}
                        </Link>
                        <span className="rounded-full bg-ivory px-2.5 py-0.5 text-[11px] font-medium capitalize text-chocolate">
                          {order.order_status.replace(/_/g, " ")}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted">
                        Placed on{" "}
                        {new Date(order.created_at).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                        {order.courier_name ? ` • ${order.courier_name}` : ""}
                        {order.tracking_id
                          ? ` • Tracking ID: ${order.tracking_id}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5">
                      {order.tracking_url && (
                        <a
                          href={order.tracking_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-[5px] bg-chocolate px-3 py-1.5 text-xs font-medium text-cream-light hover:bg-espresso transition-colors"
                        >
                          <span>Courier Tracking</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      <Link
                        href={`/account/orders/${order.id}`}
                        className="inline-flex items-center gap-1 rounded-[5px] bg-ivory px-3 py-1.5 text-xs font-medium text-foreground hover:bg-beige transition-colors"
                      >
                        <span>Details</span>
                        <ArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>

                  {/* 4-Step Visual Progress Bar */}
                  <div className="grid grid-cols-4 gap-2 pt-1">
                    {TRACK_STEPS.map((step, idx) => {
                      const completed = activeStep >= idx + 1;
                      return (
                        <div key={step.key} className="space-y-1.5">
                          <div
                            className={cn(
                              "h-1.5 w-full rounded-full transition-colors",
                              completed ? "bg-chocolate" : "bg-ivory"
                            )}
                          />
                          <div className="flex items-center gap-1 text-[11px]">
                            <CheckCircle2
                              className={cn(
                                "h-3 w-3 shrink-0",
                                completed ? "text-chocolate" : "text-taupe"
                              )}
                            />
                            <span
                              className={cn(
                                "truncate",
                                completed
                                  ? "font-medium text-foreground"
                                  : "text-muted"
                              )}
                            >
                              {step.label}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Row 3: Order History */}
      <section className="rounded-[12px] bg-ivory p-6 sm:p-7">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-chocolate">
              <Package className="h-4 w-4" strokeWidth={1.7} />
            </span>
            <div>
              <h2 className="font-serif text-2xl text-foreground leading-none">
                Order History
              </h2>
              <p className="mt-1 text-[11px] text-muted">
                Review all your past Zavia Casa purchases
              </p>
            </div>
          </div>

          {orderList.length > 0 && (
            <span className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-chocolate">
              {orderList.length} {orderList.length === 1 ? "order" : "orders"}
            </span>
          )}
        </div>

        {orderList.length === 0 ? (
          <div className="rounded-[8px] bg-white p-8 sm:p-10 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ivory text-chocolate">
              <ShoppingBag className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <p className="font-serif text-xl text-foreground">
              No orders placed yet
            </p>
            <p className="text-xs text-muted max-w-xs mx-auto">
              When you place an order, you can track its shipping status and
              view full details right here.
            </p>
            <div className="pt-2">
              <Link
                href="/shop"
                className="inline-flex items-center gap-2 rounded-[6px] bg-chocolate px-5 py-2.5 text-xs font-medium text-cream-light hover:bg-espresso transition-colors"
              >
                <span>Explore the Collection</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <ul className="space-y-3">
            {orderList.map((order) => (
              <li
                key={order.id}
                className="rounded-[8px] bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-shadow hover:shadow-sm"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="text-sm font-medium text-foreground hover:text-chocolate underline underline-offset-4"
                    >
                      Order #{order.order_number}
                    </Link>
                    <span className="rounded-full bg-ivory px-2.5 py-0.5 text-[11px] font-medium capitalize text-chocolate">
                      {order.order_status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-xs text-muted">
                    {new Date(order.created_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                    {order.courier_name ? ` • ${order.courier_name}` : ""}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4">
                  <span className="text-sm font-semibold text-foreground">
                    {formatMoney(order.total_paise, "INR")}
                  </span>
                  <Link
                    href={`/account/orders/${order.id}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-chocolate hover:text-espresso"
                  >
                    <span>View</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-20 lg:pb-12">
      <Suspense fallback={<AccountSkeleton />}>
        <AccountContent />
      </Suspense>
    </div>
  );
}
