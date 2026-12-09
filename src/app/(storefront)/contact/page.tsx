import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  HelpCircle,
  Mail,
  PackageCheck,
  RotateCcw,
  Truck,
} from "lucide-react";
import { ContactForm } from "@/components/storefront/ContactForm";
import { ContentSkeleton } from "@/components/ui/Skeleton";
import { getContactPageConfig, getShippingConfig } from "@/lib/catalog";
import { formatMoney } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Contact & Help Center",
  description:
    "Get in touch with Zavia Casa customer care, shipping info, and returns.",
};

function getHelpCardIcon(id: string) {
  const lower = id.toLowerCase();
  if (lower.includes("track")) return PackageCheck;
  if (lower.includes("return")) return RotateCcw;
  return HelpCircle;
}

async function ContactContent() {
  const [contact, shippingConfig] = await Promise.all([
    getContactPageConfig(),
    getShippingConfig(),
  ]);

  return (
    <>
      <div className="pb-6">
        {contact?.eyebrow && (
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
            {contact.eyebrow}
          </p>
        )}
        <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-normal text-foreground">
          {contact?.headline || "Contact & Help Center"}
        </h1>
        {contact?.subtitle && (
          <p className="mt-2 max-w-xl text-sm text-muted">{contact.subtitle}</p>
        )}
        <div className="mt-5 h-px w-full bg-sand" />
      </div>

      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-10 items-start">
        {/* Left: Contact Form Card */}
        <div className="lg:col-span-7 rounded-[12px] bg-ivory p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-chocolate">
              <Mail className="h-4 w-4" strokeWidth={1.7} />
            </span>
            <div>
              <h2 className="font-serif text-2xl text-foreground leading-none">
                Send us a message
              </h2>
              <p className="mt-1 text-xs text-muted">
                Our customer care team typically responds within 24 hours
              </p>
            </div>
          </div>

          <ContactForm />
        </div>

        {/* Right: Help & Policy Cards */}
        <div className="lg:col-span-5 space-y-4">
          {shippingConfig && (
            <div
              id="shipping"
              className="rounded-[12px] bg-ivory p-5 sm:p-6 space-y-2.5"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-chocolate">
                  <Truck className="h-4 w-4" strokeWidth={1.7} />
                </span>
                <h3 className="font-serif text-xl text-foreground">
                  Shipping Info
                </h3>
              </div>
              <p className="text-sm leading-relaxed text-muted">
                {shippingConfig.freeShippingThresholdPaise > 0 ? (
                  <>
                    Complimentary standard shipping on orders over{" "}
                    <strong className="font-medium text-foreground">
                      {formatMoney(
                        shippingConfig.freeShippingThresholdPaise,
                        "INR"
                      )}
                    </strong>
                    . Standard shipping fee is{" "}
                    <strong className="font-medium text-foreground">
                      {formatMoney(shippingConfig.standardShippingPaise, "INR")}
                    </strong>
                    .
                  </>
                ) : (
                  "Complimentary standard shipping on all orders."
                )}
              </p>
            </div>
          )}

          {(contact?.cards ?? []).map((card) => {
            const Icon = getHelpCardIcon(card.id);
            const isTrackCard = card.id.toLowerCase().includes("track");

            return (
              <div
                key={card.id}
                id={card.id}
                className="rounded-[12px] bg-ivory p-5 sm:p-6 space-y-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-chocolate">
                    <Icon className="h-4 w-4" strokeWidth={1.7} />
                  </span>
                  <h3 className="font-serif text-xl text-foreground">
                    {card.title}
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-muted">{card.body}</p>
                {isTrackCard && (
                  <div className="pt-1">
                    <Link
                      href="/orders/track"
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-chocolate hover:text-espresso underline underline-offset-4"
                    >
                      <span>Go to Order Tracking</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 pt-6 pb-8 sm:py-12">
      <Suspense fallback={<ContentSkeleton label="Loading help center" />}>
        <ContactContent />
      </Suspense>
    </div>
  );
}
