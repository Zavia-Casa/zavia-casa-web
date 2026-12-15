# Zavia Casa — Phase 3 Sitemap, Robots.txt & Google Indexing Optimization Report

**Date:** December 15, 2026  
**Project:** `zavia-casa` (`zavia-casa-web`)  
**Official Production Domain:** `https://zaviacasa.in`  
**Scope:** Phase 3 — XML Sitemap, `robots.txt`, Indexability Audit & Google Search Console Readiness

---

## 1. Implementation Summary

Phase 3 sitemap, `robots.txt`, and crawl/indexability optimizations have been implemented using the centralized `getSiteUrl()` helper (`https://zaviacasa.in`):

- Added `/privacy-policy` to `src/app/sitemap.ts` and `src/app/robots.ts` `allow` rules.
- Cached dynamic sitemap database queries in `src/app/sitemap.ts` using `"use cache"` (`cacheLife("minutes")`, `cacheTag("catalog")`) so `/sitemap.xml` prerenders cleanly (`1m` revalidate / `1h` expire) without hitting Supabase on every crawler request.
- Raised dynamic sitemap query limits (`1000` active collections, `5000` active products), added deterministic `updated_at` ordering, URL deduplication, empty-slug filtering, and safe `lastModified` validation (preventing invalid or future dates).
- Verified zero conflicts between `robots.txt`, page-level `robots` metadata (`noindex`), canonical URLs, and sitemap entries.

---

## 2. Files Inspected

- `zavia-casa-complete-seo-audit.md`
- `zavia-casa-phase-1-technical-seo-report.md`
- `zavia-casa-phase-2-metadata-social-seo-report.md`
- `src/app/sitemap.ts`
- `src/app/robots.ts`
- `src/lib/env.ts`
- `src/app/(storefront)/` routes (all public, search, auth, transactional, and redirect routes)
- `src/app/admin/` routes

---

## 3. Files Modified

| File | Purpose |
| :--- | :--- |
| `src/app/sitemap.ts` | Added `/privacy-policy`, `"use cache"` (`cacheLife("minutes")`, `cacheTag("catalog")`), `1000`/`5000` limits, deterministic ordering, URL deduplication, and `toSafeLastModified()`. |
| `src/app/robots.ts` | Added `/privacy-policy` to `allow` list alongside existing public routes; kept `/search` crawlable so `noindex, follow` is respected. |

---

## 4. Sitemap Changes (`src/app/sitemap.ts`)

1. **Added `/privacy-policy`** (`changeFrequency: "yearly"`, `priority: 0.3`) to `staticRoutes`.
2. **Cached Dynamic Queries**: Extracted `getSitemapDynamicRecords()` with `"use cache"`, `cacheLife("minutes")`, and `cacheTag("catalog")`.
3. **Scalability & Hygiene**:
   - Increased active `collections` limit from `100` to `1000` and active `products` limit from `500` to `5000`, ordered by `updated_at DESC`.
   - Filtered out empty slugs and deduplicated URLs using a `Set<string>`.
   - Added `toSafeLastModified()` to validate timestamps and reject invalid or future dates.
   - Excluded all `noindex`, auth, checkout, cart, order tracking, search, and admin routes.

---

## 5. Robots.txt Changes (`src/app/robots.ts`)

- **Allowed:** `["/", "/shop", "/collections", "/products", "/about", "/contact", "/privacy-policy"]` (all CSS/JS `/_next/static/*` and public images remain crawlable).
- **Disallowed:** `["/admin", "/account", "/checkout", "/cart", "/orders", "/api", "/auth", "/login", "/register", "/forgot-password", "/reset-password"]`.
- **Search Route:** `/search` is intentionally **not** disallowed in `robots.txt` so Googlebot can crawl it and honor its `noindex, follow` meta tag.
- **Sitemap Declaration:** `https://zaviacasa.in/sitemap.xml`.

---

## 6. Route-Level Indexability Table

| Route | Expected HTTP Status | Canonical URL | Robots Directive | In Sitemap? | Indexability Verdict |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `/` | `200` | `https://zaviacasa.in/` | `index, follow` (default) | Yes | **Indexable** |
| `/shop` | `200` | `https://zaviacasa.in/shop` | `index, follow` (default) | Yes | **Indexable** |
| `/collections` | `200` | `https://zaviacasa.in/collections` | `index, follow` (default) | Yes | **Indexable** |
| `/collections/[slug]` (active) | `200` | `https://zaviacasa.in/collections/[slug]` | `index, follow` (default) | Yes | **Indexable** |
| `/products/[slug]` (active) | `200` | `https://zaviacasa.in/products/[slug]` | `index, follow` (default) | Yes | **Indexable** |
| `/about` | `200` | `https://zaviacasa.in/about` | `index, follow` (default) | Yes | **Indexable** |
| `/contact` | `200` | `https://zaviacasa.in/contact` | `index, follow` (default) | Yes | **Indexable** |
| `/privacy-policy` | `200` | `https://zaviacasa.in/privacy-policy` | `index, follow` (default) | Yes | **Indexable** |
| `/search` | `200` | `https://zaviacasa.in/search` (if queried) | `noindex, follow` | No | **Non-Indexable (Correct)** |
| `/cart` | `307` → `/shop` | N/A (redirects) | Disallowed in `robots.txt` | No | **Non-Indexable (Correct)** |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | `200` | None | `noindex, nofollow` + Disallowed | No | **Non-Indexable (Correct)** |
| `/account`, `/account/orders/[id]`, `/checkout`, `/orders/*` | `200` / `307` | None | `noindex, nofollow` + Disallowed | No | **Non-Indexable (Correct)** |
| `/admin/*` | `200` / `307` | None | `noindex, nofollow` + Disallowed | No | **Non-Indexable (Correct)** |

---

## 7. Dynamic Route Verification

- **`/products/[slug]`**: Only `is_active = true` products are queried in `sitemap.ts` and `getActiveProductBySlug()`; inactive/missing slugs trigger `notFound()` (`404`) and `robots: { index: false, follow: false }`.
- **`/collections/[slug]`**: Only `is_active = true` collections are queried in `sitemap.ts` and `getCollectionBySlug()`; inactive/missing slugs trigger `notFound()` (`404`) and `robots: { index: false, follow: false }`.

---

## 8. Canonical Consistency Results

- Every URL emitted in `src/app/sitemap.ts` matches its exact page-level `alternates.canonical` (`https://zaviacasa.in/...`).
- Zero `noindex` or redirecting URLs (`/search`, `/cart`, `/login`, `/checkout`, `/account`, `/admin`) are present in `sitemap.ts`.

---

## 9. Live Production Verification Results

- **Web Search (`site:zaviacasa.in`):** Returned only external references (e.g., YouTube videos mentioning `www.zaviacasa.in`); no indexed pages from `zaviacasa.in` were returned in search results.
- **Direct Live HTTP Checks (`https://zaviacasa.in`, `https://zaviacasa.in/robots.txt`, `https://zaviacasa.in/sitemap.xml`):** **Not Verified** — outbound HTTP/curl requests are blocked in this offline terminal sandbox. Live status codes, `www` → non-`www` redirects, HTTP → HTTPS redirects, and live XML/HTML output must be verified after deployment.

---

## 10. Google Search Console Readiness

- **Codebase Readiness:** **Ready for deployment and GSC submission** once deployed with `NEXT_PUBLIC_SITE_URL=https://zaviacasa.in`.
- **GSC Account Status:** **Not Verified** (no Google Search Console account access in this environment).

---

## 11. TypeScript Results

- **Command:** `npx tsc --noEmit`
- **Result:** **Passed** (Exit Code `0`, zero errors).

---

## 12. ESLint Results

- **Command:** `npm run lint`
- **Result:** **Failed** (Exit Code `1`) solely due to pre-existing issues outside Phase 3 scope:
  - `src/components/storefront/AuthModalProvider.tsx:71` — Error: `react-hooks/set-state-in-effect` (pre-existing).
  - `src/components/admin/ProductFormModal.tsx:28` — Warning: `'MAX_VARIANT_IMAGES' is defined but never used` (pre-existing).
  - `src/components/storefront/AuthForms.tsx:29` — Warning: `'router' is assigned a value but never used` (pre-existing).
- **Phase 3 Modified Files (`sitemap.ts`, `robots.ts`):** Zero lint errors or warnings.

---

## 13. Production Build Results

- **Command:** `npm run build` (`next build` — Next.js 16.5.0 Turbopack)
- **Result:** **Passed** (Exit Code `0`, `45/45` static pages generated, including `○ /robots.txt` and `○ /sitemap.xml` with `1m` revalidate / `1h` expire).

---

## 14. Remaining Issues

- Pre-existing ESLint error in `src/components/storefront/AuthModalProvider.tsx:71`.
- Phase 4 / future enhancements (not started in Phase 3): `Organization`, `WebSite`, and `BreadcrumbList` JSON-LD structured data; `brand` and `sku` in `Product` schema; dedicated `1200×630` default OG image asset.

---

## 15. Exact Manual Actions Required Before Sitemap Submission

1. **Deploy Latest Build** to Vercel with `NEXT_PUBLIC_SITE_URL=https://zaviacasa.in` configured in production environment variables.
2. **Verify Domain Redirects in Browser / Curl:** Confirm `http://zaviacasa.in`, `http://www.zaviacasa.in`, and `https://www.zaviacasa.in` all redirect (`301`/`308`) to `https://zaviacasa.in`.
3. **Verify Live Endpoints:** Open `https://zaviacasa.in/robots.txt` and `https://zaviacasa.in/sitemap.xml` and confirm `200 OK` and valid XML with `https://zaviacasa.in/...` URLs.
4. **Verify Ownership in Google Search Console** for the `https://zaviacasa.in` Domain property (via DNS TXT record).
5. **Submit Sitemap:** In Google Search Console → *Sitemaps*, submit `https://zaviacasa.in/sitemap.xml` and run *URL Inspection* on `/`, `/shop`, `/collections`, and a sample `/products/[slug]`.
