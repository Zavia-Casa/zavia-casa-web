import type { Metadata } from "next";
import { Suspense } from "react";
import {
  ArrowRight,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Truck,
} from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbListSchema } from "@/lib/schema";
import { buildPageMetadata } from "@/lib/seo";
import { ContactForm } from "@/components/storefront/ContactForm";
import { ContentSkeleton } from "@/components/ui/Skeleton";
import {
  getContactPageConfig,
  getFooterConfig,
  getShippingConfig,
} from "@/lib/catalog";
import { formatMoney } from "@/lib/utils";
import {
  buildWhatsAppOrderUrl,
  formatWhatsAppDisplay,
} from "@/lib/whatsapp";
import { getWhatsAppConfig } from "@/lib/whatsapp-server";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact Us",
  description:
    "Get in touch with Zavia Casa for product inquiries, shipping information, and direct WhatsApp customer support.",
  path: "/contact",
});

async function ContactContent() {
  const [contact, shippingConfig, footerConfig, whatsappConfig] =
    await Promise.all([
      getContactPageConfig(),
      getShippingConfig(),
      getFooterConfig(),
      getWhatsAppConfig(),
    ]);

  const business = footerConfig?.businessDetails;
  const whatsappUrl = whatsappConfig?.number
    ? buildWhatsAppOrderUrl(
        whatsappConfig.number,
        "Hi Zavia Casa, I need help with an enquiry."
      )
    : null;

  return (
    <>
      <div className="pb-6">
        {contact?.eyebrow && (
          <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
            {contact.eyebrow}
          </p>
        )}
        <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-normal text-foreground">
          {contact?.headline || "Contact Us"}
        </h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          We are here to help with product inquiries, shipping details, and
          direct customer support.
        </p>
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

        {/* Right: Shipping, Company Mail, WhatsApp & Address */}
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

          {/* Company Email & Phone */}
          {(business?.email || business?.phone || business?.hours) && (
            <div className="rounded-[12px] bg-ivory p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-chocolate">
                  <Mail className="h-4 w-4" strokeWidth={1.7} />
                </span>
                <h3 className="font-serif text-xl text-foreground">
                  Direct Contact
                </h3>
              </div>
              <div className="space-y-2 text-sm text-muted">
                {business.email && (
                  <a
                    href={`mailto:${business.email}`}
                    className="flex items-center gap-2.5 text-foreground hover:text-chocolate transition-colors break-all"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0 text-chocolate" />
                    <span className="underline underline-offset-4">
                      {business.email}
                    </span>
                  </a>
                )}
                {business.phone && (
                  <a
                    href={`tel:${business.phone.replace(/[^\d+]/g, "")}`}
                    className="flex items-center gap-2.5 text-foreground hover:text-chocolate transition-colors"
                  >
                    <Phone className="h-3.5 w-3.5 shrink-0 text-chocolate" />
                    <span>{business.phone}</span>
                  </a>
                )}
                {business.hours && (
                  <p className="flex items-center gap-2.5 text-xs text-muted pt-0.5">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-chocolate" />
                    <span>{business.hours}</span>
                  </p>
                )}
              </div>
            </div>
          )}

          {/* WhatsApp Direct Redirection */}
          {whatsappUrl && whatsappConfig && (
            <div className="rounded-[12px] bg-ivory p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#25D366]/15 text-[#128C7E]">
                  <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
                </span>
                <h3 className="font-serif text-xl text-foreground">
                  WhatsApp Direct Help
                </h3>
              </div>
              <p className="text-sm leading-relaxed text-muted">
                Chat with us directly on WhatsApp (
                <span className="text-foreground font-medium">
                  {formatWhatsAppDisplay(whatsappConfig.number)}
                </span>
                ) for quick order or product assistance.
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-[6px] bg-chocolate px-4 py-2 text-xs font-medium text-cream-light hover:bg-espresso transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>Chat on WhatsApp</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          )}

          {/* Store Address & Location */}
          {business?.address && (
            <div className="rounded-[12px] bg-ivory p-5 sm:p-6 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-chocolate">
                  <MapPin className="h-4 w-4" strokeWidth={1.7} />
                </span>
                <h3 className="font-serif text-xl text-foreground">
                  Store Address
                </h3>
              </div>
              <p className="text-sm leading-relaxed text-muted whitespace-pre-line">
                {business.address}
              </p>
              {business.mapUrl && (
                <div className="pt-1">
                  <a
                    href={business.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-chocolate hover:text-espresso underline underline-offset-4"
                  >
                    <span>View on Google Maps</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 pt-6 pb-8 sm:py-12">
      <JsonLd
        data={buildBreadcrumbListSchema([
          { name: "Home", path: "/" },
          { name: "Contact Us", path: "/contact" },
        ])}
      />
      <Suspense fallback={<ContentSkeleton label="Loading contact page" />}>
        <ContactContent />
      </Suspense>
    </div>
  );
}
