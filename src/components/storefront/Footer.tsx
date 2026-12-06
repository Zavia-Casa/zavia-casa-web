import Link from "next/link";
import { BrandLogo } from "@/components/storefront/BrandLogo";
import { FooterMobileAccordion } from "@/components/storefront/FooterMobileAccordion";
import {
  getActiveCategories,
  getFooterConfig,
  type FooterColumn,
} from "@/lib/catalog";

export async function Footer() {
  const [footerConfig, categories] = await Promise.all([
    getFooterConfig(),
    getActiveCategories(),
  ]);

  const shopLinks = [
    { label: "Shop All", href: "/shop" },
    { label: "Collections", href: "/collections" },
    ...categories.slice(0, 6).map((cat) => ({
      label: cat.name,
      href: `/shop?category=${cat.slug}`,
    })),
  ];

  const columns: FooterColumn[] = [
    { title: "Shop", links: shopLinks },
    ...(footerConfig?.columns ?? []),
  ];

  const social = footerConfig?.socialLinks;

  return (
    <footer className="bg-ivory text-foreground pb-20 lg:pb-0">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 pt-12 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-10 border-b border-border">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <BrandLogo size="lg" />
            {footerConfig?.tagline && (
              <p className="text-[13px] leading-relaxed text-muted max-w-xs">
                {footerConfig.tagline}
              </p>
            )}
            {/* Social Media Icons (only render configured URLs from database) */}
            {social &&
              (social.instagram ||
                social.facebook ||
                social.pinterest ||
                social.tiktok ||
                social.youtube) && (
                <div className="flex items-center gap-3.5 pt-1 text-foreground/80">
                  {social.instagram && (
                    <a
                      href={social.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Instagram"
                      className="hover:text-chocolate transition-colors"
                    >
                      <svg
                        className="h-[18px] w-[18px]"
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
                    </a>
                  )}
                  {social.facebook && (
                    <a
                      href={social.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Facebook"
                      className="hover:text-chocolate transition-colors"
                    >
                      <svg
                        className="h-[18px] w-[18px]"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M12 2a10 10 0 0 0-1.56 19.88v-7.03H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.77l-.44 2.85h-2.33v7.03A10 10 0 0 0 12 2Z" />
                      </svg>
                    </a>
                  )}
                  {social.pinterest && (
                    <a
                      href={social.pinterest}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Pinterest"
                      className="hover:text-chocolate transition-colors"
                    >
                      <svg
                        className="h-[18px] w-[18px]"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M12 2a10 10 0 0 0-3.65 19.31c-.05-.83-.09-2.1.02-3 .1-.82.66-2.81.66-2.81s-.17-.34-.17-.84c0-.79.46-1.38 1.03-1.38.48 0 .72.36.72.8 0 .49-.31 1.22-.47 1.9-.14.57.28 1.03.85 1.03 1.02 0 1.81-1.08 1.81-2.64 0-1.38-.99-2.34-2.41-2.34-1.64 0-2.6 1.23-2.6 2.5 0 .5.19 1.03.43 1.32.05.06.05.11.04.17-.04.18-.14.57-.16.65-.03.11-.09.13-.2.08-.75-.35-1.22-1.45-1.22-2.33 0-1.9 1.38-3.64 3.98-3.64 2.09 0 3.71 1.49 3.71 3.48 0 2.08-1.31 3.75-3.13 3.75-.61 0-1.19-.32-1.39-.7l-.38 1.44c-.14.53-.51 1.19-.76 1.6A10 10 0 1 0 12 2Z" />
                      </svg>
                    </a>
                  )}
                  {social.tiktok && (
                    <a
                      href={social.tiktok}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="TikTok"
                      className="hover:text-chocolate transition-colors"
                    >
                      <svg
                        className="h-[18px] w-[18px]"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M16.6 5.82s.51.5 0 0A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z" />
                      </svg>
                    </a>
                  )}
                  {social.youtube && (
                    <a
                      href={social.youtube}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="YouTube"
                      className="hover:text-chocolate transition-colors"
                    >
                      <svg
                        className="h-[18px] w-[18px]"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                      >
                        <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.46a2.75 2.75 0 0 0-1.94 1.95C1.96 8.91 1.96 12 1.96 12s0 3.09.46 4.81a2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95c.46-1.72.46-4.81.46-4.81s0-3.09-.46-4.81ZM9.98 15.02V8.98L15.22 12l-5.24 3.02Z" />
                      </svg>
                    </a>
                  )}
                </div>
              )}
          </div>

          {/* Navigation Columns */}
          <div className="lg:col-span-8">
            <FooterMobileAccordion columns={columns} />

            <div className="hidden sm:grid sm:grid-cols-4 gap-8">
              {columns.map((col) => (
                <div key={col.title}>
                  <h3 className="text-[13px] font-semibold text-foreground mb-3.5 tracking-wide">
                    {col.title}
                  </h3>
                  <ul className="space-y-2">
                    {col.links.map((link) => (
                      <li key={link.label}>
                        <Link
                          href={link.href}
                          className="text-[12.5px] text-muted hover:text-chocolate transition-colors"
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Payment Methods */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted">
          <p>{footerConfig?.copyright || "© Zavia Casa. All Rights Reserved."}</p>

          <div
            className="flex flex-wrap items-center justify-center gap-2.5"
            aria-label="Accepted payment methods"
          >
            <span className="px-2 py-1 rounded border border-border bg-white text-[10px] font-bold tracking-wider text-[#1A1F71]">
              VISA
            </span>
            <span
              className="px-2 py-1 rounded border border-border bg-white inline-flex items-center gap-0.5"
              aria-label="Mastercard"
            >
              <span className="h-2.5 w-2.5 rounded-full bg-[#EB001B] inline-block" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#F79E1B] -ml-1 inline-block opacity-90" />
            </span>
            <span className="px-2 py-1 rounded border border-border bg-white text-[10px] font-semibold text-[#003087]">
              UPI
            </span>
            <span className="px-2 py-1 rounded border border-border bg-white text-[10px] font-medium text-foreground">
              Razorpay
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
