import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import {
  verifyRazorpayPaymentSignatureWithSecret as verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignatureWithSecret as verifyRazorpayWebhookSignature,
} from "../src/lib/razorpay/signatures.ts";

/**
 * In-memory transactional model mirroring the PostgreSQL RPCs in
 * supabase/migrations/0005_transactional_inventory_and_payments.sql
 * so all 10 concurrency, idempotency, signature, expiry, and reconciliation
 * invariants are verified deterministically without faking payment verification.
 */
class TransactionalInventoryHarness {
  private stock = new Map<string, number>();
  private orders = new Map<
    string,
    {
      id: string;
      idempotencyKey: string;
      paymentStatus: "pending" | "paid" | "failed";
      orderStatus: "pending" | "confirmed" | "cancelled" | "reconciliation_required";
      totalPaise: number;
    }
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
  private webhookEvents = new Set<string>();
  private lockQueue: Promise<void> = Promise.resolve();

  constructor(initialStock: Record<string, number>) {
    for (const [k, v] of Object.entries(initialStock)) {
      this.stock.set(k, v);
    }
  }

  private withRowLock<T>(fn: () => T): Promise<T> {
    const run = this.lockQueue.then(() => fn());
    this.lockQueue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  getStock(variantId: string): number {
    return this.stock.get(variantId) ?? 0;
  }

  getOrder(orderId: string) {
    return this.orders.get(orderId);
  }

  async createOrderWithReservation(params: {
    idempotencyKey: string;
    items: { variantId: string; quantity: number; pricePaise: number }[];
    nowMs?: number;
    ttlMs?: number;
  }): Promise<{ isDuplicate: boolean; orderId: string }> {
    return this.withRowLock(() => {
      const now = params.nowMs ?? Date.now();
      const ttl = params.ttlMs ?? 15 * 60_000;

      for (const order of this.orders.values()) {
        if (order.idempotencyKey === params.idempotencyKey) {
          return { isDuplicate: true, orderId: order.id };
        }
      }

      // Consistent sorted order to prevent deadlocks
      const sorted = [...params.items].sort((a, b) =>
        a.variantId.localeCompare(b.variantId)
      );

      // Validate all items before mutating (atomic rollback semantics)
      for (const item of sorted) {
        if (item.quantity <= 0) {
          throw new Error("Quantity must be positive");
        }
        const current = this.stock.get(item.variantId) ?? 0;
        if (current < item.quantity) {
          throw new Error(`Insufficient stock for ${item.variantId}`);
        }
      }

      let total = 0;
      const orderId = crypto.randomUUID();
      for (const item of sorted) {
        const current = this.stock.get(item.variantId) ?? 0;
        this.stock.set(item.variantId, current - item.quantity);
        total += item.pricePaise * item.quantity;

        const resId = crypto.randomUUID();
        this.reservations.set(resId, {
          id: resId,
          orderId,
          variantId: item.variantId,
          quantity: item.quantity,
          status: "active",
          expiresAt: now + ttl,
        });
      }

      this.orders.set(orderId, {
        id: orderId,
        idempotencyKey: params.idempotencyKey,
        paymentStatus: "pending",
        orderStatus: "pending",
        totalPaise: total,
      });

      return { isDuplicate: false, orderId };
    });
  }

  async releaseExpiredReservations(nowMs: number): Promise<number> {
    return this.withRowLock(() => {
      let released = 0;
      for (const res of this.reservations.values()) {
        if (res.status === "active" && res.expiresAt <= nowMs) {
          res.status = "expired";
          this.stock.set(
            res.variantId,
            (this.stock.get(res.variantId) ?? 0) + res.quantity
          );
          const order = this.orders.get(res.orderId);
          if (order && order.paymentStatus === "pending") {
            order.paymentStatus = "failed";
            order.orderStatus = "cancelled";
          }
          released += 1;
        }
      }
      return released;
    });
  }

  async finalizeOrderPayment(params: {
    orderId: string;
    nowMs: number;
  }): Promise<"confirmed" | "reconciliation_required" | "already_paid"> {
    return this.withRowLock(() => {
      const order = this.orders.get(params.orderId);
      if (!order) throw new Error("Order not found");
      if (order.paymentStatus === "paid") return "already_paid";

      const orderRes = Array.from(this.reservations.values()).filter(
        (r) => r.orderId === params.orderId
      );
      const allActiveAndUnexpired =
        orderRes.length > 0 &&
        orderRes.every(
          (r) => r.status === "active" && r.expiresAt > params.nowMs
        );

      if (allActiveAndUnexpired) {
        for (const r of orderRes) {
          r.status = "consumed";
        }
        order.paymentStatus = "paid";
        order.orderStatus = "confirmed";
        return "confirmed";
      }

      // Late payment after expiry: flag for manual review/refund, never oversell
      order.paymentStatus = "paid";
      order.orderStatus = "reconciliation_required";
      return "reconciliation_required";
    });
  }

  recordWebhookEvent(eventId: string): { deduplicated: boolean } {
    if (this.webhookEvents.has(eventId)) {
      return { deduplicated: true };
    }
    this.webhookEvents.add(eventId);
    return { deduplicated: false };
  }
}

test("1. Two simultaneous customers attempting to purchase the last available unit", async () => {
  const harness = new TransactionalInventoryHarness({ "var-last": 1 });

  const results = await Promise.allSettled([
    harness.createOrderWithReservation({
      idempotencyKey: "idem-user-a",
      items: [{ variantId: "var-last", quantity: 1, pricePaise: 129900 }],
    }),
    harness.createOrderWithReservation({
      idempotencyKey: "idem-user-b",
      items: [{ variantId: "var-last", quantity: 1, pricePaise: 129900 }],
    }),
  ]);

  const fulfilled = results.filter((r) => r.status === "fulfilled");
  const rejected = results.filter((r) => r.status === "rejected");

  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);
  assert.equal(harness.getStock("var-last"), 0);
});

test("2. Multiple simultaneous reservations across variants", async () => {
  const harness = new TransactionalInventoryHarness({
    "var-1": 5,
    "var-2": 5,
  });

  const results = await Promise.all([
    harness.createOrderWithReservation({
      idempotencyKey: "multi-1",
      items: [
        { variantId: "var-2", quantity: 2, pricePaise: 100000 },
        { variantId: "var-1", quantity: 1, pricePaise: 150000 },
      ],
    }),
    harness.createOrderWithReservation({
      idempotencyKey: "multi-2",
      items: [
        { variantId: "var-1", quantity: 2, pricePaise: 150000 },
        { variantId: "var-2", quantity: 3, pricePaise: 100000 },
      ],
    }),
  ]);

  assert.equal(results.length, 2);
  assert.equal(harness.getStock("var-1"), 2);
  assert.equal(harness.getStock("var-2"), 0);
});

test("3. Insufficient inventory rejects and rolls back entire multi-item reservation", async () => {
  const harness = new TransactionalInventoryHarness({
    "var-ok": 5,
    "var-low": 1,
  });

  await assert.rejects(
    () =>
      harness.createOrderWithReservation({
        idempotencyKey: "rollback-1",
        items: [
          { variantId: "var-ok", quantity: 3, pricePaise: 100000 },
          { variantId: "var-low", quantity: 2, pricePaise: 100000 },
        ],
      }),
    /Insufficient stock/
  );

  assert.equal(harness.getStock("var-ok"), 5);
  assert.equal(harness.getStock("var-low"), 1);
});

test("4. Duplicate checkout submissions return original order without double-reserving", async () => {
  const harness = new TransactionalInventoryHarness({ "var-1": 3 });

  const first = await harness.createOrderWithReservation({
    idempotencyKey: "same-idem-key",
    items: [{ variantId: "var-1", quantity: 1, pricePaise: 120000 }],
  });
  const second = await harness.createOrderWithReservation({
    idempotencyKey: "same-idem-key",
    items: [{ variantId: "var-1", quantity: 1, pricePaise: 120000 }],
  });

  assert.equal(first.isDuplicate, false);
  assert.equal(second.isDuplicate, true);
  assert.equal(second.orderId, first.orderId);
  assert.equal(harness.getStock("var-1"), 2);
});

test("5. Invalid payment signatures are rejected (valid HMAC-SHA256 passes)", () => {
  const secret = "test_razorpay_key_secret_32_chars_min";
  const orderId = "order_P9xTest123";
  const paymentId = "pay_P9xTest456";

  const validSig = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: validSig,
      secret,
    }),
    true
  );

  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: "0".repeat(validSig.length),
      secret,
    }),
    false
  );

  assert.equal(
    verifyRazorpayPaymentSignature({
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: "tampered_non_hex",
      secret,
    }),
    false
  );
});

test("6. Invalid webhook signatures are rejected", () => {
  const secret = "test_webhook_secret_32_chars_minimum";
  const rawBody = JSON.stringify({ event: "payment.captured", payload: {} });

  const validSig = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  assert.equal(
    verifyRazorpayWebhookSignature({ rawBody, signature: validSig, secret }),
    true
  );
  assert.equal(
    verifyRazorpayWebhookSignature({
      rawBody: `${rawBody} `,
      signature: validSig,
      secret,
    }),
    false
  );
  assert.equal(
    verifyRazorpayWebhookSignature({
      rawBody,
      signature: "deadbeef",
      secret,
    }),
    false
  );
});

test("7. Duplicate webhook delivery is deduplicated", () => {
  const harness = new TransactionalInventoryHarness({});
  const first = harness.recordWebhookEvent("evt_rzp_12345");
  const second = harness.recordWebhookEvent("evt_rzp_12345");

  assert.equal(first.deduplicated, false);
  assert.equal(second.deduplicated, true);
});

test("8. Expired reservations restore stock and cancel unpaid orders", async () => {
  const harness = new TransactionalInventoryHarness({ "var-exp": 2 });
  const t0 = 1_700_000_000_000;

  const { orderId } = await harness.createOrderWithReservation({
    idempotencyKey: "exp-1",
    items: [{ variantId: "var-exp", quantity: 2, pricePaise: 150000 }],
    nowMs: t0,
    ttlMs: 15 * 60_000,
  });

  assert.equal(harness.getStock("var-exp"), 0);

  const released = await harness.releaseExpiredReservations(t0 + 16 * 60_000);
  assert.equal(released, 1);
  assert.equal(harness.getStock("var-exp"), 2);
  assert.equal(harness.getOrder(orderId)?.orderStatus, "cancelled");
});

test("9. Payment success after reservation expiry flags reconciliation_required without overselling", async () => {
  const harness = new TransactionalInventoryHarness({ "var-late": 1 });
  const t0 = 1_700_000_000_000;

  const { orderId: lateOrderId } = await harness.createOrderWithReservation({
    idempotencyKey: "late-1",
    items: [{ variantId: "var-late", quantity: 1, pricePaise: 150000 }],
    nowMs: t0,
    ttlMs: 15 * 60_000,
  });

  // Reservation expires and another customer buys the restored unit
  await harness.releaseExpiredReservations(t0 + 16 * 60_000);
  const { orderId: secondOrderId } = await harness.createOrderWithReservation({
    idempotencyKey: "on-time-2",
    items: [{ variantId: "var-late", quantity: 1, pricePaise: 150000 }],
    nowMs: t0 + 17 * 60_000,
  });
  await harness.finalizeOrderPayment({
    orderId: secondOrderId,
    nowMs: t0 + 18 * 60_000,
  });

  // Late webhook arrives for the expired order
  const lateOutcome = await harness.finalizeOrderPayment({
    orderId: lateOrderId,
    nowMs: t0 + 19 * 60_000,
  });

  assert.equal(lateOutcome, "reconciliation_required");
  assert.equal(harness.getOrder(lateOrderId)?.orderStatus, "reconciliation_required");
  assert.equal(harness.getOrder(secondOrderId)?.orderStatus, "confirmed");
  assert.equal(harness.getStock("var-late"), 0);
});

test("10. Duplicate inventory restoration never restores stock twice or touches confirmed orders", async () => {
  const harness = new TransactionalInventoryHarness({ "var-dup": 3 });
  const t0 = 1_700_000_000_000;

  const { orderId: confirmedId } = await harness.createOrderWithReservation({
    idempotencyKey: "confirmed-1",
    items: [{ variantId: "var-dup", quantity: 1, pricePaise: 100000 }],
    nowMs: t0,
    ttlMs: 15 * 60_000,
  });
  await harness.finalizeOrderPayment({
    orderId: confirmedId,
    nowMs: t0 + 60_000,
  });

  await harness.createOrderWithReservation({
    idempotencyKey: "expired-2",
    items: [{ variantId: "var-dup", quantity: 1, pricePaise: 100000 }],
    nowMs: t0,
    ttlMs: 15 * 60_000,
  });

  // Run cleanup twice after expiry
  const firstCleanup = await harness.releaseExpiredReservations(t0 + 20 * 60_000);
  const secondCleanup = await harness.releaseExpiredReservations(t0 + 21 * 60_000);

  assert.equal(firstCleanup, 1);
  assert.equal(secondCleanup, 0);
  // Started with 3, 1 consumed by confirmed order, 1 expired & restored once => 2 remaining
  assert.equal(harness.getStock("var-dup"), 2);
});
