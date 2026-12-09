import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckoutSkeleton } from "@/components/ui/Skeleton";
import { getAuthenticatedUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { UserAddressRecord } from "@/actions/addresses";
import { CheckoutForm } from "@/components/storefront/CheckoutForm";
import { formatWhatsAppDisplay } from "@/lib/whatsapp";
import { getWhatsAppConfig } from "@/lib/whatsapp-server";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Complete your Zavia Casa order securely as a guest or registered customer.",
  robots: { index: false, follow: false },
};

async function CheckoutLoader() {
  await connection();
  const [user, whatsappConfig] = await Promise.all([
    getAuthenticatedUser(),
    getWhatsAppConfig(),
  ]);
  let fullName = "";
  let phone = "";
  let savedAddresses: UserAddressRecord[] = [];

  if (user) {
    const supabase = await createClient();
    const [{ data: profile }, { data: addresses }] = await Promise.all([
      supabase
        .from("profiles")
        .select("full_name, phone")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("user_addresses")
        .select(
          "id, label, full_name, phone, address_line1, landmark, city, district, state, postal_code, is_default"
        )
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false }),
    ]);

    fullName = profile?.full_name ?? "";
    phone = profile?.phone ?? "";
    savedAddresses = addresses ?? [];
  }

  return (
    <CheckoutForm
      initialFullName={fullName}
      initialEmail={user?.email ?? ""}
      initialPhone={phone}
      savedAddresses={savedAddresses}
      whatsappEnabled={Boolean(whatsappConfig?.enabled)}
      whatsappNumberDisplay={
        whatsappConfig?.number ? formatWhatsAppDisplay(whatsappConfig.number) : ""
      }
      whatsappStoreNote={whatsappConfig?.storeNote ?? ""}
    />
  );
}

export default function CheckoutPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-20 lg:pb-12">
      <div className="pb-6 mb-7">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          WhatsApp Order Checkout
        </p>
        <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-normal text-foreground">
          Shipping &amp; WhatsApp Confirmation
        </h1>
        <div className="mt-5 h-px w-full bg-sand" />
      </div>

      <Suspense fallback={<CheckoutSkeleton />}>
        <CheckoutLoader />
      </Suspense>
    </div>
  );
}
