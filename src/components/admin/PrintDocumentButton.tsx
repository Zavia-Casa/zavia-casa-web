"use client";

import { Printer } from "lucide-react";

export function PrintDocumentButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-5 py-2.5 text-xs font-medium text-cream-light hover:bg-espresso"
    >
      <Printer className="h-4 w-4" />
      <span>Print / Save as PDF</span>
    </button>
  );
}
