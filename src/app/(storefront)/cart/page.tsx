"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2, ShoppingBag, ArrowRight, MessageCircle } from "lucide-react";
import { useCart } from "@/components/storefront/CartProvider";
import { CartSkeleton } from "@/components/ui/Skeleton";
import { formatMoney } from "@/lib/utils";

export default function CartPage() {
  const {
    items,
    subtotalPaise,
    shippingConfig,
    isLoading,
    updateQuantity,
    removeItem,
  } = useCart();

  const isFreeShipping = shippingConfig
    ? subtotalPaise >= shippingConfig.freeShippingThresholdPaise
    : false;
  const estimatedShipping =
    items.length === 0 || !shippingConfig
      ? 0
      : isFreeShipping
        ? 0
        : shippingConfig.standardShippingPaise;

  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="border-b border-border pb-6">
        <p className="text-[11px] uppercase tracking-[0.2em] text-muted">
          Zavia Casa
        </p>
        <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-normal text-foreground">
          Shopping Bag
        </h1>
      </div>

      {isLoading ? (
        <CartSkeleton />
      ) : items.length === 0 ? (
        <div className="my-10 rounded-[8px] border border-border bg-cream-light px-6 py-16 text-center">
          <ShoppingBag className="mx-auto h-10 w-10 text-muted/60 mb-3" strokeWidth={1.3} />
          <h2 className="font-serif text-2xl text-foreground">
            Your bag is currently empty
          </h2>
          <p className="mt-2 text-sm text-muted max-w-md mx-auto">
            Discover our warm-neutral essentials, modest silhouettes, and intimates.
          </p>
          <Link
            href="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-[5px] bg-chocolate px-6 py-2.5 text-sm font-medium text-cream-light hover:bg-espresso transition-colors"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-4 rounded-[8px] border border-border bg-cream-light p-4"
              >
                <Link
                  href={`/products/${item.productSlug}`}
                  className="relative h-28 w-24 shrink-0 overflow-hidden rounded-[6px] border border-border bg-ivory"
                >
                  {item.imageUrl ? (
                    <Image
                      src={item.imageUrl}
                      alt={item.productName}
                      fill
                      sizes="96px"
                      className="object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[10px] text-muted">
                      No image
                    </div>
                  )}
                </Link>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        href={`/products/${item.productSlug}`}
                        className="font-serif text-lg text-foreground hover:text-chocolate"
                      >
                        {item.productName}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted">
                        Color: {item.color} • Size: {item.size}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        Unit: {formatMoney(item.unitPricePaise, "INR")}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void removeItem(item.variantId)}
                      aria-label={`Remove ${item.productName}`}
                      className="p-1.5 text-muted hover:text-chocolate"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-[5px] border border-border bg-background">
                      <button
                        type="button"
                        onClick={() =>
                          void updateQuantity(item.variantId, item.quantity - 1)
                        }
                        aria-label="Decrease quantity"
                        className="p-2 text-foreground hover:text-chocolate"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-3 text-xs font-medium text-foreground">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        disabled={item.quantity >= item.stockQuantity}
                        onClick={() =>
                          void updateQuantity(item.variantId, item.quantity + 1)
                        }
                        aria-label="Increase quantity"
                        className="p-2 text-foreground hover:text-chocolate disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="text-sm font-medium text-foreground">
                      {formatMoney(item.unitPricePaise * item.quantity, "INR")}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4">
            <div className="rounded-[8px] border border-border bg-cream-light p-6 space-y-4">
              <h2 className="font-serif text-2xl text-foreground">
                Order Summary
              </h2>
              <div className="space-y-2.5 text-sm border-t border-border pt-4">
                <div className="flex justify-between">
                  <span className="text-muted">Subtotal</span>
                  <span className="text-foreground font-medium">
                    {formatMoney(subtotalPaise, "INR")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Shipping</span>
                  <span className="text-foreground">
                    {estimatedShipping === 0
                      ? "Free"
                      : formatMoney(estimatedShipping, "INR")}
                  </span>
                </div>
                <div className="flex justify-between border-t border-border pt-3 text-base font-medium">
                  <span className="text-foreground">Estimated Total</span>
                  <span className="text-foreground">
                    {formatMoney(subtotalPaise + estimatedShipping, "INR")}
                  </span>
                </div>
              </div>
              <p className="text-xs text-muted">
                All prices and totals are verified on the server before your WhatsApp order is sent.
              </p>
              <Link
                href="/checkout"
                className="flex w-full items-center justify-center gap-2 rounded-[5px] bg-[#1B6B46] py-3 text-sm font-medium text-cream-light hover:bg-[#145335] transition-colors"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
                <span>Order via WhatsApp</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
