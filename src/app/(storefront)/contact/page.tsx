import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactForm } from "@/components/storefront/ContactForm";
import { getContactPageConfig, getShippingConfig } from "@/lib/catalog";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Contact & Help Center",
  description:
    "Get in touch with Zavia Casa customer care, shipping info, and returns.",
};

async function ContactContent() {
  const [contact, shippingConfig] = await Promise.all([
    getContactPageConfig(),
    getShippingConfig(),
  ]);

  return (
    <>
      <div className="border-b border-border pb-6">
        {contact?.eyebrow && (
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
            {contact.eyebrow}
          </p>
        )}
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-normal text-foreground">
          {contact?.headline || "Contact & Help Center"}
        </h1>
        {contact?.subtitle && (
          <p className="mt-2 max-w-xl text-sm text-muted">{contact.subtitle}</p>
        )}
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        <div className="lg:col-span-7 rounded-[8px] border border-border bg-cream-light p-6 sm:p-8">
          <h2 className="font-serif text-2xl text-foreground mb-5">
            Send us a message
          </h2>
          <ContactForm />
        </div>

        <div className="lg:col-span-5 space-y-4">
          {shippingConfig && (
            <div
              id="shipping"
              className="rounded-[8px] border border-border bg-cream-light p-5"
            >
              <h3 className="font-serif text-xl text-foreground">
                Shipping Info
              </h3>
              <p className="mt-1.5 text-sm text-muted">
                Complimentary standard shipping on orders over{" "}
                {formatMoney(shippingConfig.freeShippingThresholdPaise, "INR")}.
                Standard shipping fee is{" "}
                {formatMoney(shippingConfig.standardShippingPaise, "INR")}.
              </p>
            </div>
          )}

          {(contact?.cards ?? []).map((card) => (
            <div
              key={card.id}
              id={card.id}
              className="rounded-[8px] border border-border bg-cream-light p-5"
            >
              <h3 className="font-serif text-xl text-foreground">
                {card.title}
              </h3>
              <p className="mt-1.5 text-sm text-muted">{card.body}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <Suspense
        fallback={
          <div className="py-12 text-sm text-muted">Loading help center...</div>
        }
      >
        <ContactContent />
      </Suspense>
    </div>
  );
}
