# Zavia Casa — Complete Technical & On-Page SEO Audit Report

**Audit Date:** December 15, 2026  
**Project:** `zavia-casa` (`zavia-casa-web`)  
**Audit Scope:** Full-codebase, read-only technical, on-page, structured data, performance, mobile, security, and Google Search Console readiness audit.  
**Production Domain Reference:** Configured via `NEXT_PUBLIC_SITE_URL` (fallback in code: `https://zaviacasa.com`).

---

## 1. Executive Summary

Zavia Casa is built on a modern **Next.js 16.5.0 (App Router)** + **React 19.3.1** + **Supabase** + **Cloudinary** architecture with strong fundamentals for an e-commerce storefront: server-rendered/cached catalog pages (`"use cache"`), dynamic `sitemap.ts` and `robots.ts`, `noindex` directives on private/auth/checkout routes, `Product` JSON-LD on product detail pages, and `f_auto,q_auto` Cloudinary delivery optimization.

However, several **high-impact SEO gaps** currently limit its search visibility, rich-result eligibility, and Google Search Console readiness:
- **Missing Canonical URLs & Social Metadata** on almost all indexable pages except `/products/[slug]` (including `/`, `/shop`, `/collections`, `/collections/[slug]`, `/about`, `/contact`, and `/privacy-policy`).
- **Missing `Organization`, `WebSite`, and `BreadcrumbList` JSON-LD**, plus incomplete `Product` schema (`brand`, `sku`).
- **Duplicate `<h1>` elements** in `HeroCarousel.tsx` when mobile-specific hero content is configured on Slide 0.
- **Viewport pinch-to-zoom disabled (`maximumScale: 1`)** in `src/app/layout.tsx`, hurting mobile accessibility and Lighthouse/SEO mobile usability checks.
- **`/search` page is indexable** (missing `robots: { index: false, follow: true }`), and **`/privacy-policy` is omitted** from `sitemap.ts` and `robots.ts` `allow`.
- **Category pages (`/shop?category=...`)** rely on query parameters and client-side filtering rather than dedicated indexable `/categories/[slug]` routes with unique metadata and canonicals.

---

## 2. Project Architecture and Technology Stack

| Layer | Technology / Version | Verified Source |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.5.0` (App Router, `cacheComponents: true`, `partialPrefetching: true`, Turbopack) | `package.json`, `next.config.ts` |
| **UI Library** | React `19.3.1`, React DOM `19.3.1` | `package.json` |
| **Styling** | Tailwind CSS `4.3.3`, `@tailwindcss/turbopack`, `lucide-react` `1.87.0` | `package.json`, `src/app/globals.css` |
| **Backend / Database / Auth** | Supabase (`@supabase/supabase-js` `2.120.0`, `@supabase/ssr` `0.12.7`) | `package.json`, `src/lib/supabase/` |
| **Media / CDN** | Cloudinary (`res.cloudinary.com`, signed uploads, `f_auto,q_auto` delivery transforms) | `src/lib/cloudinary/index.ts`, `transform.ts` |
| **State / Validation** | `@tanstack/react-query` `5.108.5`, `zod` `4.6.7` | `package.json` |
| **Hosting / Cron** | Vercel (`vercel.json` cron for `/api/cron/cleanup-reservations`) | `vercel.json` |
| **Rendering Model** | Hybrid SSR + React `<Suspense>` streaming + `"use cache"` (`cacheLife("minutes")`, `cacheTag("catalog" / "settings")`) | `src/lib/catalog.ts`, `src/app/(storefront)/` |

### Route Inventory

| Route | Visibility / Intent | Rendering |
| :--- | :--- | :--- |
| `/` | Public, Indexable | SSR + `"use cache"` sections in `<Suspense>` |
| `/shop` | Public, Indexable (query params `?category=`, `?sort=`, `?size=`, `?price=`, `?page=`) | SSR + Client filtering (`ShopCatalogClient`) |
| `/collections` | Public, Indexable | SSR + `"use cache"` |
| `/collections/[slug]` | Public, Indexable (Dynamic) | SSR + `"use cache"` + `notFound()` |
| `/products/[slug]` | Public, Indexable (Dynamic) | SSR + `"use cache"` + `notFound()` |
| `/about` | Public, Indexable | SSR + `"use cache"` |
| `/contact` | Public, Indexable | SSR + `"use cache"` |
| `/privacy-policy` | Public, Indexable | Static / SSR |
| `/search` | Public utility (`?q=`) — **should be `noindex`** | SSR dynamic search |
| `/login`, `/register`, `/forgot-password`, `/reset-password` | Auth routes — `noindex` | SSR / Client |
| `/account`, `/account/orders/[id]`, `/checkout`, `/orders/confirmed`, `/orders/track` | Private / Transactional — `noindex` | Dynamic SSR (`connection()`) |
| `/cart` | Legacy route redirecting to `/shop` | Server `redirect("/shop")` |
| `/admin/*` | Private Admin Console — `noindex` | Dynamic SSR + Client |

---

## 3. Overall SEO Health Score (0–100)

| Category | Score | Max | Basis / Notes |
| :--- | :---: | :---: | :--- |
| **Technical SEO** | **12** | 20 | Strong Next.js 16 base & security headers; penalized for missing canonicals on 7+ public pages and `/search` indexability. |
| **On-Page SEO** | **13** | 20 | Good semantic headings on most pages; penalized for duplicate `<h1>` in `HeroCarousel.tsx`, missing homepage metadata, and query-only category filtering. |
| **Indexing & Crawlability** | **11** | 15 | Good `robots.ts` disallows & private `noindex`; penalized for `/search` lacking `noindex`, `/privacy-policy` missing from sitemap, and unverified live HTTP status. |
| **Performance & Mobile SEO** | **9** | 15 | Good font swap, Cloudinary preconnect & caching; penalized for `maximumScale: 1`, `images.unoptimized: true`, and **Not Verified** live CWV metrics. |
| **Structured Data** | **4** | 10 | Basic `Product` + `Offer` JSON-LD on PDP; missing `Organization`, `WebSite`, `BreadcrumbList`, `brand`, and `sku`. |
| **Image & Content SEO** | **7** | 10 | Good `alt` text coverage and WebP compression; penalized for `unoptimized: true` (no responsive `srcset`) and no image sitemap. |
| **Internal Linking & Structure** | **7** | 10 | Good header mega-menu & related products; penalized for missing PDP breadcrumbs and shallow category cross-linking. |
| **Total SEO Score** | **63** | **100** | **Solid foundation, requires targeted metadata, schema, canonical, and mobile accessibility fixes before GSC submission.** |

> **Verification Note:** Live production HTTP responses, Core Web Vitals (LCP, INP, CLS), and Google Search Console indexing data are **Not Verified** in this offline, read-only codebase audit.

---

## 4. Technical SEO Findings

| Issue | Affected File / Route | Current Implementation | SEO Problem & Impact | Recommended Solution | Priority |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **Missing Canonical URLs on Public Pages** | `/`, `/shop`, `/collections`, `/collections/[slug]`, `/about`, `/contact`, `/privacy-policy` | Only `products/[slug]/page.tsx` defines `alternates.canonical`. | Search engines may index query variants (`/shop?sort=...`, UTM params) as duplicate pages. | Add `alternates: { canonical: "..." }` to every public page's `metadata` / `generateMetadata`. | **High** |
| **`/search` Page Lacks `noindex`** | `src/app/(storefront)/search/page.tsx` | Exports `metadata` without `robots`. | Internal search result pages (`/search?q=...`) can be indexed, wasting crawl budget and creating thin content. | Set `robots: { index: false, follow: true }` on `/search`. | **High** |
| **Hardcoded Fallback Domain in Multiple Files** | `src/app/layout.tsx`, `robots.ts`, `sitemap.ts`, `products/[slug]/page.tsx` | Each file duplicates `process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") \|\| "https://zaviacasa.com"`. | Risk of domain mismatch if env var is unset or differs across environments. | Centralize `getSiteUrl()` in a shared helper. | **Low** |
| **ESLint Error in `AuthModalProvider.tsx`** | `src/components/storefront/AuthModalProvider.tsx:71` | `react-hooks/set-state-in-effect` error fails `npm run lint`. | Blocks clean CI/CD production checks. | Defer or refactor `syncAuthState()` in `useEffect` (note: out of SEO scope, fix separately). | **Medium** |

---

## 5. Metadata Audit Results

| Route | Title Present | Description Present | Canonical | OG / Twitter | Issues |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `/` (`src/app/(storefront)/page.tsx`) | Inherited from root | Inherited from root | Missing | Root OG only (no `og:image`, no `twitter`) | No dedicated homepage `metadata` export. |
| `/shop` (`shop/page.tsx`) | `"Shop All"` | Yes (91 chars) | Missing | Missing | Query-filtered views (`?category=...`) share static title/description. |
| `/collections` (`collections/page.tsx`) | `"Collections"` | Yes (81 chars) | Missing | Missing | Missing `alternates.canonical` and `openGraph`. |
| `/collections/[slug]` | Dynamic (`collection.name`) | `collection?.description ?? undefined` | Missing | Missing | Missing fallback description, `canonical`, `openGraph`, and `notFound()` metadata check. |
| `/products/[slug]` | Dynamic (`product.name`) | Raw `product.description` | Present (`/products/${slug}`) | OG present (no `twitter`) | `product.description` is not truncated to ~155–160 chars; missing `twitter` card. |
| `/about` | `"About"` | Yes (71 chars) | Missing | Missing | Missing `canonical` and `openGraph`. |
| `/contact` | `"Contact Us"` | Yes (91 chars) | Missing | Missing | Missing `canonical` and `openGraph`. |
| `/privacy-policy` | `"Privacy Policy"` | Yes (69 chars) | Missing | Missing | Missing `canonical` and `openGraph`. |

---

## 6. URL and Canonical Audit

- **URL Cleanliness:** Storefront URLs are lowercase, hyphenated, and extensionless (`/products/modal-hijab-beige`, `/collections/summer-edit`). No trailing-slash inconsistencies were found in internal `<Link>` targets.
- **Query Parameter Handling:** `/shop` uses `?category=`, `?size=`, `?price=`, `?sort=`, `?featured=`, `?page=` purely client-side (`ShopCatalogClient.tsx`). Without `alternates.canonical: "/shop"` (or dedicated `/categories/[slug]` routes), parameterized URLs linked from elsewhere (e.g., `CategorySection` linking to `/shop?category=${cat.slug}`) risk duplicate indexing or missing dedicated category landing pages.
- **Redirect Behavior:** `/cart` (`src/app/(storefront)/cart/page.tsx`) executes a server `redirect("/shop")` (307 temporary redirect in Next.js by default; `permanentRedirect` is 308 if permanent). No redirect loops were detected in `src/lib/supabase/middleware.ts`.

---

## 7. Sitemap and Robots.txt Audit

### `src/app/sitemap.ts`
- **Included:** `/`, `/shop`, `/collections`, `/about`, `/contact`, dynamic `/collections/[slug]` (limit 100), dynamic `/products/[slug]` (limit 500).
- **Issues:**
  1. **Missing `/privacy-policy`** from `staticRoutes`.
  2. **Hard limits (`100` collections, `500` products)** will silently drop URLs if the catalog grows beyond 500 products.
  3. **No category URLs** (because categories currently live on `/shop?category=...` rather than `/categories/[slug]`).
  4. **Static routes lack `lastModified`**.

### `src/app/robots.ts`
- **Rules:** `User-agent: *`, explicitly allows `["/", "/shop", "/collections", "/products", "/about", "/contact"]` and disallows `["/admin", "/account", "/checkout", "/cart", "/orders", "/api", "/auth", "/login", "/register", "/forgot-password", "/reset-password"]`.
- **Sitemap:** Declares `${siteUrl}/sitemap.xml`.
- **Issues:**
  1. `/privacy-policy` is omitted from the explicit `allow` array.
  2. `/search` is not disallowed (or better, kept crawlable with `noindex` meta tag so Google drops it if discovered).

---

## 8. Indexing Readiness

| Check | Status | Details |
| :--- | :--- | :--- |
| Private/Admin `noindex` | **Pass** | `/admin`, `/account`, `/checkout`, `/orders/confirmed`, `/orders/track`, `/login`, `/register`, `/forgot-password`, `/reset-password` all have `robots: { index: false, follow: false }` and are disallowed in `robots.ts`. |
| Search Route `noindex` | **Fail** | `/search` (`src/app/(storefront)/search/page.tsx`) has no `robots` directive. |
| 404 Handling | **Pass** | `/products/[slug]` and `/collections/[slug]` invoke `notFound()` when inactive or missing. |
| Live HTTP Status Codes | **Not Verified** | Offline read-only audit; live server responses not probed. |

---

## 9. On-Page SEO Findings

### 9.1 Heading Structure
- **Duplicate `<h1>` on Homepage (`src/components/storefront/HeroCarousel.tsx:136,170`):** When `hasMobileConfig` is true for Slide 0, both the mobile `<h1 className="... sm:hidden">` and desktop `<h1 className="hidden sm:block ...">` are rendered in the DOM simultaneously. Search engines parse raw HTML and see two `<h1>` tags.
- **Fallback Homepage `<h1>`:** If no hero banners exist in Supabase, the homepage has **zero `<h1>` tags** (since `CategorySection`, `BestSellingSection`, `AllProductsSection` all use `<h2>`).
- **Other Public Pages:** `/shop`, `/collections`, `/collections/[slug]`, `/products/[slug]`, `/about`, `/contact`, `/privacy-policy` each render a single semantic `<h1>`.

### 9.2 Content Quality
- **Product & Collection Pages:** Content is driven by Supabase (`name`, `description`, `product_features`, `variants`). Quality depends on admin-entered descriptions.
- **Category Landing Content:** Because categories route to `/shop?category=<slug>`, there is no dedicated category SEO copy, heading, or canonical landing URL per category.

---

## 10. Image SEO Findings

- **Alt Attributes:** Good coverage across `ProductCard.tsx`, `ProductDetailClient.tsx`, `CategorySection.tsx`, `CollectionsPage`, and `HeroCarousel.tsx`. However, `HeroCarousel.tsx` and `PromoBanners.tsx` can fall back to generic alt text if `imageAlt` is left blank in Admin.
- **Optimization & Format:** Product images are compressed client-side to WebP (`1600px`, `0.90` quality) on upload, and `optimizeCloudinaryUrl()` injects `f_auto,q_auto,w_${width},c_limit`.
- **Responsive `srcset` Disabled (`next.config.ts:27`):** `images: { unoptimized: true }` disables Next.js responsive image `srcset` generation, serving a single fixed Cloudinary width per component regardless of device DPR/screen size.
- **Priority / LCP:** `HeroCarousel.tsx` sets `priority={slideIdx === 0}` on Slide 0 images.

---

## 11. Structured Data Audit

| Schema Type | Current Status | Findings |
| :--- | :--- | :--- |
| **Product & Offer** | Implemented on `/products/[slug]` (`products/[slug]/page.tsx:73-88`) | Valid JSON-LD with `name`, `description`, `image`, `offers` (`url`, `priceCurrency: "INR"`, `price`, `availability`). **Missing:** `brand` (`Brand`), `sku`, `itemCondition`, `priceValidUntil`. |
| **Organization** | **Missing** | No `Organization` or `OnlineStore` JSON-LD on `/` or root layout (`name`, `url`, `logo`, `sameAs`, `contactPoint`). |
| **WebSite** | **Missing** | No `WebSite` JSON-LD with `SearchAction` (`target: "${siteUrl}/search?q={search_term_string}"`). |
| **BreadcrumbList** | **Missing** | No `BreadcrumbList` JSON-LD on `/products/[slug]` or `/collections/[slug]`. |
| **AggregateRating / Review** | Not Present (Correct) | Correctly omitted since no visible customer review system exists. |

---

## 12. Open Graph and Social Metadata

- **Root Layout (`src/app/layout.tsx:37-44`):** Sets `openGraph.type`, `siteName`, `title`, `description`, `url`, but **no default `openGraph.images`** and **no `twitter` card metadata**.
- **Product Detail Page (`products/[slug]/page.tsx:37-44`):** Sets `openGraph` with product image (`1200px`), `title`, `description`, `url`, but **no `twitter` card**.
- **All Other Public Pages (`/`, `/shop`, `/collections`, `/collections/[slug]`, `/about`, `/contact`, `/privacy-policy`):** Missing page-specific `openGraph` and `twitter` metadata.

---

## 13. Internal Linking Audit

- **Header (`Header.tsx`):** Strong top-level navigation (`Shop`, `Collections`, category mega-menu, `About`, `Contact`, search).
- **Footer (`Footer.tsx`):** Links to `/about`, `/shop`, `/privacy-policy`, `/contact`, and external WhatsApp / Maps / Instagram.
- **Breadcrumbs:** Missing visible breadcrumb navigation on `/products/[slug]` and `/shop` filtered views. `/collections/[slug]` has a single `"Back to Collections"` link.
- **Orphan Pages:** `/privacy-policy` is linked in the footer (not orphaned), but missing from `sitemap.ts`.

---

## 14. Performance and Core Web Vitals

| Signal | Observation (Code-Level) | Status / Impact |
| :--- | :--- | :--- |
| **Live CWV (LCP, INP, CLS)** | No live Lighthouse / CrUX run in offline audit | **Not Verified** |
| **Image Delivery** | Cloudinary `f_auto,q_auto` + `<link rel="preconnect" href="https://res.cloudinary.com">` + `priority` on hero | Good LCP foundation; `unoptimized: true` limits responsive `srcset`. |
| **Fonts** | `next/font/google` (`Cormorant_Garamond`, `Plus_Jakarta_Sans`) with `display: "swap"` | Good (prevents FOIT). |
| **Caching** | `"use cache"` with `cacheLife("minutes")` + `staleTimes` in `next.config.ts` | Fast repeat server renders & low Supabase load. |
| **Initial Client JS / Hydration** | `CartProvider` & `AuthModalProvider` skip auth/cart network calls for guests without `sb-` cookies; `PreIntroSplash` holds `750ms` on first session visit | Good; `750ms` splash still slightly delays FCP/LCP perception on first session load. |

---

## 15. Mobile SEO and Accessibility

- **Critical Mobile Issue (`src/app/layout.tsx:23-27`):** `viewport` sets `maximumScale: 1`, which disables pinch-to-zoom for mobile users and triggers Lighthouse Accessibility/Mobile SEO warnings.
- **Responsive Design:** Tailwind responsive grids (`grid-cols-2 lg:grid-cols-4`), mobile filter bottom sheet (`ShopMobileFilterDrawer`), mobile menu drawer, and mobile footer accordion are well implemented.
- **Semantic HTML & ARIA:** Good use of `aria-label`, `aria-expanded`, `aria-controls`, and `<nav>` landmarks.

---

## 16. Security and Production Configuration

- **Security Headers (`next.config.ts:3-15`):** `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Strict-Transport-Security` (2 years, `includeSubDomains; preload`) are all configured.
- **Environment Configuration:** `NEXT_PUBLIC_SITE_URL` is confirmed present and non-empty in `.env.local` (exact value not exposed). No secrets or keys are leaked in public metadata.
- **Admin & Auth Isolation:** `/admin/*` and `/account/*` are protected by `src/lib/supabase/middleware.ts` and server auth guards, and marked `noindex`.

---

## 17. Google Search Console Readiness

| Readiness Criterion | Codebase Verification | Live Production / GSC Verification |
| :--- | :--- | :--- |
| Canonical Domain (`NEXT_PUBLIC_SITE_URL`) | Configured in `.env.local` | **Not Verified** |
| HTTPS & Redirects | HSTS header configured; no redirect loops in code | **Not Verified** |
| `robots.txt` Accessibility | Implemented at `src/app/robots.ts` | **Not Verified** |
| `sitemap.xml` Accessibility | Implemented at `src/app/sitemap.ts` | **Not Verified** |
| Homepage & Key Page Metadata | Partial (missing canonicals & OG images) | **Not Verified** |
| Structured Data Validity | Partial (`Product` only; missing `Organization`, `BreadcrumbList`) | **Not Verified** |

---

## 18. Automated Validation Results

| Command | Result | Details |
| :--- | :--- | :--- |
| `npx tsc --noEmit` | **Passed** (Exit Code `0`) | Zero TypeScript errors across the entire project. |
| `npm run lint` | **Failed** (Exit Code `1`) | 1 error (`AuthModalProvider.tsx:71` `react-hooks/set-state-in-effect`), 2 warnings (`ProductFormModal.tsx:28` unused `MAX_VARIANT_IMAGES`, `AuthForms.tsx:29` unused `router`). |
| `git status` / File Integrity | **Verified Read-Only** | Zero existing project files were modified during this audit. |

---

## 19. Critical Issues

| # | Issue Title | Affected File / Route | Recommended Solution |
| :---: | :--- | :--- | :--- |
| 1 | **Pinch-to-Zoom Disabled (`maximumScale: 1`)** | `src/app/layout.tsx` | Remove `maximumScale: 1` from `export const viewport` to pass mobile accessibility and usability checks. |
| 2 | **Duplicate `<h1>` on Homepage Hero** | `src/components/storefront/HeroCarousel.tsx` | Render only one `<h1>` on Slide 0 (or use a single responsive `<h1>` element) instead of separate mobile and desktop `<h1>` tags in the DOM. |
| 3 | **Missing Canonical URLs on Core Public Pages** | `/`, `/shop`, `/collections`, `/collections/[slug]`, `/about`, `/contact`, `/privacy-policy` | Add `alternates: { canonical: "..." }` to all public route `metadata` / `generateMetadata` exports. |

---

## 20. High-Priority Issues

| # | Issue Title | Affected File / Route | Recommended Solution |
| :---: | :--- | :--- | :--- |
| 1 | **`/search` Route Missing `noindex`** | `src/app/(storefront)/search/page.tsx` | Add `robots: { index: false, follow: true }` to `metadata`. |
| 2 | **Missing `Organization` & `WebSite` JSON-LD** | `src/app/layout.tsx` or `src/app/(storefront)/page.tsx` | Add valid `Organization` and `WebSite` (`SearchAction`) JSON-LD schema. |
| 3 | **Missing `BreadcrumbList` Schema & PDP Breadcrumbs** | `src/app/(storefront)/products/[slug]/page.tsx`, `collections/[slug]/page.tsx` | Add visible breadcrumb navigation and `BreadcrumbList` JSON-LD. |
| 4 | **Incomplete `Product` Schema & Unbounded Description** | `src/app/(storefront)/products/[slug]/page.tsx` | Add `brand` (`Zavia Casa`), `sku` (from primary variant), and truncate meta `description` to ~155–160 characters. |
| 5 | **Missing Default Open Graph Image & Twitter Cards** | `src/app/layout.tsx` & public pages | Add default `openGraph.images` (1200×630) and `twitter: { card: "summary_large_image" }`. |

---

## 21. Medium-Priority Issues

| # | Issue Title | Affected File / Route | Recommended Solution |
| :---: | :--- | :--- | :--- |
| 1 | **`/privacy-policy` Missing from Sitemap & Robots Allow** | `src/app/sitemap.ts`, `src/app/robots.ts` | Add `/privacy-policy` to `staticRoutes` in `sitemap.ts` and `allow` in `robots.ts`. |
| 2 | **Sitemap Row Caps (`100` / `500`)** | `src/app/sitemap.ts` | Increase or paginate queries if catalog exceeds 500 products. |
| 3 | **Query-Only Category URLs (`/shop?category=...`)** | `src/app/(storefront)/shop/page.tsx` | Consider dedicated `/categories/[slug]` routes (or keep canonical `/shop` while linking categories cleanly). |
| 4 | **`images: { unoptimized: true }` in Next.js Config** | `next.config.ts` | Evaluate enabling a custom Cloudinary loader so `<Image>` generates responsive `srcset` widths automatically. |
| 5 | **ESLint Error in `AuthModalProvider.tsx`** | `src/components/storefront/AuthModalProvider.tsx` | Fix `react-hooks/set-state-in-effect` so `npm run lint` passes cleanly. |

---

## 22. Low-Priority Improvements

- Centralize `getSiteUrl()` into `src/lib/env.ts` instead of repeating `process.env.NEXT_PUBLIC_SITE_URL || "https://zaviacasa.com"` across 4 files.
- Add `lastModified` to static routes in `sitemap.ts` and consider image sitemap entries for key products.
- Use `permanentRedirect("/shop")` (`308`) instead of `redirect("/shop")` (`307`) in `src/app/(storefront)/cart/page.tsx` if `/cart` is permanently retired.
- Ensure admin-uploaded hero/promo banners always include descriptive `imageAlt` text.

---

## 23. Recommended SEO Implementation Roadmap

1. **Phase 1 — Quick Technical & Indexing Fixes (Day 1)**
   - Remove `maximumScale: 1` in `src/app/layout.tsx`.
   - Fix duplicate `<h1>` in `HeroCarousel.tsx`.
   - Add `robots: { index: false, follow: true }` to `/search`.
   - Add `alternates.canonical`, `openGraph`, and `twitter` metadata to all public pages.
   - Add `/privacy-policy` to `sitemap.ts` and `robots.ts`.
2. **Phase 2 — Structured Data & Rich Results (Day 2)**
   - Add `Organization` and `WebSite` JSON-LD to the storefront/homepage.
   - Enhance `Product` JSON-LD with `brand` and `sku`, and add `BreadcrumbList` JSON-LD + visible breadcrumbs on `/products/[slug]` and `/collections/[slug]`.
3. **Phase 3 — Production Verification & Google Search Console (Post-Deploy)**
   - Run Lighthouse / PageSpeed Insights on live production URLs (`/`, `/shop`, `/products/[slug]`) to measure actual LCP, INP, and CLS.
   - Verify `https://<production-domain>/robots.txt` and `https://<production-domain>/sitemap.xml` return `200 OK`.
   - Submit `sitemap.xml` in Google Search Console and validate `Product` / `BreadcrumbList` in Google Rich Results Test.

---

## 24. Final SEO Readiness Verdict

**Verdict: Conditionally Ready (Score: 63 / 100 — Not Yet Optimal for Google Search Console Submission).**  
Zavia Casa has a clean Next.js 16 + Supabase + Cloudinary foundation, solid private-route `noindex` protection, and working `robots.ts`/`sitemap.ts` endpoints. Resolving the **3 Critical** and **5 High-Priority** issues above (especially `maximumScale: 1`, duplicate `<h1>`, missing canonicals, `/search` `noindex`, and `Organization`/`BreadcrumbList` schema) will bring the storefront to full production SEO readiness.
