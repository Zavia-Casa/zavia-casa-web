import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ContentSkeleton } from "@/components/ui/Skeleton";
import { getAuthenticatedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatMoney } from "@/lib/utils";
import { ProfileForm, SignOutButton } from "@/components/storefront/AuthForms";

export const metadata: Metadata = {
  title: "My Account",
  description: "Manage your Zavia Casa profile and view your order history.",
  robots: { index: false, follow: false },
};

async function AccountContent() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const supabase = await createClient();

  const [{ data: profile }, { data: orders }] = await Promise.all([
    supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("orders")
      .select(
        "id, order_number, total_paise, order_status, payment_status, courier_name, tracking_id, created_at"
      )
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
            Customer Account
          </p>
          <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-normal text-foreground">
            Welcome{profile?.full_name ? `, ${profile.full_name}` : ""}
          </h1>
          <p className="mt-1 text-xs text-muted">{user.email}</p>
        </div>
        <SignOutButton />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Profile */}
        <section className="lg:col-span-5 rounded-[8px] border border-border bg-cream-light p-6">
          <h2 className="font-serif text-2xl text-foreground mb-4">
            Profile Details
          </h2>
          <ProfileForm
            initialFullName={profile?.full_name ?? ""}
            initialPhone={profile?.phone ?? ""}
          />
        </section>

        {/* Order History */}
        <section className="lg:col-span-7 rounded-[8px] border border-border bg-cream-light p-6">
          <h2 className="font-serif text-2xl text-foreground mb-4">
            Order History
          </h2>
          {!orders || orders.length === 0 ? (
            <div className="rounded-[6px] border border-border bg-ivory/60 p-6 text-center">
              <p className="text-sm text-foreground">No orders placed yet.</p>
              <Link
                href="/shop"
                className="mt-3 inline-block rounded-[5px] bg-chocolate px-5 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors"
              >
                Explore the Collection
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {orders.map((order) => (
                <li
                  key={order.id}
                  className="py-3.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <Link
                      href={`/account/orders/${order.id}`}
                      className="font-medium text-chocolate underline underline-offset-4 hover:text-espresso"
                    >
                      Order #{order.order_number}
                    </Link>
                    <p className="text-xs text-muted mt-0.5">
                      {new Date(order.created_at).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}{" "}
                      • <span className="capitalize">{order.order_status.replace(/_/g, " ")}</span>
                      {order.courier_name ? ` • ${order.courier_name}` : ""}
                    </p>
                  </div>
                  <span className="font-medium text-foreground">
                    {formatMoney(order.total_paise, "INR")}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export default function AccountPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <Suspense
        fallback={
          <ContentSkeleton label="Loading account" />
        }
      >
        <AccountContent />
      </Suspense>
    </div>
  );
}
