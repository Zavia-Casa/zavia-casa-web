import type { Metadata } from "next";
import { ContactForm } from "@/components/storefront/ContactForm";

export const metadata: Metadata = {
  title: "Contact & Help Center",
  description: "Get in touch with Zavia Casa customer care, shipping info, and returns.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="border-b border-border pb-6">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Customer Care
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-normal text-foreground">
          Contact &amp; Help Center
        </h1>
        <p className="mt-2 max-w-xl text-sm text-muted">
          We are here to help with sizing guidance, order tracking, and returns.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        <div className="lg:col-span-7 rounded-[8px] border border-border bg-cream-light p-6 sm:p-8">
          <h2 className="font-serif text-2xl text-foreground mb-5">
            Send us a message
          </h2>
          <ContactForm />
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div id="track-order" className="rounded-[8px] border border-border bg-cream-light p-5">
            <h3 className="font-serif text-xl text-foreground">Track Order</h3>
            <p className="mt-1.5 text-sm text-muted">
              Order tracking links are emailed automatically once your parcel ships. Guest order lookup will be enabled in the checkout stage.
            </p>
          </div>
          <div id="shipping" className="rounded-[8px] border border-border bg-cream-light p-5">
            <h3 className="font-serif text-xl text-foreground">Shipping Info</h3>
            <p className="mt-1.5 text-sm text-muted">
              Complimentary standard shipping on all orders over ₹999. Orders dispatch within 1–2 business days.
            </p>
          </div>
          <div id="returns" className="rounded-[8px] border border-border bg-cream-light p-5">
            <h3 className="font-serif text-xl text-foreground">Returns &amp; Exchanges</h3>
            <p className="mt-1.5 text-sm text-muted">
              Easy 30-day returns on unworn items with original tags attached. Intimates must remain sealed for hygiene.
            </p>
          </div>
          <div id="faq" className="rounded-[8px] border border-border bg-cream-light p-5">
            <h3 id="size-guide" className="font-serif text-xl text-foreground">
              Size Guide &amp; Legal
            </h3>
            <p id="terms" className="mt-1.5 text-sm text-muted">
              Detailed garment measurements are listed on each product page. See our{" "}
              <span id="privacy">Privacy</span> and <span id="cookies">Cookie</span>{" "}
              policies for full terms.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
