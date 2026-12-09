"use client";

import Image from "next/image";
import Link from "next/link";
import { X, Minus, Plus, Trash2, ShoppingBag, MessageCircle } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { usePresence, useScrollLock } from "@/hooks/usePresence";
import { formatMoney } from "@/lib/utils";

export function CartDrawer() {
  const {
    items,
    subtotalPaise,
    shippingConfig,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();
  const { rendered, state } = usePresence(isDrawerOpen);
  useScrollLock(isDrawerOpen);

  if (!rendered) return null;

  const remainingForFreeShipping = shippingConfig
    ? Math.max(0, shippingConfig.freeShippingThresholdPaise - subtotalPaise)
    : null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" data-state={state}>
      <div
        data-state={state}
        className="zc-overlay fixed inset-0 bg-espresso/40 backdrop-blur-[1px]"
        onClick={closeDrawer}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping bag"
        data-state={state}
        className="zc-drawer-right relative z-10 w-full max-w-md h-full bg-cream-light shadow-2xl flex flex-col"
      >
        {/* Header */}
        <div className="px-5 h-16 border-b border-border flex items-center justify-between">
          <h2 className="font-serif text-xl text-foreground">
            Shopping Bag ({items.reduce((s, i) => s + i.quantity, 0)})
          </h2>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close shopping bag"
            className="p-1.5 text-foreground hover:text-chocolate"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Free Shipping Notice */}
        {items.length > 0 && remainingForFreeShipping !== null && (
          <div className="px-5 py-2.5 bg-ivory border-b border-border text-xs text-foreground/85 text-center">
            {remainingForFreeShipping === 0 ? (
              <span>You have unlocked complimentary standard shipping.</span>
            ) : (
              <span>
                Add{" "}
                <strong>{formatMoney(remainingForFreeShipping, "INR")}</strong>{" "}
                more for free shipping.
              </span>
            )}
          </div>
        )}

        {/* Items */}
        <div className="zc-stagger flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <ShoppingBag className="h-10 w-10 text-muted/60 mb-3" strokeWidth={1.3} />
              <p className="font-serif text-xl text-foreground">
                Your bag is empty
              </p>
              <p className="mt-1.5 text-xs text-muted max-w-xs">
                Explore our newest modest essentials, intimates, and neutral separates.
              </p>
              <Link
                href="/shop"
                onClick={closeDrawer}
                className="mt-5 rounded-[5px] bg-chocolate px-6 py-2.5 text-xs font-medium text-cream-light hover:bg-espresso transition-colors"
              >
                Continue Shopping
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-3.5 pb-4 border-b border-border/80"
              >
                <Link
                  href={`/products/${item.productSlug}`}
                  onClick={closeDrawer}
                  className="relative h-24 w-20 shrink-0 overflow-hidden rounded-[6px] border border-border bg-ivory"
                >
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      fill
                      sizes="80px"
                      className="object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[10px] text-muted">
                      No image
                    </div>
                  )}
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/products/${item.productSlug}`}
                        onClick={closeDrawer}
                        className="font-serif text-base leading-snug text-foreground hover:text-chocolate line-clamp-1"
                      >
                        {item.productName}
                      </Link>
                      <button
                        type="button"
                        onClick={() => void removeItem(item.variantId)}
                        aria-label={`Remove ${item.productName}`}
                        className="p-1 text-muted hover:text-chocolate shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {item.color} • Size {item.size}
                    </p>
                  </div>

                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-[5px] border border-border bg-background">
                      <button
                        type="button"
                        onClick={() =>
                          void updateQuantity(item.variantId, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="p-1.5 text-foreground hover:text-chocolate"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-2.5 text-xs font-medium text-foreground">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.stockQuantity}
                        onClick={() =>
                          void updateQuantity(item.variantId, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="p-1.5 text-foreground hover:text-chocolate disabled:opacity-40"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <span className="text-sm font-medium text-foreground">
                      {formatMoney(item.unitPricePaise * item.quantity, "INR")}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="border-t border-border bg-cream-light px-5 py-4 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Subtotal</span>
              <span className="font-medium text-foreground">
                {formatMoney(subtotalPaise, "INR")}
              </span>
            </div>
            <p className="text-[11px] text-muted">
              Final shipping and totals are verified at checkout.
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="text-center rounded-[5px] border border-border-strong py-2.5 text-xs font-medium text-foreground hover:border-chocolate transition-colors"
              >
                View Bag
              </Link>
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className="inline-flex items-center justify-center gap-1.5 rounded-[5px] bg-[#1B6B46] py-2.5 text-xs font-medium text-cream-light hover:bg-[#145335] transition-colors"
              >
                <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.8} />
                <span>WhatsApp Order</span>
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
