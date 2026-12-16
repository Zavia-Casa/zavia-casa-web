import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbListSchema } from "@/lib/schema";
import { buildPageMetadata } from "@/lib/seo";
import {
  ArrowRight,
  Cookie,
  Database,
  Lock,
  MessageCircle,
  ShieldCheck,
  UserCheck,
} from "lucide-react";

export const metadata: Metadata = buildPageMetadata({
  title: "Privacy Policy",
  description:
    "Read how Zavia Casa collects, uses, and protects your personal information when you shop with us.",
  path: "/privacy-policy",
});

const POLICY_SECTIONS = [
  {
    id: "information-we-collect",
    number: "01",
    title: "Information We Collect",
    icon: Database,
    intro:
      "When you browse Zavia Casa, place an order, or reach out to our team, we collect only the details needed to serve you smoothly:",
    points: [
      "Contact details such as your full name, email address, and phone or WhatsApp number.",
      "Delivery details including your shipping address, landmark, city, state, and postal code.",
      "Order and inquiry history, including selected products, sizes, colors, and support messages.",
    ],
  },
  {
    id: "how-we-use-data",
    number: "02",
    title: "How We Use Your Information",
    icon: UserCheck,
    intro:
      "Your personal information is used strictly to deliver a reliable shopping experience:",
    points: [
      "To process, confirm, and dispatch your orders and share delivery updates.",
      "To respond to product inquiries, sizing questions, and customer care requests.",
      "To maintain your account, saved addresses, and order history when you sign in.",
    ],
    note: "We never sell, rent, or trade your personal information to third-party marketers.",
  },
  {
    id: "whatsapp-and-orders",
    number: "03",
    title: "WhatsApp & Order Assistance",
    icon: MessageCircle,
    intro:
      "If you choose to place an order or request direct help via WhatsApp, your order summary and contact details are shared directly with our official store WhatsApp channel solely to confirm availability, payment, and delivery.",
    points: [],
  },
  {
    id: "cookies-and-storage",
    number: "04",
    title: "Cookies & Shopping Cart Storage",
    icon: Cookie,
    intro:
      "We use essential cookies and browser storage so key storefront features work reliably:",
    points: [
      "Preserving the items in your shopping cart as you browse between pages.",
      "Keeping your account session secure when you sign in.",
      "Remembering basic storefront preferences for a smoother visit.",
    ],
  },
  {
    id: "data-security",
    number: "05",
    title: "Data Security & Retention",
    icon: Lock,
    intro:
      "We safeguard your details using encrypted HTTPS connections and access-controlled storage. We retain order and contact records only for as long as needed to fulfill your purchases, provide after-sales support, and meet applicable legal obligations.",
    points: [],
  },
  {
    id: "your-rights",
    number: "06",
    title: "Your Rights & Requests",
    icon: ShieldCheck,
    intro:
      "You are always in control of your personal details. At any time, you may contact us to:",
    points: [
      "Request a summary of the personal details associated with your orders or account.",
      "Ask us to correct inaccurate contact or delivery information.",
      "Request deletion of your account or personal inquiry records where permitted by law.",
    ],
  },
] as const;

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <JsonLd
        data={buildBreadcrumbListSchema([
          { name: "Home", path: "/" },
          { name: "Privacy Policy", path: "/privacy-policy" },
        ])}
      />
      {/* Page Header */}
      <div className="pb-6">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Customer Policy
        </p>
        <h1 className="mt-1.5 font-serif text-3xl sm:text-4xl font-normal text-foreground">
          Privacy Policy
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
          At Zavia Casa, we respect your privacy and handle your personal
          details with care, transparency, and discretion.
        </p>
        <div className="mt-5 h-px w-full bg-sand" />
      </div>

      {/* Policy Cards Grid */}
      <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
        {POLICY_SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <section
              key={section.id}
              id={section.id}
              className="flex flex-col rounded-[12px] bg-ivory p-6 sm:p-7 space-y-3"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-chocolate">
                  <Icon className="h-4 w-4" strokeWidth={1.7} />
                </span>
                <div>
                  <p className="text-[10.5px] uppercase tracking-[0.18em] text-muted">
                    Section {section.number}
                  </p>
                  <h2 className="font-serif text-xl text-foreground leading-snug">
                    {section.title}
                  </h2>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-muted">
                {section.intro}
              </p>

              {section.points.length > 0 && (
                <ul className="space-y-2 pt-1 text-sm leading-relaxed text-muted">
                  {section.points.map((point) => (
                    <li key={point} className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-chocolate/60" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              )}

              {"note" in section && section.note && (
                <p className="mt-auto rounded-[8px] bg-white/80 px-4 py-2.5 text-xs font-medium text-foreground">
                  {section.note}
                </p>
              )}
            </section>
          );
        })}
      </div>

      {/* Bottom Contact Link */}
      <div className="mt-6 rounded-[12px] bg-ivory px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <p className="text-sm text-muted">
          Have questions about your privacy or want to update your details?
        </p>
        <Link
          href="/contact"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-chocolate hover:text-espresso underline underline-offset-4 shrink-0"
        >
          <span>Contact Customer Care</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
