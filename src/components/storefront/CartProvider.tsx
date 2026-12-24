"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  mergeGuestCartAction,
  removeServerCartItemAction,
  resolveCartAction,
  upsertServerCartItemAction,
  type CartLineItem,
} from "@/actions/cart";
import type { ShippingConfig } from "@/lib/catalog";

const GUEST_CART_STORAGE_KEY = "zc_guest_cart_v1";

interface GuestCartEntry {
  variantId: string;
  quantity: number;
}

export type OptimisticCartItemInput = Omit<CartLineItem, "quantity">;

interface CartContextValue {
  items: CartLineItem[];
  subtotalPaise: number;
  shippingConfig: ShippingConfig | null;
  cartCount: number;
  isAuthenticated: boolean;
  isLoading: boolean;
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (
    variantId: string,
    quantity: number,
    optimisticItem?: OptimisticCartItemInput
  ) => Promise<void>;
  updateQuantity: (variantId: string, quantity: number) => Promise<void>;
  removeItem: (variantId: string) => Promise<void>;
  refreshCart: () => Promise<void>;
  clearCartAfterOrder: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readGuestCart(): GuestCartEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(GUEST_CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is GuestCartEntry =>
        typeof x?.variantId === "string" &&
        typeof x?.quantity === "number" &&
        x.quantity > 0
    );
  } catch {
    return [];
  }
}

function writeGuestCart(entries: GuestCartEntry[]) {
  if (typeof window === "undefined") return;
  try {
    if (entries.length === 0) {
      window.localStorage.removeItem(GUEST_CART_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        GUEST_CART_STORAGE_KEY,
        JSON.stringify(entries)
      );
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function CartProvider({
  children,
  initialShippingConfig = null,
}: {
  children: React.ReactNode;
  initialShippingConfig?: ShippingConfig | null;
}) {
  const [items, setItems] = useState<CartLineItem[]>([]);
  const [subtotalPaise, setSubtotalPaise] = useState(0);
  const [shippingConfig, setShippingConfig] = useState<ShippingConfig | null>(
    initialShippingConfig
  );
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const syncCartFromServer = useCallback(async () => {
    const guestEntries = readGuestCart();
    const res = await resolveCartAction(guestEntries);
    if (!res.success) {
      return;
    }

    if (res.data.isAuthenticated && guestEntries.length > 0) {
      await mergeGuestCartAction(guestEntries);
      writeGuestCart([]);
      const merged = await resolveCartAction([]);
      if (merged.success) {
        setItems(merged.data.items);
        setSubtotalPaise(merged.data.subtotalPaise);
        setShippingConfig(merged.data.shippingConfig);
        setIsAuthenticated(true);
        return;
      }
    }

    setItems(res.data.items);
    setSubtotalPaise(res.data.subtotalPaise);
    setShippingConfig(res.data.shippingConfig);
    setIsAuthenticated(res.data.isAuthenticated);
  }, []);

  const refreshCart = useCallback(async () => {
    setIsLoading(true);
    try {
      await syncCartFromServer();
    } finally {
      setIsLoading(false);
    }
  }, [syncCartFromServer]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const guestEntries = readGuestCart();
        const hasAuthCookie =
          typeof document !== "undefined" && document.cookie.includes("sb-");
        if (guestEntries.length === 0 && !hasAuthCookie) {
          return;
        }
        await syncCartFromServer();
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [syncCartFromServer]);

  const applyOptimisticItems = useCallback((nextItems: CartLineItem[]) => {
    setItems(nextItems);
    setSubtotalPaise(
      nextItems.reduce((sum, item) => sum + item.unitPricePaise * item.quantity, 0)
    );
  }, []);

  const addItem = useCallback(
    async (
      variantId: string,
      quantity: number,
      optimisticItem?: OptimisticCartItemInput
    ) => {
      const existing = items.find((i) => i.variantId === variantId);
      const maxAllowed = Math.min(
        existing?.stockQuantity ?? optimisticItem?.stockQuantity ?? 20,
        20
      );
      const nextQty = Math.min((existing?.quantity ?? 0) + quantity, maxAllowed);

      // Optimistically update cart UI immediately
      if (existing) {
        applyOptimisticItems(
          items.map((i) =>
            i.variantId === variantId ? { ...i, quantity: nextQty } : i
          )
        );
      } else if (optimisticItem) {
        applyOptimisticItems([
          ...items,
          { ...optimisticItem, variantId, quantity: nextQty },
        ]);
      }

      if (isAuthenticated) {
        await upsertServerCartItemAction({ variantId, quantity: nextQty });
      } else {
        const guest = readGuestCart();
        const idx = guest.findIndex((g) => g.variantId === variantId);
        if (idx >= 0) {
          guest[idx] = { variantId, quantity: nextQty };
        } else {
          guest.push({ variantId, quantity: nextQty });
        }
        writeGuestCart(guest);
      }

      // Reconcile silently with authoritative server state
      await syncCartFromServer();
    },
    [applyOptimisticItems, isAuthenticated, items, syncCartFromServer]
  );

  const updateQuantity = useCallback(
    async (variantId: string, quantity: number) => {
      if (quantity <= 0) {
        applyOptimisticItems(items.filter((i) => i.variantId !== variantId));
        if (isAuthenticated) {
          await removeServerCartItemAction({ variantId });
        } else {
          const guest = readGuestCart().filter(
            (g) => g.variantId !== variantId
          );
          writeGuestCart(guest);
        }
      } else {
        const clamped = Math.min(quantity, 20);
        applyOptimisticItems(
          items.map((i) =>
            i.variantId === variantId ? { ...i, quantity: clamped } : i
          )
        );
        if (isAuthenticated) {
          await upsertServerCartItemAction({ variantId, quantity: clamped });
        } else {
          const guest = readGuestCart().map((g) =>
            g.variantId === variantId ? { ...g, quantity: clamped } : g
          );
          writeGuestCart(guest);
        }
      }

      await syncCartFromServer();
    },
    [applyOptimisticItems, isAuthenticated, items, syncCartFromServer]
  );

  const removeItem = useCallback(
    async (variantId: string) => {
      applyOptimisticItems(items.filter((i) => i.variantId !== variantId));
      if (isAuthenticated) {
        await removeServerCartItemAction({ variantId });
      } else {
        const guest = readGuestCart().filter((g) => g.variantId !== variantId);
        writeGuestCart(guest);
      }
      await syncCartFromServer();
    },
    [applyOptimisticItems, isAuthenticated, items, syncCartFromServer]
  );

  const clearCartAfterOrder = useCallback(() => {
    writeGuestCart([]);
    setItems([]);
    setSubtotalPaise(0);
  }, []);

  const cartCount = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      subtotalPaise,
      shippingConfig,
      cartCount,
      isAuthenticated,
      isLoading,
      isDrawerOpen,
      openDrawer: () => setIsDrawerOpen(true),
      closeDrawer: () => setIsDrawerOpen(false),
      addItem,
      updateQuantity,
      removeItem,
      refreshCart,
      clearCartAfterOrder,
    }),
    [
      items,
      subtotalPaise,
      shippingConfig,
      cartCount,
      isAuthenticated,
      isLoading,
      isDrawerOpen,
      addItem,
      updateQuantity,
      removeItem,
      refreshCart,
      clearCartAfterOrder,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider.");
  }
  return ctx;
}
