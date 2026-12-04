import test from "node:test";
import assert from "node:assert/strict";
import {
  buildAdminWhatsAppUrl,
  chunkAddressSlips,
  isValidOrderStatusTransition,
  normalizeIndianPhoneForWhatsApp,
} from "../src/lib/admin/order-rules.ts";

test("1. Order status state machine enforces valid transitions and blocks invalid ones", () => {
  assert.equal(isValidOrderStatusTransition("pending", "confirmed"), true);
  assert.equal(isValidOrderStatusTransition("confirmed", "processing"), true);
  assert.equal(isValidOrderStatusTransition("processing", "shipped"), true);
  assert.equal(isValidOrderStatusTransition("shipped", "delivered"), true);

  // Invalid / backward / same-state / terminal transitions
  assert.equal(isValidOrderStatusTransition("pending", "delivered"), false);
  assert.equal(isValidOrderStatusTransition("delivered", "shipped"), false);
  assert.equal(isValidOrderStatusTransition("cancelled", "confirmed"), false);
  assert.equal(isValidOrderStatusTransition("shipped", "shipped"), false);
});

test("2. WhatsApp wa.me link builder formats shipped & delivered messages and normalizes Indian phones", () => {
  assert.equal(normalizeIndianPhoneForWhatsApp("+91 98765-43210"), "919876543210");
  assert.equal(normalizeIndianPhoneForWhatsApp("9876543210"), "919876543210");
  assert.throws(() => normalizeIndianPhoneForWhatsApp("12345"));

  const shippedUrl = buildAdminWhatsAppUrl({
    customerName: "Amina Khan",
    customerPhone: "+919876543210",
    orderNumber: "ZC-261204-AB12",
    orderStatus: "shipped",
    courierName: "Delhivery",
    trackingId: "DLV123456789",
    trackingUrl: "https://www.delhivery.com/track/package/DLV123456789",
  });

  assert.ok(shippedUrl.startsWith("https://wa.me/919876543210?text="));
  const decodedShipped = decodeURIComponent(shippedUrl.split("?text=")[1]);
  assert.match(decodedShipped, /Amina Khan/);
  assert.match(decodedShipped, /ZC-261204-AB12/);
  assert.match(decodedShipped, /Delhivery/);
  assert.match(decodedShipped, /DLV123456789/);
  assert.match(decodedShipped, /https:\/\/www\.delhivery\.com\/track\/package\/DLV123456789/);

  const deliveredUrl = buildAdminWhatsAppUrl({
    customerName: "Amina Khan",
    customerPhone: "9876543210",
    orderNumber: "ZC-261204-AB12",
    orderStatus: "delivered",
  });
  const decodedDelivered = decodeURIComponent(deliveredUrl.split("?text=")[1]);
  assert.match(decodedDelivered, /has been delivered/);
});

test("3. A4 address slip chunking groups orders into exact 8-slip pages (2x4 grid)", () => {
  const orders = Array.from({ length: 17 }, (_, i) => ({ id: `ord-${i + 1}` }));
  const pages = chunkAddressSlips(orders, 8);

  assert.equal(pages.length, 3);
  assert.equal(pages[0].length, 8);
  assert.equal(pages[1].length, 8);
  assert.equal(pages[2].length, 1);
  assert.deepEqual(chunkAddressSlips([], 8), []);
});
