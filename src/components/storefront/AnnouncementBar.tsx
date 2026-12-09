import Link from "next/link";
import {
  getAnnouncementBarConfig,
  getShippingConfig,
} from "@/lib/catalog";
import { formatMoney } from "@/lib/utils";

export async function AnnouncementBar() {
  const [config, shippingConfig] = await Promise.all([
    getAnnouncementBarConfig(),
    getShippingConfig(),
  ]);

  const shippingMessage = shippingConfig
    ? shippingConfig.freeShippingThresholdPaise > 0
      ? `Free Shipping on Orders Over ${formatMoney(
          shippingConfig.freeShippingThresholdPaise,
          "INR"
        )}`
      : "Free Shipping on All Orders"
    : null;

  const links = config?.links ?? [];

  if (!shippingMessage && links.length === 0) {
    return null;
  }

  return (
    <div className="w-full bg-espresso text-cream-light/90">
      <div className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 h-8 sm:h-9 flex items-center justify-center lg:justify-between text-[11px] sm:text-xs">
        {/* Left spacer on desktop so center text stays centered */}
        <div className="hidden lg:block w-36" aria-hidden="true" />

        {/* Center live shipping notice */}
        {shippingMessage && (
          <p className="flex items-center gap-2.5 sm:gap-3.5 text-center truncate font-normal tracking-wide">
            <span>{shippingMessage}</span>
          </p>
        )}

        {/* Right utility links (desktop only) */}
        <div className="hidden lg:flex items-center gap-5 w-36 justify-end text-cream-light/75">
          {links.map((link) => (
            <Link
              key={`${link.label}-${link.href}`}
              href={link.href}
              className="hover:text-cream-light transition-colors whitespace-nowrap"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
