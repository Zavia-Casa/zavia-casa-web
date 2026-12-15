"use client";

import { useCart } from "@/components/storefront/CartProvider";

export function FooterCartButton({
  label,
  className,
  tabIndex,
}: {
  label: string;
  className?: string;
  tabIndex?: number;
}) {
  const { openDrawer } = useCart();

  return (
    <button
      type="button"
      onClick={openDrawer}
      tabIndex={tabIndex}
      className={className}
    >
      {label}
    </button>
  );
}
