# Zavia Casa — Phase 1 Technical SEO Implementation Report

**Date:** December 15, 2026  
**Project:** `zavia-casa` (`zavia-casa-web`)  
**Official Production Domain:** `https://zaviacasa.in`  
**Scope:** Phase 1 — Critical Technical SEO Fixes Only (Mobile Viewport, Duplicate Homepage H1, Canonical URLs & Domain Normalization, Search `noindex, follow`)

---

## 1. Implementation Summary

Phase 1 critical technical SEO fixes have been implemented across the Zavia Casa Next.js 16.5.0 App Router storefront while preserving all existing UI, layouts, styling, and business logic:

- Centralized the official canonical HTTPS domain (`https://zaviacasa.in`) via `getSiteUrl()` in `src/lib/env.ts` and replaced legacy `https://zaviacasa.com` fallbacks.
- Removed the restrictive `maximumScale: 1` viewport setting in `src/app/layout.tsx` to restore mobile pinch-to-zoom accessibility.
- Eliminated duplicate `<h1>` rendering in `src/components/storefront/HeroCarousel.tsx` when mobile-specific hero content is configured on Slide 0.
- Added absolute canonical URLs (`https://zaviacasa.in/...`) to `/`, `/shop`, `/collections`, `/collections/[slug]`, `/about`, `/contact`, and `/privacy-policy`.
- Configured `robots: { index: false, follow: true }` on `/search` (`src/app/(storefront)/search/page.tsx`).

---

## 2. Files Inspected

- `zavia-casa-complete-seo-audit.md`
- `src/lib/env.ts`
- `src/app/layout.tsx`
- `src/app/robots.ts`
- `src/app/sitemap.ts`
- `src/components/storefront/HeroCarousel.tsx`
- `src/app/(storefront)/page.tsx`
- `src/app/(storefront)/shop/page.tsx`
- `src/app/(storefront)/collections/page.tsx`
- `src/app/(storefront)/collections/[slug]/page.tsx`
- `src/app/(storefront)/products/[slug]/page.tsx`
- `src/app/(storefront)/about/page.tsx`
- `src/app/(storefront)/contact/page.tsx`
- `src/app/(storefront)/privacy-policy/page.tsx`
- `src/app/(storefront)/search/page.tsx`

---

## 3. Files Modified

| File | Purpose of Change |
| :--- | :--- |
| `src/lib/env.ts` | Added `OFFICIAL_SITE_URL = "https://zaviacasa.in"` and `getSiteUrl()` helper. |
| `src/app/layout.tsx` | Removed `maximumScale: 1` from `viewport`; updated `siteUrl` to `getSiteUrl()`. |
| `src/app/robots.ts` | Updated `siteUrl` to `getSiteUrl()` (uses `https://zaviacasa.in`). |
| `src/app/sitemap.ts` | Updated `siteUrl` to `getSiteUrl()` (uses `https://zaviacasa.in`). |
| `src/app/(storefront)/products/[slug]/page.tsx` | Updated `siteUrl` to `getSiteUrl()` for `Product` JSON-LD `Offer.url`. |
| `src/components/storefront/HeroCarousel.tsx` | Prevented duplicate `<h1>` in DOM when `hasMobileConfig` is active on Slide 0. |
| `src/app/(storefront)/page.tsx` | Added `metadata` with canonical `https://zaviacasa.in/`. |
| `src/app/(storefront)/shop/page.tsx` | Added canonical `https://zaviacasa.in/shop`. |
| `src/app/(storefront)/collections/page.tsx` | Added canonical `https://zaviacasa.in/collections`. |
| `src/app/(storefront)/collections/[slug]/page.tsx` | Added dynamic canonical `https://zaviacasa.in/collections/${collection.slug}`. |
| `src/app/(storefront)/about/page.tsx` | Added canonical `https://zaviacasa.in/about`. |
| `src/app/(storefront)/contact/page.tsx` | Added canonical `https://zaviacasa.in/contact`. |
| `src/app/(storefront)/privacy-policy/page.tsx` | Added canonical `https://zaviacasa.in/privacy-policy`. |
| `src/app/(storefront)/search/page.tsx` | Added `robots: { index: false, follow: true }`. |

---

## 4. Issues Successfully Fixed

1. **Mobile Viewport Pinch-to-Zoom Restriction (`maximumScale: 1`)** — Fixed.
2. **Duplicate `<h1>` on Homepage Hero (`HeroCarousel.tsx`)** — Fixed.
3. **Missing Canonical URLs on Public Storefront Routes (`/`, `/shop`, `/collections`, `/collections/[slug]`, `/about`, `/contact`, `/privacy-policy`)** — Fixed.
4. **Legacy `https://zaviacasa.com` Fallback Domain References** — Fixed (all fallbacks now use `https://zaviacasa.in` via `getSiteUrl()`).
5. **Missing `noindex, follow` on `/search`** — Fixed.

---

## 5. Changes Made in Each File

- **`src/lib/env.ts`**: Added `OFFICIAL_SITE_URL = "https://zaviacasa.in"` and `getSiteUrl()`, which returns `NEXT_PUBLIC_SITE_URL` (normalized to non-`www`, no trailing slash) if it is a valid `https://` non-localhost URL, or falls back to `https://zaviacasa.in`.
- **`src/app/layout.tsx`**: Removed `maximumScale: 1` from `export const viewport` (preserving `width: "device-width", initialScale: 1`) and switched `siteUrl` to `getSiteUrl()`.
- **`src/components/storefront/HeroCarousel.tsx`**: On Slide 0 when `hasMobileConfig` is enabled, the mobile headline (`sm:hidden`) renders as `<h2>` whenever a desktop `<h1>` is present, and only renders as `<h1>` if no desktop title exists—preserving identical styling while ensuring a single `<h1>` in the DOM.
- **`src/app/(storefront)/page.tsx`, `shop/page.tsx`, `collections/page.tsx`, `about/page.tsx`, `contact/page.tsx`, `privacy-policy/page.tsx`**: Added `alternates: { canonical: \`${siteUrl}/...\` }` to `export const metadata`.
- **`src/app/(storefront)/collections/[slug]/page.tsx`**: Updated `generateMetadata` to emit `alternates: { canonical: \`${siteUrl}/collections/${collection.slug}\` }` when the collection exists, and `"Collection Not Found"` when absent.
- **`src/app/(storefront)/search/page.tsx`**: Added `robots: { index: false, follow: true }` to `export const metadata`.
- **`src/app/robots.ts`, `src/app/sitemap.ts`, `src/app/(storefront)/products/[slug]/page.tsx`**: Switched inline domain fallback to `getSiteUrl()`.

---

## 6. Canonical URL Verification Results

| Route | Expected Canonical URL | Codebase Verification |
| :--- | :--- | :--- |
| `/` | `https://zaviacasa.in/` | **Verified in source** (`src/app/(storefront)/page.tsx`) |
| `/shop` | `https://zaviacasa.in/shop` | **Verified in source** (`src/app/(storefront)/shop/page.tsx`) |
| `/collections` | `https://zaviacasa.in/collections` | **Verified in source** (`src/app/(storefront)/collections/page.tsx`) |
| `/collections/[slug]` | `https://zaviacasa.in/collections/[slug]` | **Verified in source** (`src/app/(storefront)/collections/[slug]/page.tsx`) |
| `/about` | `https://zaviacasa.in/about` | **Verified in source** (`src/app/(storefront)/about/page.tsx`) |
| `/contact` | `https://zaviacasa.in/contact` | **Verified in source** (`src/app/(storefront)/contact/page.tsx`) |
| `/privacy-policy` | `https://zaviacasa.in/privacy-policy` | **Verified in source** (`src/app/(storefront)/privacy-policy/page.tsx`) |
| `/products/[slug]` | `https://zaviacasa.in/products/[slug]` | **Verified in source** (resolves via `metadataBase: new URL(getSiteUrl())`) |

---

## 7. Homepage H1 Verification

- Inspected `src/components/storefront/HeroCarousel.tsx`:
  - Slide 0 renders at most **one `<h1>`** in the DOM even when `hasMobileConfig` is true.
  - Slides 1+ render `<h2>`.
  - All other homepage sections (`CategorySection`, `PromoBanners`, `BestSellingSection`, `AllProductsSection`) render `<h2>`.

---

## 8. Search Page Indexing Verification

- Inspected `src/app/(storefront)/search/page.tsx`:
  - `metadata.robots` is set to `{ index: false, follow: true }`.
  - `/search` is **not** blocked in `src/app/robots.ts`, allowing search engines to crawl and observe the `noindex, follow` directive.

---

## 9. Mobile Viewport Verification

- Inspected `src/app/layout.tsx`:
  - `export const viewport: Viewport = { width: "device-width", initialScale: 1 }`.
  - `maximumScale: 1` is removed, enabling normal pinch-to-zoom on mobile devices.

---

## 10. TypeScript Results

- **Command:** `npx tsc --noEmit`
- **Result:** **Passed** (Exit Code `0`, zero TypeScript errors).

---

## 11. ESLint Results

- **Command:** `npm run lint`
- **Result:** **Failed** (Exit Code `1`) due to pre-existing issues outside Phase 1 scope:
  - `src/components/storefront/AuthModalProvider.tsx:71` — Error: `react-hooks/set-state-in-effect` (pre-existing).
  - `src/components/admin/ProductFormModal.tsx:28` — Warning: `'MAX_VARIANT_IMAGES' is defined but never used` (pre-existing).
  - `src/components/storefront/AuthForms.tsx:29` — Warning: `'router' is assigned a value but never used` (pre-existing).
- **Phase 1 Modified Files:** Zero lint errors or warnings introduced.

---

## 12. Production Build Results

- **Command:** `npm run build` (`next build` — Next.js 16.5.0 Turbopack)
- **Result:** **Passed** (Exit Code `0`, compiled in `2.5s`, TypeScript finished in `9.7s`, `45/45` static pages generated in `29.4s`).

---

## 13. Remaining Issues (Outside Phase 1 Scope)

- **Phase 2 / Phase 3 Items (Intentionally Deferred):**
  - `Organization`, `WebSite` (`SearchAction`), and `BreadcrumbList` JSON-LD structured data.
  - `brand` and `sku` additions to `Product` JSON-LD and meta description length capping on `/products/[slug]`.
  - Default `openGraph.images` and `twitter` card metadata across public routes.
  - Adding `/privacy-policy` to `src/app/sitemap.ts` and `src/app/robots.ts`.
  - Pre-existing ESLint error in `src/components/storefront/AuthModalProvider.tsx:71`.

---

## 14. Items Requiring Live Production Verification

Because this workspace runs in an offline sandbox without live production HTTP probing or Google Search Console access, the following items are **Not Verified** on live `https://zaviacasa.in` and must be verified post-deployment:

1. Live `https://zaviacasa.in` HTTP `200 OK` responses and `www.zaviacasa.in` → `https://zaviacasa.in` / `http://` → `https://` redirect behavior.
2. Rendered `<link rel="canonical" href="https://zaviacasa.in/..." />` tags in live HTML responses.
3. Rendered `<meta name="robots" content="noindex, follow" />` on `https://zaviacasa.in/search`.
4. Live `https://zaviacasa.in/robots.txt` and `https://zaviacasa.in/sitemap.xml` accessibility and domain consistency.
5. `NEXT_PUBLIC_SITE_URL=https://zaviacasa.in` value in the production Vercel environment variables.
6. Google Search Console URL Inspection and Lighthouse / PageSpeed Insights mobile usability & Core Web Vitals checks.
