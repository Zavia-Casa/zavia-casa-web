import Link from "next/link";
import { MapPin } from "lucide-react";
import { BrandLogo } from "@/components/storefront/BrandLogo";
import { FooterCartButton } from "@/components/storefront/FooterCartButton";
import {
  FooterIconGlyph,
  FooterMobileAccordion,
  type FooterDisplayColumn,
  type FooterDisplayItem,
  type FooterIconLink,
} from "@/components/storefront/FooterMobileAccordion";
import { getFooterConfig } from "@/lib/catalog";
import { buildWhatsAppOrderUrl } from "@/lib/whatsapp";
import { getWhatsAppConfig } from "@/lib/whatsapp-server";

export async function Footer() {
  const [footerConfig, whatsappConfig] = await Promise.all([
    getFooterConfig(),
    getWhatsAppConfig(),
  ]);

  const whatsappHelpHref = whatsappConfig?.number
    ? buildWhatsAppOrderUrl(
        whatsappConfig.number,
        "Hi Zavia Casa, I need help with an enquiry."
      )
    : "/contact";

  const business = footerConfig?.businessDetails;
  const social = footerConfig?.socialLinks;

  const contactLocationItems: FooterDisplayItem[] = [];
  const contactIconLinks: FooterIconLink[] = [];

  if (business?.address) {
    contactLocationItems.push({
      label: business.address,
      href: business.mapUrl || undefined,
      external: Boolean(business.mapUrl),
      isAddress: true,
    });
  }
  if (business?.hours) {
    contactLocationItems.push({ label: business.hours });
  }

  if (business?.phone) {
    contactIconLinks.push({
      label: `Call ${business.phone}`,
      title: business.phone,
      href: `tel:${business.phone.replace(/[^\d+]/g, "")}`,
      icon: "phone",
    });
  }
  if (business?.email) {
    contactIconLinks.push({
      label: `Email ${business.email}`,
      title: business.email,
      href: `mailto:${business.email}`,
      icon: "mail",
    });
  }
  if (business?.mapUrl) {
    contactIconLinks.push({
      label: "View on Google Maps",
      title: "Open location in Google Maps",
      href: business.mapUrl,
      icon: "map",
      external: true,
    });
  }
  if (social?.instagram) {
    contactIconLinks.push({
      label: "Instagram",
      title: "Follow us on Instagram",
      href: social.instagram,
      icon: "instagram",
      external: true,
    });
  }

  if (contactLocationItems.length === 0 && contactIconLinks.length === 0) {
    contactLocationItems.push({
      label: "Reach us anytime via Contact Us or WhatsApp Direct Help.",
    });
  }

  const columns: FooterDisplayColumn[] = [
    {
      title: "Quick Links",
      items: [
        { label: "About Us", href: "/about" },
        { label: "Shop", href: "/shop" },
        { label: "My Shopping Cart", action: "open-cart" },
      ],
    },
    {
      title: "Customer Policy",
      items: [
        { label: "Privacy Policy", href: "/privacy-policy" },
        { label: "Contact Us", href: "/contact" },
        {
          label: "WhatsApp Direct Help",
          href: whatsappHelpHref,
          external: whatsappHelpHref.startsWith("http"),
        },
      ],
    },
    {
      title: "Contact & Location",
      items: contactLocationItems,
      iconLinks: contactIconLinks,
    },
  ];

  return (
    <footer className="bg-ivory text-foreground">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 pt-10 pb-6 sm:pt-12 sm:pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-5 sm:pb-10 border-b border-border">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo size="lg" />
            {footerConfig?.tagline && (
              <p className="text-[13px] leading-relaxed text-muted max-w-xs">
                {footerConfig.tagline}
              </p>
            )}
          </div>

          {/* Navigation & Contact Columns */}
          <div className="lg:col-span-8">
            <FooterMobileAccordion columns={columns} />

            <div className="hidden sm:grid sm:grid-cols-3 gap-8">
              {columns.map((col) => (
                <div key={col.title}>
                  <h3 className="text-[15px] font-bold text-foreground mb-3.5 tracking-wide">
                    {col.title}
                  </h3>
                  <div className="space-y-3">
                    <ul className="space-y-2">
                      {col.items.map((item, idx) => (
                        <li key={`${item.label}-${idx}`}>
                          {item.action === "open-cart" ? (
                            <FooterCartButton
                              label={item.label}
                              className="text-[12.5px] text-muted hover:text-chocolate transition-colors cursor-pointer"
                            />
                          ) : item.href ? (
                            item.external ? (
                              <a
                                href={item.href}
                                target={
                                  item.href.startsWith("http")
                                    ? "_blank"
                                    : undefined
                                }
                                rel={
                                  item.href.startsWith("http")
                                    ? "noopener noreferrer"
                                    : undefined
                                }
                                className={
                                  item.isAddress
                                    ? "inline-flex items-start gap-2 text-[12.5px] leading-relaxed text-muted hover:text-chocolate transition-colors whitespace-pre-line break-words"
                                    : "text-[12.5px] text-muted hover:text-chocolate transition-colors break-words"
                                }
                              >
                                {item.isAddress && (
                                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-chocolate" />
                                )}
                                <span>{item.label}</span>
                              </a>
                            ) : (
                              <Link
                                href={item.href}
                                className="text-[12.5px] text-muted hover:text-chocolate transition-colors"
                              >
                                {item.label}
                              </Link>
                            )
                          ) : (
                            <p
                              className={
                                item.isAddress
                                  ? "flex items-start gap-2 text-[12.5px] leading-relaxed text-muted whitespace-pre-line break-words"
                                  : "text-[12.5px] leading-relaxed text-muted whitespace-pre-line break-words"
                              }
                            >
                              {item.isAddress && (
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-chocolate" />
                              )}
                              <span>{item.label}</span>
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>

                    {col.iconLinks && col.iconLinks.length > 0 && (
                      <div className="flex items-center gap-2.5 pt-0.5">
                        {col.iconLinks.map((iconLink) => (
                          <a
                            key={iconLink.label}
                            href={iconLink.href}
                            aria-label={iconLink.label}
                            title={iconLink.title}
                            target={iconLink.external ? "_blank" : undefined}
                            rel={
                              iconLink.external
                                ? "noopener noreferrer"
                                : undefined
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border-strong/60 bg-white/70 text-foreground/80 hover:border-chocolate hover:text-chocolate hover:bg-white transition-colors"
                          >
                            <FooterIconGlyph icon={iconLink.icon} />
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Copyright */}
        <div className="pt-4 sm:pt-6 flex items-center justify-center text-center text-xs text-muted">
          <p>{footerConfig?.copyright || "© Zavia Casa. All Rights Reserved."}</p>
        </div>
      </div>
    </footer>
  );
}
