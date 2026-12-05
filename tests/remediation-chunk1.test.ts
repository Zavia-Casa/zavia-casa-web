import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { authenticateCronRequest } from "../src/lib/cron/auth.ts";
import { parseStockQuantityInput } from "../src/lib/admin/inventory-utils.ts";
import { isValidOrderStatusTransition, type AdminOrderStatus } from "../src/lib/admin/order-rules.ts";

/**
 * Deterministic transactional model mirroring the PostgreSQL RPCs in:
 * - supabase/migrations/0005_transactional_inventory_and_payments.sql
 * - supabase/migrations/0010_transactional_ops_and_ci_sku.sql
 */
class Chunk1DatabaseHarness {
  private stock = new Map<string, number>();
  private orders = new Map<
    string,
    {
      id: string;
      orderStatus: AdminOrderStatus;
      paymentStatus: "pending" | "paid" | "failed" | "refunded";
    }
  >();
  private payments = new Map<
    string,
    { orderId: string; status: "created" | "captured" | "failed" | "refunded" }
  >();
  private reservations = new Map<
    string,
    {
      id: string;
      orderId: string;
      variantId: string;
      quantity: number;
      status: "active" | "consumed" | "released" | "expired";
      expiresAt: number;
    }
  >();
  private history: { orderId: string; fromStatus: string | null; toStatus: string }[] = [];

  private products = new Map<string, { id: string; name: string; slug: string }>();
  private productImages = new Map<
    string,
    { id: string; productId: string; variantId: string | null; url: string; displayOrder: number }
  >();
  private variants = new Map<
    string,
    { id: string; productId: string; sku: string; size: string; color: string; stock: number }
  >();

  private lockQueue: Promise<void> = Promise.resolve();

  constructor(initialStock: Record<string, number>) {
    for (const [k, v] of Object.entries(initialStock)) {
      this.stock.set(k, v);
    }
  }

  private withTx<T>(fn: () => T): Promise<T> {
    const run = this.lockQueue.then(() => fn());
    this.lockQueue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  getStock(variantId: string) {
    return this.stock.get(variantId) ?? 0;
  }

  getOrder(orderId: string) {
    return this.orders.get(orderId);
  }

  getPayment(orderId: string) {
    return this.payments.get(orderId);
  }

  getHistory(orderId: string) {
    return this.history.filter((h) => h.orderId === orderId);
  }

  getReservations(orderId: string) {
    return [...this.reservations.values()].filter((r) => r.orderId === orderId);
  }

  getProductCount() {
    return this.products.size;
  }

  getImageCount() {
    return this.productImages.size;
  }

  getVariantCount() {
    return this.variants.size;
  }

  async createOrder(params: {
    variantId: string;
    quantity: number;
    expiresAt: number;
  }): Promise<string> {
    return this.withTx(() => {
      const current = this.stock.get(params.variantId) ?? 0;
      if (current < params.quantity) {
        throw new Error("Insufficient stock");
      }
      this.stock.set(params.variantId, current - params.quantity);
      const orderId = crypto.randomUUID();
      this.orders.set(orderId, {
        id: orderId,
        orderStatus: "pending",
        paymentStatus: "pending",
      });
      this.payments.set(orderId, { orderId, status: "created" });
      const resId = crypto.randomUUID();
      this.reservations.set(resId, {
        id: resId,
        orderId,
        variantId: params.variantId,
        quantity: params.quantity,
        status: "active",
        expiresAt: params.expiresAt,
      });
      this.history.push({ orderId, fromStatus: null, toStatus: "pending" });
      return orderId;
    });
  }

  async finalizePayment(orderId: string, nowMs: number) {
    return this.withTx(() => {
      const order = this.orders.get(orderId);
      if (!order) throw new Error("Order not found");
      const resList = [...this.reservations.values()].filter((r) => r.orderId === orderId);
      const allActiveValid =
        resList.length > 0 && resList.every((r) => r.status === "active" && r.expiresAt > nowMs);

      const payment = this.payments.get(orderId);
      if (payment) payment.status = "captured";
      order.paymentStatus = "paid";

      if (allActiveValid) {
        for (const r of resList) r.status = "consumed";
        order.orderStatus = "confirmed";
        this.history.push({ orderId, fromStatus: "pending", toStatus: "confirmed" });
      } else {
        order.orderStatus = "reconciliation_required";
        this.history.push({ orderId, fromStatus: "pending", toStatus: "reconciliation_required" });
      }
    });
  }

  async releaseExpiredReservations(nowMs: number) {
    return this.withTx(() => {
      let released = 0;
      for (const r of this.reservations.values()) {
        if (r.status === "active" && r.expiresAt <= nowMs) {
          r.status = "expired";
          this.stock.set(r.variantId, (this.stock.get(r.variantId) ?? 0) + r.quantity);
          released++;
          const order = this.orders.get(r.orderId);
          if (order && order.orderStatus === "pending" && order.paymentStatus === "pending") {
            order.orderStatus = "cancelled";
            order.paymentStatus = "failed";
            this.history.push({ orderId: order.id, fromStatus: "pending", toStatus: "cancelled" });
          }
        }
      }
      return released;
    });
  }

  async cancelOrderAndRestoreInventory(orderId: string) {
    return this.withTx(() => {
      const order = this.orders.get(orderId);
      if (!order) throw new Error("Order not found.");

      const allowed: AdminOrderStatus[] = [
        "pending",
        "confirmed",
        "processing",
        "shipped",
        "reconciliation_required",
      ];
      if (!allowed.includes(order.orderStatus)) {
        throw new Error(`Invalid status transition from "${order.orderStatus}" to "cancelled".`);
      }

      let restoredUnits = 0;
      for (const r of this.reservations.values()) {
        if (r.orderId === orderId && (r.status === "active" || r.status === "consumed")) {
          r.status = "released";
          this.stock.set(r.variantId, (this.stock.get(r.variantId) ?? 0) + r.quantity);
          restoredUnits += r.quantity;
        }
      }

      const fromStatus = order.orderStatus;
      order.orderStatus = "cancelled";
      this.history.push({ orderId, fromStatus, toStatus: "cancelled" });
      return { fromStatus, orderStatus: order.orderStatus, restoredUnits };
    });
  }

  async saveAdminProductTransactional(input: {
    name: string;
    slug: string;
    images: string[];
    variants: { sku: string; size: string; color: string; stock: number; images?: string[] }[];
  }) {
    return this.withTx(() => {
      // Snapshot for atomic rollback simulation (mirrors PostgreSQL transaction rollback)
      const snapProducts = new Map(this.products);
      const snapImages = new Map(this.productImages);
      const snapVariants = new Map(this.variants);

      try {
        if (input.images.length > 5) throw new Error("Maximum 5 product images allowed.");
        if (input.variants.length === 0) throw new Error("At least one variant is required.");

        for (const p of this.products.values()) {
          if (p.slug === input.slug.trim().toLowerCase()) {
            throw new Error("Duplicate slug");
          }
        }

        const productId = crypto.randomUUID();
        this.products.set(productId, {
          id: productId,
          name: input.name,
          slug: input.slug.trim().toLowerCase(),
        });

        input.images.forEach((url, idx) => {
          const imgId = crypto.randomUUID();
          this.productImages.set(imgId, {
            id: imgId,
            productId,
            variantId: null,
            url,
            displayOrder: idx,
          });
        });

        for (const v of input.variants) {
          const normSku = v.sku.trim().toLowerCase();
          for (const existing of this.variants.values()) {
            if (existing.sku.trim().toLowerCase() === normSku) {
              throw new Error(`SKU "${v.sku}" is already assigned to another variant.`);
            }
          }
          if ((v.images?.length ?? 0) > 5) {
            throw new Error("Maximum 5 images allowed per variant.");
          }
          const varId = crypto.randomUUID();
          this.variants.set(varId, {
            id: varId,
            productId,
            sku: v.sku.trim(),
            size: v.size,
            color: v.color,
            stock: v.stock,
          });
          (v.images ?? []).forEach((url, idx) => {
            const imgId = crypto.randomUUID();
            this.productImages.set(imgId, {
              id: imgId,
              productId,
              variantId: varId,
              url,
              displayOrder: idx,
            });
          });
        }

        return productId;
      } catch (err) {
        this.products = snapProducts;
        this.productImages = snapImages;
        this.variants = snapVariants;
        throw err;
      }
    });
  }
}

test("A. Cancel an order with an active reservation restores stock and releases reservation", async () => {
  const db = new Chunk1DatabaseHarness({ "var-1": 10 });
  const orderId = await db.createOrder({
    variantId: "var-1",
    quantity: 3,
    expiresAt: Date.now() + 60_000,
  });
  assert.equal(db.getStock("var-1"), 7);

  const res = await db.cancelOrderAndRestoreInventory(orderId);
  assert.equal(res.restoredUnits, 3);
  assert.equal(db.getStock("var-1"), 10);
  assert.equal(db.getOrder(orderId)?.orderStatus, "cancelled");
  assert.equal(db.getOrder(orderId)?.paymentStatus, "pending");
  assert.equal(db.getReservations(orderId)[0].status, "released");
  assert.equal(db.getHistory(orderId).at(-1)?.toStatus, "cancelled");
});

test("B. Cancel a paid order with consumed reservation restores stock without falsely marking payment refunded", async () => {
  const db = new Chunk1DatabaseHarness({ "var-1": 5 });
  const now = 1_000_000;
  const orderId = await db.createOrder({
    variantId: "var-1",
    quantity: 2,
    expiresAt: now + 60_000,
  });
  await db.finalizePayment(orderId, now + 10_000);
  assert.equal(db.getOrder(orderId)?.orderStatus, "confirmed");
  assert.equal(db.getOrder(orderId)?.paymentStatus, "paid");
  assert.equal(db.getReservations(orderId)[0].status, "consumed");
  assert.equal(db.getStock("var-1"), 3);

  const res = await db.cancelOrderAndRestoreInventory(orderId);
  assert.equal(res.restoredUnits, 2);
  assert.equal(db.getStock("var-1"), 5);
  assert.equal(db.getOrder(orderId)?.orderStatus, "cancelled");
  assert.equal(db.getOrder(orderId)?.paymentStatus, "paid");
  assert.equal(db.getPayment(orderId)?.status, "captured");
  assert.equal(db.getReservations(orderId)[0].status, "released");
});

test("C. Attempting to cancel the same order twice rejects the second request and never double-restores", async () => {
  const db = new Chunk1DatabaseHarness({ "var-1": 8 });
  const orderId = await db.createOrder({
    variantId: "var-1",
    quantity: 2,
    expiresAt: Date.now() + 60_000,
  });

  await db.cancelOrderAndRestoreInventory(orderId);
  assert.equal(db.getStock("var-1"), 8);

  await assert.rejects(
    () => db.cancelOrderAndRestoreInventory(orderId),
    /Invalid status transition from "cancelled" to "cancelled"/
  );
  assert.equal(db.getStock("var-1"), 8);
  assert.equal(isValidOrderStatusTransition("cancelled", "cancelled"), false);
});

test("D. Concurrent cancellation requests restore stock at most once", async () => {
  const db = new Chunk1DatabaseHarness({ "var-1": 10 });
  const now = 2_000_000;
  const orderId = await db.createOrder({
    variantId: "var-1",
    quantity: 4,
    expiresAt: now + 60_000,
  });
  await db.finalizePayment(orderId, now + 5_000);

  const results = await Promise.allSettled([
    db.cancelOrderAndRestoreInventory(orderId),
    db.cancelOrderAndRestoreInventory(orderId),
    db.cancelOrderAndRestoreInventory(orderId),
  ]);

  const fulfilled = results.filter((r) => r.status === "fulfilled");
  const rejected = results.filter((r) => r.status === "rejected");
  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 2);
  assert.equal(db.getStock("var-1"), 10);
});

test("E. Cancel an order after reservation expiration does not double-restore stock", async () => {
  const db = new Chunk1DatabaseHarness({ "var-1": 6 });
  const now = 3_000_000;
  const orderId = await db.createOrder({
    variantId: "var-1",
    quantity: 2,
    expiresAt: now + 1_000,
  });
  assert.equal(db.getStock("var-1"), 4);

  // Expiry cleanup restores stock first
  const released = await db.releaseExpiredReservations(now + 2_000);
  assert.equal(released, 1);
  assert.equal(db.getStock("var-1"), 6);

  // Late payment puts order into reconciliation_required
  await db.finalizePayment(orderId, now + 3_000);
  assert.equal(db.getOrder(orderId)?.orderStatus, "reconciliation_required");
  assert.equal(db.getStock("var-1"), 6);

  // Admin cancels the reconciliation_required order -> 0 stock restored
  const cancelRes = await db.cancelOrderAndRestoreInventory(orderId);
  assert.equal(cancelRes.restoredUnits, 0);
  assert.equal(db.getStock("var-1"), 6);
  assert.equal(db.getOrder(orderId)?.orderStatus, "cancelled");
  assert.equal(db.getOrder(orderId)?.paymentStatus, "paid");
});

test("F. Product transaction rollback leaves zero partial product, images, or variants on failure", async () => {
  const db = new Chunk1DatabaseHarness({});
  await db.saveAdminProductTransactional({
    name: "Existing Lamp",
    slug: "existing-lamp",
    images: ["https://res.cloudinary.com/demo/image/upload/v1/a.jpg"],
    variants: [{ sku: "ZC-LAMP-001", size: "M", color: "Brass", stock: 5 }],
  });

  assert.equal(db.getProductCount(), 1);
  assert.equal(db.getImageCount(), 1);
  assert.equal(db.getVariantCount(), 1);

  await assert.rejects(
    () =>
      db.saveAdminProductTransactional({
        name: "New Vase",
        slug: "new-vase",
        images: [
          "https://res.cloudinary.com/demo/image/upload/v1/v1.jpg",
          "https://res.cloudinary.com/demo/image/upload/v1/v2.jpg",
        ],
        variants: [
          { sku: "ZC-VASE-001", size: "S", color: "Ivory", stock: 3 },
          // Fails on second variant due to duplicate SKU
          { sku: "ZC-LAMP-001", size: "L", color: "Ivory", stock: 2 },
        ],
      }),
    /already assigned/
  );

  // Nothing from the failed product save persisted
  assert.equal(db.getProductCount(), 1);
  assert.equal(db.getImageCount(), 1);
  assert.equal(db.getVariantCount(), 1);
});

test("G. Case-insensitive SKU uniqueness rejects ZC-SKU-001, zc-sku-001, and Zc-Sku-001", async () => {
  const db = new Chunk1DatabaseHarness({});
  await db.saveAdminProductTransactional({
    name: "Table Runner",
    slug: "table-runner",
    images: [],
    variants: [{ sku: "ZC-SKU-001", size: "Standard", color: "Linen", stock: 10 }],
  });

  for (const variantSku of ["zc-sku-001", "Zc-Sku-001", "  zC-sKu-001  "]) {
    await assert.rejects(
      () =>
        db.saveAdminProductTransactional({
          name: "Other Runner",
          slug: `other-runner-${Math.random().toString(36).slice(2, 7)}`,
          images: [],
          variants: [{ sku: variantSku, size: "Standard", color: "Sand", stock: 4 }],
        }),
      /already assigned/
    );
  }
});

test("H. Stock input validation rejects invalid values so UI never falsely shows Saved", () => {
  assert.equal(parseStockQuantityInput("").valid, false);
  assert.equal(parseStockQuantityInput("-5").valid, false);
  assert.equal(parseStockQuantityInput("12.5").valid, false);
  assert.equal(parseStockQuantityInput("abc").valid, false);
  assert.equal(parseStockQuantityInput("999999999999").valid, false);

  const okZero = parseStockQuantityInput("0");
  assert.deepEqual(okZero, { valid: true, value: 0 });

  const okPos = parseStockQuantityInput(" 42 ");
  assert.deepEqual(okPos, { valid: true, value: 42 });
});

test("I. Cron authentication returns 503 when unconfigured, 401 when invalid/missing, and 200-ready ok when valid", () => {
  const unconfigured = authenticateCronRequest(null, undefined);
  assert.equal(unconfigured.ok, false);
  if (!unconfigured.ok) {
    assert.equal(unconfigured.status, 503);
    assert.equal(unconfigured.message.includes("CRON_SECRET"), false);
  }

  const tooShort = authenticateCronRequest("Bearer short", "short");
  assert.equal(tooShort.ok, false);
  if (!tooShort.ok) {
    assert.equal(tooShort.status, 503);
  }

  const validSecret = "super_secure_cron_secret_123456";
  const missingHeader = authenticateCronRequest(null, validSecret);
  assert.equal(missingHeader.ok, false);
  if (!missingHeader.ok) {
    assert.equal(missingHeader.status, 401);
  }

  const wrongHeader = authenticateCronRequest("Bearer wrong_secret_1234567890", validSecret);
  assert.equal(wrongHeader.ok, false);
  if (!wrongHeader.ok) {
    assert.equal(wrongHeader.status, 401);
  }

  const validHeader = authenticateCronRequest(`Bearer ${validSecret}`, validSecret);
  assert.deepEqual(validHeader, { ok: true });
});
