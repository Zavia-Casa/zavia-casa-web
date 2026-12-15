"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, Mail, MapPin, Phone } from "lucide-react";
import { FooterCartButton } from "@/components/storefront/FooterCartButton";
import { cn } from "@/lib/utils";

export interface FooterDisplayItem {
  label: string;
  href?: string;
  external?: boolean;
  action?: "open-cart";
  isAddress?: boolean;
}

export interface FooterIconLink {
  label: string;
  title: string;
  href: string;
  icon: "phone" | "mail" | "instagram" | "map";
  external?: boolean;
}

export interface FooterDisplayColumn {
  title: string;
  items: ReadonlyArray<FooterDisplayItem>;
  iconLinks?: ReadonlyArray<FooterIconLink>;
}

interface FooterMobileAccordionProps {
  columns: ReadonlyArray<FooterDisplayColumn>;
}

export function FooterIconGlyph({
  icon,
}: {
  icon: FooterIconLink["icon"];
}) {
  if (icon === "phone") {
    return <Phone className="h-[15px] w-[15px]" strokeWidth={1.75} />;
  }
  if (icon === "mail") {
    return <Mail className="h-[15px] w-[15px]" strokeWidth={1.75} />;
  }
  if (icon === "map") {
    return <MapPin className="h-[15px] w-[15px]" strokeWidth={1.75} />;
  }
  return (
    <svg
      className="h-[15px] w-[15px]"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export function FooterMobileAccordion({ columns }: FooterMobileAccordionProps) {
  const [openTitle, setOpenTitle] = useState<string | null>(null);

  function toggleSection(title: string) {
    setOpenTitle((prev) => (prev === title ? null : title));
  }

  return (
    <div className="sm:hidden flex flex-col">
      <div className="h-px bg-taupe/40" />
      {columns.map((col, idx) => {
        const isOpen = openTitle === col.title;
        const panelId = `footer-accordion-${col.title.toLowerCase().replace(/\s+/g, "-")}`;

        return (
          <div key={col.title}>
            <button
              type="button"
              onClick={() => toggleSection(col.title)}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="flex w-full items-center justify-between py-3.5 text-left text-[15px] font-bold tracking-wide text-foreground hover:text-chocolate transition-colors"
            >
              <span>{col.title}</span>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-muted transition-transform duration-200",
                  isOpen && "rotate-180 text-chocolate"
                )}
                strokeWidth={1.6}
              />
            </button>

            <div
              id={panelId}
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-250 ease-out",
                isOpen
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                <div className="pb-3.5 pt-0.5 space-y-2.5">
                  <ul className="space-y-1.5">
                    {col.items.map((item, itemIdx) => (
                      <li key={`${item.label}-${itemIdx}`}>
                        {item.action === "open-cart" ? (
                          <FooterCartButton
                            label={item.label}
                            tabIndex={isOpen ? undefined : -1}
                            className="block w-full text-left py-1 text-[13px] text-muted hover:text-chocolate transition-colors cursor-pointer"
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
                              tabIndex={isOpen ? undefined : -1}
                              className={cn(
                                "py-1 text-[13px] text-muted hover:text-chocolate transition-colors break-words",
                                item.isAddress
                                  ? "flex items-start gap-2 whitespace-pre-line"
                                  : "block"
                              )}
                            >
                              {item.isAddress && (
                                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-chocolate" />
                              )}
                              <span>{item.label}</span>
                            </a>
                          ) : (
                            <Link
                              href={item.href}
                              tabIndex={isOpen ? undefined : -1}
                              className="block py-1 text-[13px] text-muted hover:text-chocolate transition-colors"
                            >
                              {item.label}
                            </Link>
                          )
                        ) : (
                          <p
                            className={cn(
                              "py-1 text-[13px] text-muted whitespace-pre-line break-words",
                              item.isAddress && "flex items-start gap-2"
                            )}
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
                    <div className="flex items-center gap-2.5 pt-1">
                      {col.iconLinks.map((iconLink) => (
                        <a
                          key={iconLink.label}
                          href={iconLink.href}
                          aria-label={iconLink.label}
                          title={iconLink.title}
                          tabIndex={isOpen ? undefined : -1}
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
            </div>

            {idx < columns.length - 1 && <div className="h-px bg-taupe/40" />}
          </div>
        );
      })}
    </div>
  );
}
