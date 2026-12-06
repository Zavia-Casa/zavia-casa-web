import Link from "next/link";
import { getAnnouncementBarConfig } from "@/lib/catalog";

export async function AnnouncementBar() {
  const config = await getAnnouncementBarConfig();
  if (!config || (config.messages.length === 0 && config.links.length === 0)) {
    return null;
  }

  return (
    <div className="w-full bg-espresso text-cream-light/90">
      <div className="mx-auto max-w-[1320px] px-3 sm:px-6 lg:px-8 h-8 sm:h-9 flex items-center justify-center lg:justify-between text-[11px] sm:text-xs">
        {/* Left spacer on desktop so center text stays centered */}
        <div className="hidden lg:block w-36" aria-hidden="true" />

        {/* Center shipping & returns notice */}
        <p className="flex items-center gap-2.5 sm:gap-3.5 text-center truncate font-normal tracking-wide">
          {config.messages.map((message, idx) => (
            <span key={`${message}-${idx}`} className="inline-flex items-center gap-2.5 sm:gap-3.5">
              {idx > 0 && (
                <span className="text-taupe/60" aria-hidden="true">
                  |
                </span>
              )}
              <span>{message}</span>
            </span>
          ))}
        </p>

        {/* Right utility links (desktop only) */}
        <div className="hidden lg:flex items-center gap-5 w-36 justify-end text-cream-light/75">
          {config.links.map((link) => (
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
