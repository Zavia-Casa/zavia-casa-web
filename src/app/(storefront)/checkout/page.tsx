import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckoutSkeleton } from "@/components/ui/Skeleton";
import { getAuthenticatedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CheckoutForm } from "@/components/storefront/CheckoutForm";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Zavia Casa order securely as a guest or registered customer.",
  robots: { index: false, follow: false },
};

async function CheckoutLoader() {
  await connection();
  const user = await getAuthenticatedUser();
  let fullName = "";
  let phone = "";

  if (user) {
    const supabase = await createClient();
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("id", user.id)
      .maybeSingle();

    fullName = profile?.full_name ?? "";
    phone = profile?.phone ?? "";
  }

  return (
    <CheckoutForm
      initialFullName={fullName}
      initialEmail={user?.email ?? ""}
      initialPhone={phone}
    />
  );
}

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="border-b border-border pb-6 mb-8">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Secure Checkout
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-normal text-foreground">
          Shipping &amp; Order Review
        </h1>
      </div>

      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutLoader />
      </Suspense>
    </div>
  );
}
