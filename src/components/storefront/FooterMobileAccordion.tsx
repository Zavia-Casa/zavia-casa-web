"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FooterColumn {
  title: string;
  links: ReadonlyArray<{ label: string; href: string }>;
}

interface FooterMobileAccordionProps {
  columns: ReadonlyArray<FooterColumn>;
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
              className="flex w-full items-center justify-between py-3.5 text-left text-[13.5px] font-semibold tracking-wide text-foreground hover:text-chocolate transition-colors"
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
                <ul className="pb-3.5 pt-0.5 space-y-1.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        tabIndex={isOpen ? undefined : -1}
                        className="block py-1 text-[13px] text-muted hover:text-chocolate transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {idx < columns.length - 1 && <div className="h-px bg-taupe/40" />}
          </div>
        );
      })}
    </div>
  );
}
