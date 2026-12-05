import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateDiscountPercent,
  generateProductSku,
  generateSlug,
  generateVariantSku,
  isTrustedCloudinaryUrl,
  paiseToRupeesInput,
  rupeesToPaise,
} from "../src/lib/admin/product-utils.ts";

test("1. rupeesToPaise converts INR strings to exact integer paise without float drift", () => {
  assert.equal(rupeesToPaise("1499"), 149900);
  assert.equal(rupeesToPaise("1,499.50"), 149950);
  assert.equal(rupeesToPaise("19.99"), 1999);
  assert.equal(rupeesToPaise("0.5"), 50);
  assert.equal(rupeesToPaise(""), null);
  assert.equal(rupeesToPaise("-100"), null);
  assert.equal(rupeesToPaise("12.345"), null);
});

test("2. paiseToRupeesInput formats integer paise cleanly", () => {
  assert.equal(paiseToRupeesInput(149900), "1499");
  assert.equal(paiseToRupeesInput(149950), "1499.5");
  assert.equal(paiseToRupeesInput(149905), "1499.05");
  assert.equal(paiseToRupeesInput(null), "");
});

test("3. calculateDiscountPercent computes discount only when compare-at exceeds price", () => {
  assert.equal(calculateDiscountPercent(150000, 200000), 25);
  assert.equal(calculateDiscountPercent(200000, 200000), null);
  assert.equal(calculateDiscountPercent(200000, 150000), null);
  assert.equal(calculateDiscountPercent(150000, null), null);
});

test("4. generateSlug, generateProductSku, and generateVariantSku produce clean deterministic identifiers", () => {
  assert.equal(
    generateSlug("Ivory Chanderi Silk Kurta Set!"),
    "ivory-chanderi-silk-kurta-set"
  );
  assert.equal(generateProductSku("Premium Cotton Kurta"), "ZC-PRE-KUR-001");
  assert.equal(generateProductSku("Kurta"), "ZC-KUR-001");
  assert.equal(generateProductSku(""), "");
  assert.equal(
    generateVariantSku("Premium Cotton Kurta", "S", "Beige"),
    "ZC-PRE-KUR-S-BEIGE"
  );
  assert.equal(
    generateVariantSku("Premium Cotton Kurta", "M", "Beige"),
    "ZC-PRE-KUR-M-BEIGE"
  );
  assert.notEqual(
    generateVariantSku("Premium Cotton Kurta", "", "", 0),
    generateVariantSku("Premium Cotton Kurta", "", "", 1)
  );
});

test("5. isTrustedCloudinaryUrl accepts only HTTPS Cloudinary upload URLs", () => {
  assert.equal(
    isTrustedCloudinaryUrl(
      "https://res.cloudinary.com/demo/image/upload/v1/zavia-casa/products/sample.jpg",
      "demo"
    ),
    true
  );
  assert.equal(
    isTrustedCloudinaryUrl(
      "https://res.cloudinary.com/other/image/upload/v1/sample.jpg",
      "demo"
    ),
    false
  );
  assert.equal(
    isTrustedCloudinaryUrl("http://res.cloudinary.com/demo/image/upload/v1/a.jpg"),
    false
  );
  assert.equal(
    isTrustedCloudinaryUrl("https://evil.example.com/image/upload/v1/a.jpg"),
    false
  );
});
