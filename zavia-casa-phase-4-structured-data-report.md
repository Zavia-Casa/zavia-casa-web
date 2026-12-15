# Zavia Casa — Phase 4 Structured Data & Schema Markup Implementation Report

**Date:** December 15, 2026  
**Project:** `zavia-casa` (`zavia-casa-web`)  
**Official Production Domain:** `https://zaviacasa.in`  
**Scope:** Phase 4 — Organization, WebSite, BreadcrumbList, Product, and CollectionPage/ItemList JSON-LD Structured Data

---

## 1. Implementation Summary

Phase 4 structured data and Schema.org JSON-LD markup have been implemented across the Zavia Casa storefront without altering any UI, styling, or business logic:

- Created a reusable XSS-safe `<JsonLd />` component (`src/components/seo/JsonLd.tsx`) using `JSON.stringify(data).replace(/</g, "\\u003c")`.
- Created centralized Schema.org builders in `src/lib/schema.ts` anchored to `getSiteUrl()` (`https://zaviacasa.in`).
- Added a single `Organization` + `WebSite` `@graph` JSON-LD block in `src/app/(storefront)/layout.tsx` (scoped strictly to the public storefront layout, excluded from `/admin/*`).
- Added `BreadcrumbList` JSON-LD on all 8 indexable public routes (`/`, `/shop`, `/collections`, `/collections/[slug]`, `/products/[slug]`, `/about`, `/contact`, `/privacy-policy`).
- Upgraded `Product` JSON-LD on `/products/[slug]` (`sku`, `brand`, `itemCondition`, `seller`, active variant price & availability).
- Added `CollectionPage` + `ItemList` JSON-LD on `/collections/[slug]`.

---

## 2. Files Inspected

- `zavia-casa-complete-seo-audit.md`
- `zavia-casa-phase-1-technical-seo-report.md`
- `zavia-casa-phase-2-metadata-social-seo-report.md`
- `zavia-casa-phase-3-indexing-sitemap-report.md`
- `src/lib/catalog.ts` (`CatalogProduct`, `CatalogCollection`, `FooterConfig`)
- `src/app/(storefront)/layout.tsx`
- `src/app/(storefront)/page.tsx`
- `src/app/(storefront)/shop/page.tsx`
- `src/app/(storefront)/collections/page.tsx`
- `src/app/(storefront)/collections/[slug]/page.tsx`
- `src/app/(storefront)/products/[slug]/page.tsx`
- `src/app/(storefront)/about/page.tsx`
- `src/app/(storefront)/contact/page.tsx`
- `src/app/(storefront)/privacy-policy/page.tsx`

---

## 3. Files Created / Modified

| File | Action | Purpose |
| :--- | :--- | :--- |
| `src/components/seo/JsonLd.tsx` | **Created** | Reusable `<JsonLd />` script component escaping `<` as `\u003c` to prevent XSS. |
| `src/lib/schema.ts` | **Created** | Builders for `Organization`, `WebSite`, `BreadcrumbList`, `Product`, and `CollectionPage`/`ItemList` schemas using `getSiteUrl()`. |
| `src/app/(storefront)/layout.tsx` | **Modified** | Added `<StorefrontGlobalSchema />` inside `<Suspense fallback={null}>` to emit `@graph` (`Organization` + `WebSite`) once per storefront page. |
| `src/app/(storefront)/page.tsx` | **Modified** | Added `BreadcrumbList` (`Home`). |
| `src/app/(storefront)/shop/page.tsx` | **Modified** | Added `BreadcrumbList` (`Home` → `Shop`). |
| `src/app/(storefront)/collections/page.tsx` | **Modified** | Added `BreadcrumbList` (`Home` → `Collections`). |
| `src/app/(storefront)/collections/[slug]/page.tsx` | **Modified** | Added `BreadcrumbList` (`Home` → `Collections` → `{collection.name}`) and `CollectionPage` + `ItemList` JSON-LD. |
| `src/app/(storefront)/products/[slug]/page.tsx` | **Modified** | Replaced inline JSON-LD with `buildBreadcrumbListSchema` (`Home` → `Shop` → `{product.name}`) and `buildProductSchema(product)`. |
| `src/app/(storefront)/about/page.tsx` | **Modified** | Added `BreadcrumbList` (`Home` → `About Us`). |
| `src/app/(storefront)/contact/page.tsx` | **Modified** | Added `BreadcrumbList` (`Home` → `Contact Us`). |
| `src/app/(storefront)/privacy-policy/page.tsx` | **Modified** | Added `BreadcrumbList` (`Home` → `Privacy Policy`). |

---

## 4. Organization Schema Results

- **Location:** `src/app/(storefront)/layout.tsx` via `buildStorefrontGraphSchema(footerConfig)`
- **Properties:**
  - `@type: "Organization"`, `@id: "https://zaviacasa.in/#organization"`
  - `name: "Zavia Casa"`, `url: "https://zaviacasa.in"`
  - `logo: { "@type": "ImageObject", url: "https://zaviacasa.in/logo/logo.png" }` (verified asset in `public/logo/logo.png`)
  - `sameAs`: Included dynamically only for configured HTTPS/HTTP social URLs from `footer_config.socialLinks`.
  - `contactPoint`: Included dynamically only when `footer_config.businessDetails.phone` or `email` is configured (`contactType: "customer service"`).
  - No invented details or hardcoded placeholder phone/email/social links.

---

## 5. WebSite Schema Results

- **Location:** `src/app/(storefront)/layout.tsx` (in `@graph` alongside `Organization`)
- **Properties:**
  - `@type: "WebSite"`, `@id: "https://zaviacasa.in/#website"`
  - `name: "Zavia Casa"`, `url: "https://zaviacasa.in"`
  - `publisher: { "@id": "https://zaviacasa.in/#organization" }`
- **SearchAction:** Intentionally omitted as specified.

---

## 6. BreadcrumbList Schema Results

| Route | Hierarchy | URLs |
| :--- | :--- | :--- |
| `/` | `Home` (1) | `https://zaviacasa.in/` |
| `/shop` | `Home` (1) → `Shop` (2) | `.../`, `.../shop` |
| `/collections` | `Home` (1) → `Collections` (2) | `.../`, `.../collections` |
| `/collections/[slug]` | `Home` (1) → `Collections` (2) → `{collection.name}` (3) | `.../`, `.../collections`, `.../collections/[slug]` |
| `/products/[slug]` | `Home` (1) → `Shop` (2) → `{product.name}` (3) | `.../`, `.../shop`, `.../products/[slug]` |
| `/about` | `Home` (1) → `About Us` (2) | `.../`, `.../about` |
| `/contact` | `Home` (1) → `Contact Us` (2) | `.../`, `.../contact` |
| `/privacy-policy` | `Home` (1) → `Privacy Policy` (2) | `.../`, `.../privacy-policy` |

- Admin, auth, checkout, account, and `/search` routes have **no** `BreadcrumbList` schema.

---

## 7. Product Schema Results

- **Location:** `src/app/(storefront)/products/[slug]/page.tsx` via `buildProductSchema(product)`
- **Properties:**
  - `@type: "Product"`, `@id: "https://zaviacasa.in/products/[slug]#product"`
  - `name`, `description` (only if non-empty), `url`, `image` (all valid product HTTP/HTTPS image URLs)
  - `sku`: Uses `product.product_code` or the primary variant's `sku` when present
  - `brand`: `{ "@type": "Brand", name: "Zavia Casa" }`
  - `offers`: `@type: "Offer"`, `url`, `priceCurrency: "INR"`, `price` (`(sellingPaise / 100).toFixed(2)`), `itemCondition: "https://schema.org/NewCondition"`, `availability` (`InStock` only when at least one active variant has `stock_quantity > 0`, otherwise `OutOfStock`), `seller: { "@id": "https://zaviacasa.in/#organization" }`.
  - `aggregateRating` and `review` are intentionally omitted because no genuine review data exists.

---

## 8. Collection Schema Results

- **Location:** `src/app/(storefront)/collections/[slug]/page.tsx` via `buildCollectionPageSchema(collection, productsResult.items)`
- **Properties:**
  - `@type: "CollectionPage"`, `@id: "https://zaviacasa.in/collections/[slug]#collection"`
  - `name`, `description` (when present), `url`, `isPartOf: { "@id": "https://zaviacasa.in/#website" }`
  - `mainEntity`: `@type: "ItemList"` with `numberOfItems` and sequential `ListItem` entries (`position`, `name`, `url: "https://zaviacasa.in/products/[slug]"`) for actual products rendered on the collection page.

---

## 9. JSON-LD Validation Results

- **Serialization & XSS Safety:** All JSON-LD blocks use `<JsonLd />` (`JSON.stringify(data).replace(/</g, "\\u003c")`), valid JSON syntax verified by TypeScript & Next.js build.
- **External Validator (Schema Markup Validator / Rich Results Test):** **Not Verified** offline (requires live URL or pasted rendered HTML post-deploy).

---

## 10. Duplicate Schema Verification

- `Organization` and `WebSite` are emitted **once** in `src/app/(storefront)/layout.tsx` using `@graph` and stable `@id` identifiers (`#organization`, `#website`).
- Inline `productJsonLd` in `src/app/(storefront)/products/[slug]/page.tsx` was replaced with `buildProductSchema(product)` (no duplicate `Product` schema).
- Each public page emits at most one `BreadcrumbList` block.

---

## 11. Official Domain Verification

- All schema builders in `src/lib/schema.ts` call `getSiteUrl()` (`https://zaviacasa.in`).
- Zero `localhost`, `http://`, `www.`, or `zaviacasa.com` URLs exist in any schema output.

---

## 12. TypeScript Results

- **Command:** `npx tsc --noEmit`
- **Result:** **Passed** (Exit Code `0`, zero errors).

---

## 13. ESLint Results

- **Command:** `npm run lint`
- **Result:** **Failed** (Exit Code `1`) solely due to pre-existing issues outside Phase 4 scope:
  - `src/components/storefront/AuthModalProvider.tsx:71` — Error: `react-hooks/set-state-in-effect` (pre-existing).
  - `src/components/admin/ProductFormModal.tsx:28` — Warning: `'MAX_VARIANT_IMAGES' is defined but never used` (pre-existing).
  - `src/components/storefront/AuthForms.tsx:29` — Warning: `'router' is assigned a value but never used` (pre-existing).
- **Phase 4 Modified / Created Files:** Zero lint errors or warnings.

---

## 14. Production Build Results

- **Command:** `npm run build` (`next build` — Next.js 16.5.0 Turbopack)
- **Result:** **Passed** (Exit Code `0`, `45/45` static pages generated cleanly).

---

## 15. Google Rich Results Test Results

- **Status:** **Not Verified** — Google Rich Results Test requires a publicly reachable live deployment (`https://zaviacasa.in/...`) or live rendered HTML outside this offline terminal sandbox.

---

## 16. Remaining Issues

- Pre-existing ESLint error in `src/components/storefront/AuthModalProvider.tsx:71`.
- Optional Google Merchant Return Policy / Shipping Details properties on `Offer` (`hasMerchantReturnPolicy`, `shippingDetails`) can be added in the future if needed, though omitted now so no unverified policy numbers are invented.

---

## 17. Items Requiring Live Production Verification

1. Run **Google Rich Results Test** on `https://zaviacasa.in/`, `https://zaviacasa.in/collections/<slug>`, and `https://zaviacasa.in/products/<slug>` after deployment.
2. Verify `https://zaviacasa.in/logo/logo.png` loads with `200 OK` for `Organization.logo`.
3. Verify rendered JSON-LD `<script type="application/ld+json">` blocks in live HTML source match expectations with zero duplicate schemas.
