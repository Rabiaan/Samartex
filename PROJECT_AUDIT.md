# Samar Tex — Existing Codebase Audit (`PROJECT_AUDIT.md`)

**Audit Date**: 2026-11-28  
**Audit Method**: Static inspection of all repository source files, database migrations, scripts, assets, `npm run lint` (`tsc --noEmit`), `npm run build` (`vite build`), `npm run test:security`, and `bun audit`. **No application code was modified.**  
**Scope Rule**: Every finding below separates **Confirmed from code** from **Assumption**.

---

## Executive Summary & Critical Stack Mismatch

* **Confirmed from code**:
  * This repository is **not** Next.js and **not** MySQL. It is a **React 19 + Vite 8 client-side SPA** (`react-router-dom` v7) paired with a custom **Express 4 (`server.ts`)** backend and optional **Supabase (PostgreSQL + Auth + Storage)** integration (`package.json`, `vite.config.ts`, `server.ts`, `src/App.tsx`, `supabase/migrations/001_initial_schema.sql`).
  * No `next.config.*`, no `app/` or `pages/` Next.js router directories, and no MySQL driver/ORM (`mysql2`, `prisma`, `drizzle-orm`) exist in `package.json` or the filesystem.
  * Currently, **no `.env` file exists** on disk (only `.env.example`). Because `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are unset, the running app operates in **in-memory fallback mode** inside `server.ts` using seed data from `scripts/seed-data.ts` (`3` catalogs, `24` colors, `72` designs) and dynamically generated WebP placeholder textures via `sharp`.
  * The **homepage (`src/pages/HomePage.tsx`) is 100% hardcoded** (`src/data/catalog.ts`) and still implements a **Shopping Cart + Checkout + PKR (`Rs`) pricing flow** (`src/App.tsx`, `src/components/DrawersAndModals.tsx`), contradicting the stated product rule (*"Ordering is via WhatsApp, with no cart"*). Meanwhile, `/catalogs/*` implements the **4-tier WhatsApp-only fabric catalog** (`Categories -> Catalogs -> Colors -> Designs`).

---

## 1. Inventory

### 1.1 Folder Structure (Confirmed from filesystem)

```text
/
├── .env.example                       # Env var template (not .env)
├── .gitignore                         # Ignores node_modules/, dist/, .env* (!.env.example)
├── INSTRUCTIONS.md                    # Setup, seed, bulk-import & admin docs
├── README.md                          # Repo overview
├── SECURITY_REPORT.md                 # Prior 11-control security audit report
├── walkthrough.md                     # Prior security PoC walkthrough
├── bun.lock                           # Bun lockfile (no package-lock.json)
├── index.html                         # SPA HTML shell + Google Fonts links
├── metadata.json                      # App metadata ("Samar Tex")
├── package.json                       # Scripts & dependencies
├── tsconfig.json                      # TS compiler options (noEmit: true)
├── vite.config.ts                     # Vite 8 config + custom src/assets copy plugin
├── server.ts                          # Express server (API, media gen, sitemap, static/Vite)
├── public/
│   └── assets/
│       ├── aistudio/                  # 3 large reference screenshots (12.4 MB total)
│       └── images/                    # 21 site images (2.6 MB total)
├── scripts/
│   ├── bulk-import.ts                 # CLI batch WebP converter -> Supabase Storage + DB
│   ├── seed-data.ts                   # Static seed dataset (4 cats, 3 catalogs, 24 colors, 72 designs)
│   ├── seed.ts                        # CLI seeder -> Supabase Postgres
│   └── test-rls.ts                    # Static SQL RLS & magic-byte verification script
├── server/
│   └── security/
│       ├── botProtection.ts           # Honeypot, min-time check, Turnstile/hCaptcha
│       ├── headers.ts                 # CSP, HSTS, CORS allowlist, HttpOnly cookie helpers
│       ├── rateLimiter.ts             # Sliding-window limiter (Upstash REST + memory fallback)
│       ├── schemas.ts                 # Zod schemas for queries, params, forms, CRUD, uploads
│       ├── totp.ts                    # RFC 6238 TOTP 2FA verifier
│       └── uploadValidator.ts         # 10 MB limit, extension + magic bytes, SVG blocking
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql     # 6 tables, indexes, is_admin(), RLS, 2 storage buckets
│       └── 002_security_hardening.sql # Incremental RLS & bucket hardening migration
└── src/
    ├── App.tsx                        # BrowserRouter, Cart/Wishlist/Favorites/InfoModal shell
    ├── main.tsx                       # React root + optional Typekit loader
    ├── index.css                      # Tailwind v4 import + font utility classes
    ├── assets/images/                 # 1 unused image (476 KB)
    ├── components/                    # 18 UI & modal/drawer/motion components
    ├── data/catalog.ts                # Hardcoded homepage featured products, categories, testimonials
    ├── lib/
    │   ├── catalogApi.ts              # Dual-mode fetcher (Supabase client OR Express /api/catalog/*)
    │   ├── favorites.ts               # localStorage favorites store + Zod validation + hook
    │   ├── supabase.ts                # Browser Supabase client initialization
    │   ├── urlSafety.ts               # Safe URL sanitizer for image sources
    │   └── whatsapp.ts                # wa.me URL builders with encodeURIComponent
    ├── pages/                         # 8 route pages
    └── types/catalog.ts               # TypeScript domain interfaces & slugifyValue()
```

### 1.2 Framework, Versions & Router Type (Confirmed from `package.json`, `src/App.tsx`)

* **Runtime / Bundler / Server**:
  * Node.js (verified on environment: `v22.23.5`), npm (`10.9.9`), Bun lockfile (`bun.lock`)
  * Vite: `^8.3.0` declared (`vite v8.4.0` installed)
  * Express: `^4.21.2` (`server.ts`)
  * TypeScript runner: `tsx ^4.21.0` (used for both `dev` and `start` scripts)
  * TypeScript: `^7.0.2`
* **Frontend & Router**:
  * `react`: `^19.0.1`, `react-dom`: `^19.0.1`
  * **Router type**: Client-side SPA routing via **`react-router-dom` `^7.18.7`** (`<BrowserRouter>` in `src/App.tsx:184`), **not** Next.js App Router or Pages Router.
* **Dependencies (`package.json:17-43`)**:
  * Production: `@google/genai ^2.4.0` (unused in `src/` or `server.ts`), `@supabase/supabase-js ^2.119.2`, `@tailwindcss/vite ^4.3.3`, `@vitejs/plugin-react ^6.1.1`, `dotenv ^17.2.3`, `express ^4.21.2`, `lucide-react ^0.546.0`, `motion ^12.23.24`, `react ^19.0.1`, `react-dom ^19.0.1`, `react-router-dom ^7.18.7`, `sharp ^0.35.5`, `vite ^8.3.0`, `zod ^4.6.7`.
  * Dev: `@types/express ^4.17.21`, `@types/node ^22.14.0`, `@types/react ^19.3.0`, `@types/react-dom ^19.3.0`, `autoprefixer ^10.4.21`, `esbuild ^0.25.0`, `tailwindcss ^4.3.3`, `tsx ^4.21.0`, `typescript ^7.0.2`.

### 1.3 Pages & Routes (`src/App.tsx:117-137`)

| Route | Component File | Status | Notes (Confirmed from code) |
| :--- | :--- | :--- | :--- |
| `/` | `src/pages/HomePage.tsx` | **Partial** | Visual layout complete, but 100% hardcoded (`src/data/catalog.ts`), includes legacy cart/Rs pricing flow & stale `"HomesteadHue"` / `"Lorem ipsum"` copy. |
| `/about` | `src/pages/AboutPage.tsx` | **Partial** | Layout complete (`ABOUT` hero, story, promise, vision mosaic, metrics strip). Contains `"Vission"`/`"vission"` typos (`lines 203, 224, 228, 230, 256, 260`) and duplicate paragraph (`lines 81-90` repeated at `119-127`). |
| `/contact` | `src/pages/ContactPage.tsx` | **Partial** | Visuals + Zod/rate-limit/honeypot/Turnstile wired to `/api/contact`, but inquiries are silently discarded if Supabase `service_role` isn't configured (`server.ts:992-1016`). |
| `/catalogs` | `src/pages/CatalogsOverviewPage.tsx` | **Partial** | Search by name/code + filters (category, color family, use case), category cards, catalog cards. Lacks pagination and client-side loads full tables when Supabase is active. |
| `/catalogs/home-decor` | `src/pages/HomeDecorComingSoonPage.tsx` | **Complete** | Dedicated Coming Soon view with `ShopDropdownHero`, WhatsApp notification CTA, and back-to-catalogs link. |
| `/catalogs/:category` | `src/pages/CategoryPage.tsx` | **Partial** | Dynamic category catalog grid + use-case filter + inline not-found state. Always renders static `shop-textile-chairs.png` hero image regardless of category. |
| `/catalogs/:category/:catalog` | `src/pages/CatalogDetailPage.tsx` | **Partial** | Catalog specs + color family filter + lazy swatch grid + shallow-routed `?color=` panel + design lightbox. No swatch pagination if >25–50 colors; inline not-found state. |
| `/admin` | `src/pages/AdminPage.tsx` | **Partial** | Dual-mode auth (Supabase Auth OR Express passcode + TOTP), Create forms for all 4 entities, Delete for catalogs only, single-image upload for designs. Missing Edit/Update UI, Delete UI for categories/colors/designs, bulk web uploader, pagination (`designs.slice(0, 36)`), inquiries inbox, and settings. |
| `*` (Catch-all) | `<Navigate to="/" replace />` (`src/App.tsx:136`) | **Missing (404)** | Silently redirects unknown routes to `/` instead of rendering a 404 page. |

### 1.4 Components (`src/components/`)

| File | Purpose | Status |
| :--- | :--- | :--- |
| `Header.tsx` | Brand lockup, desktop nav (`Home`, `About Us`, `Shop` dropdown, `Gallery`, `Contact Us`), Cart & Favorites buttons, mobile drawer | **Partial** (Cart button & `SINCE 2005` subtitle; `Gallery` links to `/catalogs`; active mobile link color hardcoded on `Home`) |
| `Footer.tsx` | Top hairline, 4-column links (`Our Story`/`Privacy Policy`/`Terms` trigger `InfoModal`; `Catalog Admin` -> `/admin`), copyright bar, scroll-to-top | **Complete** (uses modals for Story/Legal rather than dedicated `/legal/*` routes) |
| `HeroSection.tsx` | `PREMIUM COLLECTION` / `COMFORT`, `Explore More` -> `/catalogs`, right boucle image, arch auto-slider (`HERO_ARCH_SLIDES`, 3.8s, no pagination) | **Complete** (all copy/slides hardcoded) |
| `AboutSection.tsx` | Overlapping square + circular sofa cutout + editorial intro + `Know More` (opens Story modal instead of `/about`) | **Complete** (hardcoded) |
| `FeaturedSection.tsx` | 4-column featured items grid (`Cushion`, `Sofa Set`, `Sofa`, `Chair`) with `Rs` prices, `Add to cart` / `Select options`, wishlist heart | **Partial / Legacy** (cart/e-commerce model conflicts with no-cart WhatsApp brief) |
| `PromoBanner.tsx` | `30% OFF` full-bleed promotional banner + `Explore More` -> `/catalogs` | **Complete** (hardcoded) |
| `CategoriesSection.tsx` | 4-column Premier Categories linking to `/catalogs/:slug` (`Coming Soon` badge on `Home Decor`) | **Partial** (hardcoded `PREMIER_CATEGORIES`, category order/images don't sync with DB) |
| `CustomizeBanner.tsx` | Centered editorial banner (`Customize Your Space with Complete Comfort`) | **Complete** (hardcoded) |
| `CustomizeSplitSection.tsx` | Left vignette + right bespoke room narrative + `Customize` button | **Partial** (contains wrong brand name `"HomesteadHue"` on lines 44 & 52) |
| `TestimonialsSection.tsx` | Carousel with prev/next arrows and directional Framer Motion transitions | **Partial** (contains `"Lorem ipsum..."` placeholder text & `"JOHN DOE"` in `src/data/catalog.ts:147-150`) |
| `ShopDropdownHero.tsx` | Warm stone hero + centered white vertical ribbon + `Adobe Gurmukhi` title + overlapping cutout + dark hairline + breadcrumbs/slot | **Complete** |
| `Breadcrumbs.tsx` | Accessible `<nav aria-label="Breadcrumb">` trail | **Complete** |
| `ColorDesignsModal.tsx` | Shallow-routed (`?color=`) modal showing 3 design variations, zoom toggle, lightbox trigger, favorites, WhatsApp Order & Sample | **Complete** |
| `DesignLightbox.tsx` | Full-resolution modal lightbox with zoom, `Escape`/Arrow keyboard controls, prev/next, favorites, WhatsApp Order & Sample | **Complete** |
| `DrawersAndModals.tsx` | `CartDrawer` (fake COD checkout), `WishlistDrawer`, `ProductModal`, `CustomizerModal` (fake submit), `InfoModal` | **Partial / Legacy** (no backend persistence on forms; missing dialog ARIA/Escape handling; cart unwanted per brief) |
| `FavoritesDrawer.tsx` | Slide-over drawer listing `localStorage` favorite designs + batch `Send favorites on WhatsApp` | **Complete** (missing `role="dialog"`/`aria-modal`) |
| `MotionPrimitives.tsx` | Shared Framer Motion primitives (`EDITORIAL_EASE`, `RevealBlock`, `HeroEntrance`, `HairlineDraw`, stagger variants) | **Complete** |
| `PageMeta.tsx` | Client-side `document.title` and `<meta>` description/OG tag updater | **Partial** (CSR only; crawlers not executing JS only see `index.html` defaults) |

### 1.5 Hooks, Utilities, Data & Types (`src/lib/`, `src/data/`, `src/types/`)

* `src/lib/supabase.ts`: Creates browser `SupabaseClient` from `NEXT_PUBLIC_SUPABASE_URL`/`VITE_SUPABASE_URL` + anon key; exports `isSupabaseConfigured`. (**Complete** for Supabase, incompatible with MySQL)
* `src/lib/catalogApi.ts`: Data-access layer switching between direct browser Supabase queries and Express `/api/catalog/*` endpoints. (**Partial** — client-side full-table filtering in Supabase mode)
* `src/lib/whatsapp.ts`: `buildWhatsAppOrderUrl`, `buildWhatsAppSampleUrl`, `buildWhatsAppFavoritesUrl`, `buildWhatsAppGeneralUrl` with control-char stripping & `encodeURIComponent`. (**Complete**)
* `src/lib/favorites.ts`: `readFavorites`, `writeFavorites`, `useFavorites` hook backed by `localStorage` (`samartex_favorite_designs_v1`), Zod-validated (`max(60)`), cross-tab synced via `storage` & custom event. (**Complete**)
* `src/lib/urlSafety.ts`: `safeImageUrl()` allowing only `http:`, `https:`, or clean root-relative `/` paths. (**Complete**)
* `src/data/catalog.ts`: Hardcoded `FEATURED_PRODUCTS`, `PREMIER_CATEGORIES`, `TESTIMONIALS`, and `formatRs()`. (**Legacy / Hardcoded**)
* `src/types/catalog.ts`: Interfaces (`CategoryRecord`, `CatalogRecord`, `ColorRecord`, `DesignRecord`, `CatalogDetail`, `DesignSearchResult`, `FavoriteDesignItem`) + `slugifyValue()`. (**Complete**)

### 1.6 Backend API Routes (`server.ts`) & Security Modules (`server/security/`)

| Endpoint (`server.ts`) | Method | Middleware / Validation | Backing Store | Status |
| :--- | :--- | :--- | :--- | :--- |
| `/api/media/fabric/:catalogSlug/:colorSlug/:file` | `GET` | `mediaLimiter`, `mediaQuerySchema` | `sharp` SVG -> WebP generator | **Complete** (generated placeholder textures, no disk cache) |
| `/sitemap.xml` | `GET` | `slugParamSchema`, `escapeXml()` | Supabase `anon` OR `store` | **Complete** (no MySQL) |
| `/api/catalog/overview` | `GET` | None | **In-memory `store` only** | **Partial** (does not read Supabase; used only as fallback) |
| `/api/catalog/categories/:slug` | `GET` | `slugParamSchema` | **In-memory `store` only** | **Partial** |
| `/api/catalog/items/:categorySlug/:catalogSlug` | `GET` | `slugParamSchema` | **In-memory `store` only** | **Partial** |
| `/api/catalog/search` | `GET` | `searchLimiter`, `searchQuerySchema` | **In-memory `store` only** | **Partial** (capped at 48 designs) |
| `/api/admin/status` | `GET` | `adminLimiter` | Env + `claimedPasscodeHash` | **Complete** (preview mode) |
| `/api/admin/session` | `GET` | `adminLimiter`, `requireAdmin` | Supabase JWT OR HMAC token/cookie | **Complete** |
| `/api/admin/setup` | `POST` | `loginLimiter`, `adminAuthSchema` | In-memory `claimedPasscodeHash` | **Partial / Risk** (open first-run claim if `ADMIN_PASSCODE` unset) |
| `/api/admin/login` | `POST` | `loginLimiter`, `adminAuthSchema`, `verifyTotpCode` | Env/claimed passcode + HMAC cookie | **Complete** (preview mode) |
| `/api/admin/logout` | `POST` | `adminLimiter` | Clears `st_admin_session` cookie | **Complete** |
| `/api/admin/all` | `GET` | `adminLimiter`, `requireAdmin` | **In-memory `store` only** | **Partial** |
| `/api/admin/categories` / `/:id` | `POST`, `PUT` | `adminLimiter`, `requireAdmin`, Zod schemas | **In-memory `store` only** | **Partial** (no `DELETE`) |
| `/api/admin/catalogs` / `/:id` | `POST`, `PUT`, `DELETE` | `adminLimiter`, `requireAdmin`, Zod schemas | **In-memory `store` only** | **Partial** |
| `/api/admin/colors` | `POST` | `adminLimiter`, `requireAdmin`, `createColorSchema` | **In-memory `store` only** | **Partial** (no `PUT`/`DELETE`) |
| `/api/admin/designs` | `POST` | `adminLimiter`, `requireAdmin`, `createDesignSchema` | **In-memory `store` only** | **Partial** (no `PUT`/`DELETE`) |
| `/api/admin/upload` | `POST` | `adminLimiter`, `requireAdmin`, `uploadMediaSchema`, `validateImageUpload` | Supabase `catalog-media` OR `public/uploads/catalog` | **Broken in prod fallback** (`public/uploads` not served in `NODE_ENV=production`) |
| `/api/contact`, `/api/sample-request` | `POST` | `contactLimiter`, `contactInquirySchema`, `verifyBotProtection` | Supabase `contact_inquiries` (if configured), else no-op | **Partial** (lost when Supabase is absent) |

**CLI Scripts (`scripts/`)**:
* `scripts/seed-data.ts`: Seed constants (**Complete**).
* `scripts/seed.ts`: Upserts seed data to Supabase Postgres via `SUPABASE_SERVICE_ROLE_KEY` (**Complete** for Supabase).
* `scripts/bulk-import.ts`: Sharp WebP (`1400px` + `400x400`) batch importer for `{catalog}_{color}_{design}.{jpg,png,webp}` -> Supabase Storage (`catalog-media` + optional private `catalog-originals`) & Postgres (**Complete** for Supabase CLI; no web UI or MySQL support).
* `scripts/test-rls.ts`: Static SQL RLS checks + magic-byte validator tests + live anon probe (**Complete**).

---

## 2. Homepage Review

### 2.1 Sections & Data Sourcing (`src/pages/HomePage.tsx`)

Order of sections rendered on `/`:
1. `HeroSection` — Editorial `PREMIUM COLLECTION` / `COMFORT` headline, blurb, `Explore More` CTA (`/catalogs`), right flush boucle photo, 4-slide arch auto-slider (`HERO_ARCH_SLIDES`, 3800ms, pause on hover, zero pagination dots). **Hardcoded**.
2. `AboutSection` — Left square + circular sofa cutout, right editorial story, `Know More` CTA (opens `InfoModal('story')`). **Hardcoded**.
3. `FeaturedSection` — 4-card product grid (`FEATURED_PRODUCTS`) with star ratings, `Rs` prices, `Sale!` badges, `Add to cart` / `Select options`, and in-memory `wishlistIds`. **Hardcoded** (`src/data/catalog.ts:39-119`).
4. `PromoBanner` — `30% OFF` full-bleed banner with `Explore More` CTA (`/catalogs`). **Hardcoded**.
5. `CategoriesSection` — 4-column `PREMIER_CATEGORIES` grid (`Furniture`, `Home Decor` [Coming Soon], `Home Textile`, `Furnishing Fabrics`) linking to `/catalogs/:slug`. **Hardcoded** (`src/data/catalog.ts:121-142`) — does **not** dynamically read `categories` from the database.
6. `CustomizeBanner` — Full-bleed centered banner (`Customize Your Space with Complete Comfort from Samar Tex`). **Hardcoded**.
7. `CustomizeSplitSection` — Left vignette photo, right narrative + `Customize` CTA (opens `CustomizerModal`). **Hardcoded**.
8. `TestimonialsSection` — 3-item carousel (`TESTIMONIALS`) with prev/next arrows. **Hardcoded** (`src/data/catalog.ts:144-166`).

**Reusability Assessment**:
* **Highly reusable**: `Header`, `Footer`, `ShopDropdownHero`, `Breadcrumbs`, `MotionPrimitives`, `TestimonialsSection`, `CategoriesSection` (accepts props via `CategoryItem[]`, though currently fed static data and mapped via hardcoded `CATEGORY_SLUG_MAP` at `CategoriesSection.tsx:15-20`).
* **Not reusable as-is for fabric catalogs**: `FeaturedSection` and `ProductModal` are tightly coupled to the e-commerce `Product` shape (`price`, `priceRange`, `rating`, `variants`, `actionType: 'add' | 'options'`).

### 2.2 Design System Tokens (Confirmed from `src/index.css`, `index.html`, and components)

* **Color Palette**:
  * Primary Header / Hero Canvas (Warm Stone): `#E4E1DC`
  * Page Surface: `#FFFFFF`; Soft Card / Warm Tint Surface: `#FAF8F5`, `#F9F7F4`, `#F4F1EC`
  * Primary Text / Headings: `#2B241F`, `#3B2E26`, `#1F1B18`, `#2B2927`; Secondary Body: `#4E463F`, `#3B332C`; Muted Meta: `#8E8882`, `#7A7168`, `#6D645C`
  * Brand Accent / Primary CTA (Warm Taupe): `#C4A58B` (hover `#B29074`, active link `#B89476`, footer strip `#CFAF93`, gold crest `#A7823B`)
  * Hairlines & Borders: `#DFC7B0`, `#E8D8C8`, `#EAE3DB`, `#DFD7CE`, `#9B968F`
  * WhatsApp Action Green: `#25D366` (hover `#1EB958`)
* **Typography (`index.html:14-17`, `src/index.css:4-30`, `src/main.tsx:5-16`)**:
  * Body sans: `'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif`
  * Main Headings (`.font-main-heading`): `'adobe-gurmukhi', 'Adobe Gurmukhi', 'Noto Serif Gurmukhi', 'Tiro Gurmukhi', Georgia, serif` (loads Typekit kit dynamically only if `VITE_ADOBE_FONTS_KIT_ID` is set; otherwise falls back to Google Fonts `Noto Serif Gurmukhi` / `Tiro Gurmukhi`)
  * Brand Wordmark (`.font-display-serif`): `'Cinzel', Georgia, serif`
  * Testimonials (`.font-quote-serif`): `'Lora', Georgia, serif`
* **Layout & Component Patterns**:
  * Container: `max-w-[1540px] mx-auto px-6 sm:px-10 lg:px-14`
  * Signature shapes: Arched photography (`rounded-t-full`), centered white vertical ribbon behind oversized display headings (`ShopDropdownHero`, `AboutPage`, `ContactPage`), square-edged buttons (`rounded-[2px]`), and pill category badges (`rounded-full` in `CategoriesSection` / `CatalogsOverviewPage`).
  * Motion language (`MotionPrimitives.tsx`): Cubic-bezier `EDITORIAL_EASE = [0.22, 1, 0.36, 1]`, `RevealBlock`, `HeroEntrance`, `HairlineDraw`, and staggered grids with `<MotionConfig reducedMotion="user">`.

### 2.3 Responsiveness, Accessibility & Image Handling

* **Responsiveness**: Tailwind mobile-first breakpoints (`sm`, `md`, `lg`, `xl`) are consistently applied across grids (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`), responsive display typography (`clamp()` in `HeroSection.tsx:69,83`), and mobile hamburger drawer (`Header.tsx:236-307`).
* **Accessibility (Confirmed gaps from code)**:
  * **Good**: Descriptive `alt` attributes on images; `aria-label` on icon buttons; `Escape` + `ArrowLeft`/`ArrowRight` keyboard support and `role="dialog" aria-modal="true"` on `DesignLightbox.tsx` and `ColorDesignsModal.tsx`; `reducedMotion="user"` enabled globally (`src/App.tsx:183`).
  * **Issues**:
    1. **Non-semantic clickable `<div>`s**: `FeaturedSection.tsx:76-79` and `ColorDesignsModal.tsx:215-221` attach `onClick` to `<div>` containers instead of `<button>`, breaking keyboard Tab navigation.
    2. **Missing Dialog Semantics**: `CartDrawer`, `WishlistDrawer`, `ProductModal`, `CustomizerModal`, `InfoModal` (`DrawersAndModals.tsx`), and `FavoritesDrawer.tsx` lack `role="dialog"`, `aria-modal="true"`, `Escape`-key handlers, and focus trapping.
    3. **Low-Contrast Icon**: `Header.tsx:207` renders the Favorites `<Heart>` in `text-white` over `#E4E1DC` Warm Stone background, relying solely on `drop-shadow-[0_0_1px_rgba(43,36,31,0.35)]`.
    4. **Unlabeled Inputs**: `AdminPage.tsx` (`lines 686-1025`) uses placeholders without `<label htmlFor>` associations.
* **Image Handling**:
  * Raw `<img>` tags throughout (no `<picture>`, `srcSet`, or Next.js `<Image>`).
  * `loading="lazy"` is applied on catalog/swatch cards (`CatalogsOverviewPage`, `CategoryPage`, `CatalogDetailPage`, `AboutPage`, `ContactPage`, `CategoriesSection`, `FavoritesDrawer`, `AdminPage`), but omitted on `HeroSection`, `AboutSection`, `FeaturedSection`, `PromoBanner`, `CustomizeBanner`, `CustomizeSplitSection`, and `TestimonialsSection`. No images specify `width`/`height` HTML attributes (container `aspect-*` CSS handles most ratios, except `ShopDropdownHero`, `AboutPage` cutouts, `ContactPage` hero/interior where aspect ratio isn't reserved before decode).

---

## 3. Data Layer

### 3.1 Database, ORM & API Status (Confirmed from code)

* **Target vs Actual**:
  * **MySQL**: **None.** Zero MySQL drivers, connection pools, or SQL schemas exist.
  * **ORM**: **None.** Neither Drizzle nor Prisma is installed.
  * **Current DB Layer**:
    1. **Supabase Schema (`supabase/migrations/001_initial_schema.sql`, `002_security_hardening.sql`)**: Defines PostgreSQL tables `categories`, `catalogs`, `colors`, `designs`, `user_roles`, and `contact_inquiries`, with `is_admin()` SECURITY DEFINER function, strict RLS policies, GIN index on `use_cases`, and 2 storage buckets (`catalog-media` public, `catalog-originals` private).
    2. **Browser Direct Access (`src/lib/catalogApi.ts`, `src/pages/AdminPage.tsx`)**: When Supabase env vars exist, React calls `supabase.from(...)` directly from the browser using the anon key (for reads) or the user's Supabase JWT (for admin writes).
    3. **Express Fallback (`server.ts:55-64, 438-883`)**: When Supabase env vars are missing, Express serves and mutates an **in-memory array `store`** seeded on startup from `scripts/seed-data.ts`. Writes in this mode are ephemeral and lost on restart.
  * **Hardcoded Catalog / Product Data**: `src/data/catalog.ts` (`FEATURED_PRODUCTS`, `PREMIER_CATEGORIES`, `TESTIMONIALS`) is completely static and never queries Supabase or Express.

### 3.2 Environment Variables & Secrets Hygiene (Confirmed from `.env.example`, `.gitignore`, filesystem)

* **Files on disk**: `.env.example` exists; **no `.env`, `.env.local`, or `.env.production` files exist** on disk (`ls -la .env*`). Workspace has no `.git` directory (`git status` exited 128).
* **Client-exposed env vars** (via `vite.config.ts:9` `envPrefix: ['VITE_', 'NEXT_PUBLIC_']`):
  * `NEXT_PUBLIC_WHATSAPP_NUMBER`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `VITE_ADOBE_FONTS_KIT_ID`.
* **Server-only env vars** (verified never referenced in `src/`):
  * `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSCODE`, `ADMIN_TOTP_SECRET`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `TURNSTILE_SECRET_KEY`, `HCAPTCHA_SECRET_KEY`, `GEMINI_API_KEY`, `APP_URL`, `STANDALONE_MODE`.
* **Secrets Risk**: **None leaked in code.** Note that in `src/lib/whatsapp.ts:3`, fallback WhatsApp number `'923218748873'` is hardcoded if `NEXT_PUBLIC_WHATSAPP_NUMBER` is unset (public business contact, not a secret).

---

## 4. Quality & Risks

### 4.1 Verification Command Results (Run on 2026-11-28)

* `npm run lint` (`tsc --noEmit`): **PASS** (0 TypeScript errors). *Note: No ESLint configuration exists; `npm run lint` only runs `tsc --noEmit`.*
* `npm run build` (`vite build`): **PASS** in `1.64s`, with **two build warnings**:
  1. `__dirname` deprecation warning at `vite.config.ts:23:40`.
  2. **Large chunk warning**: single JS bundle `dist/assets/index-CJ8xrVpQ.js` is **`902.40 kB`** (`255.28 kB` gzipped), exceeding Vite's 500 kB threshold.
* `npm run test:security` (`tsx scripts/test-rls.ts`): **PASS** (static SQL RLS & magic-byte SVG blocking checks passed; live Supabase probe skipped because Supabase env vars are unset).
* `bun audit`: **PASS** (`0` vulnerabilities across 302 packages).

### 4.2 Performance Issues (Confirmed from code & build output)

1. **902.40 kB Monolithic JS Bundle (`src/App.tsx:14-21`)**: Every route (`AdminPage`, `AboutPage`, `ContactPage`, `CatalogsOverviewPage`, `CatalogDetailPage`), plus `@supabase/supabase-js`, `motion/react`, `zod`, and `lucide-react`, is eagerly imported in the main chunk. Zero `React.lazy()` / route-level code splitting exists.
2. **17 MB `dist/` Bloat from Reference Screenshots & Unused Assets**:
   * `public/assets/aistudio/` contains 3 full-page PNG screenshots (`7.3M + 3.7M + 1.4M = 12.4 MB`) that Vite copies directly into `dist/assets/aistudio/`.
   * `public/assets/images/` totals `2.6 MB` including uncompressed PNG cutouts (`shop-textile-chairs.png` `719 KB`, `about-hero-sofa.png` `300 KB`, `contact-hero-sofa.png` `265 KB`).
   * `src/assets/images/shop_textile_chairs_1795803864809.jpg` (`476 KB`) is unreferenced in code yet copied into `dist/src/assets/images/` by `vite.config.ts:17-30`.
3. **Full-Table Client-Side Search (`src/lib/catalogApi.ts:180-262`)**: When Supabase is configured, `searchCatalogsAndDesigns()` executes `supabase.from('categories').select('*')`, `supabase.from('catalogs').select('*')`, and `supabase.from('colors').select('*, designs(*)')` with **no pagination, no `limit`, and no text filter pushed to SQL**—downloading all colors and designs to the browser to run `.includes(q)` in JavaScript. At 30 catalogs × 25 colors × 3 designs = 2,250 designs (+ 750 colors), every search query fetches ~3,000+ records.
4. **Uncached On-the-Fly `sharp` Rasterization (`server.ts:300-367`)**: Every request to `/api/media/fabric/...` executes SVG construction + `sharp().webp()` at `400px` or `1200px` in CPU/memory with no server-side disk or memory cache (only HTTP `Cache-Control: max-age=86400` header for clients).
5. **No SSR / Server Components**: Because the stack is Vite SPA, all data fetching happens client-side after the 902 kB JS bundle downloads and executes.

### 4.3 Security, Bugs, Dead Code & TypeScript/Lint Findings (Confirmed from code)

1. **Production Local-Upload 404 Bug (`server.ts:955-965` vs `1055-1059`)**: `POST /api/admin/upload` saves files to `public/uploads/catalog/` when Supabase is unconfigured and returns `/uploads/catalog/...`. However, in `NODE_ENV === 'production'`, `server.ts:1056` only serves `dist/`, **not** `public/`. Local uploads will 404 in production Express mode.
2. **Validation Bypass in Supabase Admin Mode (`src/pages/AdminPage.tsx:351-508`)**: When Supabase is configured, `AdminPage` writes directly via `supabase.from(...).insert(...)` from the browser, bypassing Express Zod schemas (`createCatalogSchema`, `createDesignSchema`)—except for `/api/admin/upload` which still posts to Express. Meanwhile, Express `/api/admin/*` CRUD routes only mutate the in-memory `store`, creating two divergent write paths.
3. **Open First-Run Admin Claim (`server.ts:615-633`)**: If Supabase is unconfigured and `ADMIN_PASSCODE` env var is omitted, anyone who visits `/admin` first can claim the session via `POST /api/admin/setup` (ephemeral in memory).
4. **Silently Dropped Inquiries & Fake Modals**:
   * `POST /api/contact` (`server.ts:992-1016`) returns `{ ok: true }` without persisting anywhere when Supabase `service_role` is absent.
   * `CartDrawer` (`DrawersAndModals.tsx:40-46`) and `CustomizerModal` (`DrawersAndModals.tsx:536-539`) fake submission in local React state with `Math.random()` order IDs and no backend call.
5. **Dead / Unused Assets & Dependencies**:
   * `@google/genai` in `package.json:18` is unused across `src/` and `server.ts`.
   * `src/assets/images/shop_textile_chairs_1795803864809.jpg` (`476 KB`) is unused.
   * `public/assets/aistudio/*` (`12.4 MB`) are design reference attachments, not runtime assets.
   * Legacy Cart/Wishlist code (`CartDrawer`, `WishlistDrawer`, `FEATURED_PRODUCTS`) conflicts with the no-cart WhatsApp business model.
6. **Copy / UI Bugs**:
   * `CustomizeSplitSection.tsx:44,52` references `"HomesteadHue"` instead of `"Samar Tex"`.
   * `src/data/catalog.ts:148` uses `"Lorem ipsum..."` (`JOHN DOE`).
   * `AboutPage.tsx:203,224,228,230,256,260` spells `"Vission"`/`"vission"`, and repeats the brand intro paragraph (`lines 81-90` & `119-127`).
   * `Header.tsx:249` permanently highlights `"Home"` in gold (`text-[#B89476]`) in the mobile drawer regardless of route.
   * `Header.tsx:60` says `SINCE 2005` (verify with brand owner if `1981` vs `2005` is intended).
7. **TS/Lint Strictness**: `tsconfig.json` lacks `"strict": true` (and `noUnusedLocals`/`noUnusedParameters`), and no ESLint config exists.

### 4.4 Blockers for MySQL, Bulk Image Handling (2,250+ images) & cPanel Deployment

1. **MySQL Blocker**:
   * Current SQL migrations (`001_initial_schema.sql`) use PostgreSQL-specific features: `uuid DEFAULT gen_random_uuid()`, `timestamptz`, `text[]` array column + `GIN` index on `catalogs.use_cases`, `SECURITY DEFINER` PL/SQL `is_admin()`, and Supabase `auth.users` / `storage.buckets` / RLS policies.
   * **None of these translate 1:1 to MySQL**. Moving to MySQL requires: (a) rewriting the schema for MySQL 8 (`CHAR(36)`/`BIGINT`, normalized `catalog_use_cases` join table or `JSON`, `admins` table), (b) replacing browser `supabase.from()` calls in `catalogApi.ts` and `AdminPage.tsx` with server-side API routes querying MySQL (via `mysql2` + Drizzle/Prisma), and (c) implementing real server-side admin auth (e.g., `bcrypt`/`argon2` password hashes + JWT/session store in MySQL) rather than Supabase Auth.
2. **Bulk Image Handling Blocker (2,250+ images)**:
   * `AdminPage.tsx` only allows uploading **one image at a time** via base64 JSON (`FileReader.readAsDataURL` -> `express.json({ limit: '15mb' })`, inflating size by ~33%). Uploading 2,250+ images through the browser UI one-by-one is impractical.
   * `AdminPage.tsx:1037` truncates the designs view to `.slice(0, 36)` with no search, filter, pagination, or delete button.
   * Only CLI `scripts/bulk-import.ts` handles batch folders, and it requires `SUPABASE_SERVICE_ROLE_KEY` + Supabase Storage (incompatible with cPanel local/S3 storage + MySQL without adaptation).
3. **cPanel Deployment Blockers (Confirmed from code & Assumption where noted)**:
   * **Runtime entry point (`package.json:8`)**: `"start": "tsx server.ts"` runs raw TypeScript in production via `tsx`. Shared cPanel Node.js Selector (Phusion Passenger) normally expects compiled JavaScript (e.g. `dist-server/server.js` or Next.js `standalone`) and manages ports/sockets itself.
   * **Native `sharp@0.35.5` & RAM Limits (Confirmed risk + Assumption on cPanel LVE limits)**: `sharp` relies on native C++ `libvips` bindings and allocates significant off-heap RAM when decoding/resizing large images or rasterizing `1200x1200` WebPs on demand (`/api/media/fabric/*`). Shared cPanel accounts (`512 MB–1 GB` LVE RAM limits, restricted C++ build toolchains, or Node `16/18` defaults vs required Node `20+/22` for `vite@8`, `zod@4`, `tsx`) often crash or fail `npm install` on `sharp` or Vite builds.
   * **Storage location (`server.ts:955`)**: Writing uploads inside the build/app directory (`public/uploads`) fails in production (`express.static(distDir)`) and risks wiping user uploads on redeploys unless stored in a persistent external directory (or S3/R2/Cloudflare Images) mapped separately in Express/Nginx/Apache.
   * **`STANDALONE_MODE` & `APP_URL` (`server/security/headers.ts`)**: `STANDALONE_MODE=true` **must** be set on cPanel so `X-Frame-Options: SAMEORIGIN` and strict `frame-ancestors 'self'` take effect (`headers.ts:11-14,50-52`).

---

## 5. Gap Analysis

| Feature / Area | Status | Evidence & Exact Gaps (Confirmed from code) |
| :--- | :--- | :--- |
| **Homepage** | **Partial** | `src/pages/HomePage.tsx`: 8 sections styled & animated, but hardcoded `src/data/catalog.ts`, includes unwanted Cart/Rs prices, `"HomesteadHue"` & `"Lorem ipsum"` copy. |
| **All Catalogs (`/catalogs`)** | **Partial** | `src/pages/CatalogsOverviewPage.tsx`: Works with search & 3 filters; missing pagination for 30+ catalogs & unpaginated Supabase fetches. |
| **Category Page (`/catalogs/:category`)** | **Partial** | `src/pages/CategoryPage.tsx`: Dynamic catalog grid + use-case filter + Home Decor redirect; static hero image shared across all categories (`ShopDropdownHero.tsx:16`). |
| **Catalog Page w/ Color Grid** | **Partial** | `src/pages/CatalogDetailPage.tsx`: Technical specs, color-family filter, 25+ color swatch grid, URL `?color=` sync; no swatch pagination/search for large books. |
| **Color View (3 designs)** | **Partial** | `src/components/ColorDesignsModal.tsx`: Shallow-routed (`?color=slug`) modal displays all 3 variations, zoom, lightbox, WhatsApp links; not a standalone sub-route. |
| **Design Lightbox** | **Done** | `src/components/DesignLightbox.tsx`: Full-res zoom, prev/next, keyboard Escape/Arrows, favorites, Order on WhatsApp, Request Sample. |
| **WhatsApp Ordering Utility** | **Done** | `src/lib/whatsapp.ts`: Properly strips control chars & uses `encodeURIComponent` for single design, sample, multi-favorite, and general inquiries. (Not wired to homepage Featured items yet.) |
| **Favorites** | **Done** | `src/lib/favorites.ts` + `src/components/FavoritesDrawer.tsx`: Zod-validated `localStorage`, cross-tab sync, batch WhatsApp message. (Separate from legacy homepage `wishlistIds`.) |
| **Search and Filters** | **Partial** | Keyword + category + color family + use case work, but capped at 48 designs, filters aren't synced to URL params, and Supabase mode filters full tables client-side. |
| **About Page** | **Partial** | `src/pages/AboutPage.tsx`: Complete visual match, but `"Vission"` typos + duplicate paragraph; footer `"Our Story"` still opens `InfoModal` instead of `/about`. |
| **Contact Page** | **Partial** | `src/pages/ContactPage.tsx` + `/api/contact`: Zod + rate limit + honeypot + Turnstile ready; inquiries aren't saved without Supabase `service_role`. |
| **Measurement Guide** | **Missing** | No route, page, modal, or curtain/sofa measurement guide exists anywhere in the repo. |
| **Legal & 404 Pages** | **Partial / Missing** | `Privacy Policy` & `Terms of Service` exist only as short text inside `InfoModal` (`DrawersAndModals.tsx:698-706`), not dedicated pages; `*` route redirects to `/` (`App.tsx:136`) instead of a 404 page. |
| **Admin Login** | **Partial** | `src/pages/AdminPage.tsx` + `server.ts`: Supports Supabase Auth OR Express passcode + TOTP cookie. No MySQL user/password auth, no password reset, open first-run claim when `ADMIN_PASSCODE` unset. |
| **Categories/Catalogs/Colors/Designs Managers** | **Partial** | `AdminPage.tsx`: Create works for all 4; Delete works for **Catalogs only**. **Missing**: Edit/Update UI for all 4, Delete for categories/colors/designs, uploaders for category/catalog covers, sort-order editor, pagination (`designs.slice(0, 36)`). |
| **Bulk Uploader** | **Partial** | CLI-only (`scripts/bulk-import.ts`) targeting Supabase Storage; **no web-based multi-file / ZIP uploader in `/admin`**. |
| **Inquiries Inbox** | **Missing** | `contact_inquiries` table exists in Supabase SQL only; zero `/api/admin/inquiries` endpoints and zero UI in `/admin` (also missing `CustomizerModal` persistence). |
| **Settings** | **Missing** | No admin UI for WhatsApp number, business address/phones, promo banner text/toggle, hero slides, or SEO defaults. |
| **SEO** | **Partial** | Client-side `PageMeta.tsx` + dynamic `/sitemap.xml` (`server.ts:370`). **Missing**: SSR/static meta HTML per route, `robots.txt`, canonical links, JSON-LD structured data, `og:image`. |
| **Caching** | **Partial** | Only `/api/media/fabric/*` sets `Cache-Control: max-age=86400`; no API query/ETag/CDN caching, no server-side cache for generated/resized media, no immutable asset headers. |
| **Backups** | **Missing** | No database backup script (`mysqldump`/`pg_dump`), no media archive export, and no scheduled backup workflow. |

---

## 6. Recommendations

### 6.1 What Is Good and Should Be Kept As-Is
* **Visual Design System & Editorial Motion**: Keep `#E4E1DC`/`#C4A58B`/`#2B241F` palette, `Adobe Gurmukhi` heading typography (`.font-main-heading`), `ShopDropdownHero`, `AboutPage`, `ContactPage`, and `src/components/MotionPrimitives.tsx` (`<MotionConfig reducedMotion="user">`).
* **Catalog Domain Hierarchy (`src/types/catalog.ts`)**: `Category -> Catalog -> Color -> Design (1..3)` cleanly matches the brand structure.
* **Security Foundations (`server/security/`)**: Keep `schemas.ts` (Zod), `uploadValidator.ts` (magic bytes, 10 MB limit, SVG/script blocking), `rateLimiter.ts`, `botProtection.ts`, `headers.ts`, `totp.ts`, `src/lib/urlSafety.ts`, and `src/lib/whatsapp.ts`.
* **Catalog Browsing UX**: Keep `CatalogDetailPage.tsx` (`?color=` shallow routing), `ColorDesignsModal.tsx`, `DesignLightbox.tsx` (keyboard nav + zoom + dual WhatsApp CTAs), `FavoritesDrawer.tsx`, and `scripts/bulk-import.ts` filename parsing + Sharp `400x400` / `1400px` WebP pipeline.

### 6.2 What Should Be Refactored Before Building More (and Why)
1. **Resolve Architecture Target Immediately (Next.js + MySQL vs Vite + Express + MySQL)**:
   * Do **not** build the remaining admin managers, inquiries inbox, bulk uploader, and settings on top of Supabase client queries if the production target is **Next.js + MySQL on cPanel**. Every new feature written against `supabase.from(...)` or `server.ts` in-memory `store` will have to be rewritten.
   * *Decision point*: Either migrate the UI components (`src/components/*`, `src/pages/*`) into a clean Next.js App Router codebase backed by MySQL (`drizzle-orm` + `mysql2`), **or** keep Vite + Express (`server.ts`) and replace Supabase + `store` with MySQL API routes + compiled server build (`dist-server/server.js`).
2. **Remove Legacy E-Commerce Cart & Unify Homepage With Catalog DB**:
   * Remove `CartDrawer`, `WishlistDrawer`, `cart` state (`src/App.tsx`), `Rs` pricing, and `FEATURED_PRODUCTS` (`src/data/catalog.ts`).
   * Drive `CategoriesSection` and homepage featured showcases directly from the database (`is_featured = true` catalogs / active categories), and replace `AboutSection`'s modal button with a link to `/about`.
3. **Fix Broken Static Media Serving & Clean Up `public/` Bloat**:
   * Delete unused `public/assets/aistudio/` (`12.4 MB`) and `src/assets/images/shop_textile_chairs_1795803864809.jpg` (`476 KB`), and convert large hero PNGs/JPGs to WebP (`hero-boucle`, `shop-textile-chairs.png`, `about-hero-sofa.png`, `contact-hero-sofa.png`).
   * Ensure user-uploaded catalog media is stored in a dedicated persistent directory outside `dist/` (or external object storage like Cloudflare R2 / S3) and explicitly served in production.
4. **Fix Client-Side Full-Table Search & Unbounded Admin Queries**:
   * Replace `searchCatalogsAndDesigns()`'s full-table download with server-side SQL `WHERE`/`LIKE`/`FULLTEXT` + `LIMIT`/`OFFSET` pagination, and route all `/admin` mutations through authenticated server APIs so Zod validation applies consistently.
5. **Clean Up Copy & Accessibility Bugs**:
   * Fix `"HomesteadHue"` (`CustomizeSplitSection.tsx`), `"Lorem ipsum"` (`src/data/catalog.ts`), `"Vission"` (`AboutPage.tsx`), `SINCE 2005` vs `1981` (`Header.tsx`), clickable `<div>`s (`FeaturedSection.tsx`, `ColorDesignsModal.tsx`), dialog ARIA/Escape handling (`DrawersAndModals.tsx`, `FavoritesDrawer.tsx`), and Favorites heart icon contrast (`Header.tsx`).

### 6.3 Does the Current Structure Support 2,250+ Images & a Dynamic Catalog?
* **Schema & Media Dimensions — YES (with MySQL conversion)**: The 4-level relational schema (`categories -> catalogs -> colors -> designs`, indexed on slugs, FKs, and `design_code`) and `400px` thumb / `1400px` full WebP convention easily scale to `30+ catalogs × 25+ colors × 3 designs = 2,250+` designs (~4,500 WebP files ≈ 300–500 MB total).
* **Current Application Code — NO (not without refactoring)**:
  1. `searchCatalogsAndDesigns()` downloads all colors and designs into the browser for JS filtering.
  2. `AdminPage.tsx` hard-caps designs at `.slice(0, 36)` with no search, pagination, edit, or delete controls, and only accepts single-file base64 uploads.
  3. Preview fallback `server.ts` stores data in RAM and saves uploads to `public/uploads/` which is unserved in `NODE_ENV=production`.
  4. `vite build` bundles all pages and libraries into one `902 kB` JS file.

### 6.4 Recommended Build Order (Biggest Risks First)
1. **Step 1 — Architecture & Database Foundation**: Lock stack (Next.js + MySQL **or** Vite/Express + MySQL), implement MySQL schema (`categories`, `catalogs`, `colors`, `designs`, `catalog_use_cases`, `admin_users`, `contact_inquiries`, `site_settings`), connection pool, and seed script (`30+` catalog capacity).
2. **Step 2 — Media Storage & Production Upload Pipeline**: Replace base64 JSON uploads + broken `public/uploads` path with `multipart/form-data` streaming uploads + Sharp WebP sizing (or pre-sized storage / Cloudflare R2/S3) served reliably in production with long-lived `Cache-Control: immutable`.
3. **Step 3 — Server-Side Paginated Search & Dynamic Homepage**: Rewrite `/api/catalog/*` (or Next.js Server Components/Route Handlers) for indexed SQL filtering & pagination; remove `CartDrawer`/`FEATURED_PRODUCTS`, fix `HomesteadHue`/`Lorem ipsum` copy, and feed homepage categories & featured books from MySQL.
4. **Step 4 — Complete Admin Panel (`/admin`)**: Implement real DB-backed email/password + optional 2FA auth, full Edit/Delete/Reorder CRUD across all 4 entities, paginated/searchable design grid, **browser Bulk Uploader** (multi-file / drag-and-drop `{catalog}_{color}_{design}` parser matching `scripts/bulk-import.ts`), **Inquiries Inbox**, and **Site Settings** (WhatsApp number, banners, showroom info).
5. **Step 5 — Missing Customer Pages & Code Splitting**: Add `/measurement-guide`, dedicated `/privacy-policy` & `/terms-of-service` pages, real `404` page (removing `* -> /` redirect), and `React.lazy()` (or Next.js route splitting) to drop initial JS bundle well under 250 kB.
6. **Step 6 — SEO, Caching & Backups**: Add `robots.txt`, JSON-LD (`Product` / `Organization` / `BreadcrumbList`), canonical & `og:image` tags, API/media cache headers, automated daily `mysqldump` + media backup script, and ESLint + `"strict": true`.

### 6.5 cPanel / VPS Deployment-Readiness Checklist
- [ ] **Stack & Node Version**: Confirm hosting runs **Node.js 20 LTS or 22 LTS** (required by Vite 8 / Zod 4 / modern Next.js). *Recommendation: If budget allows, a small VPS or managed Node host avoids shared cPanel Passenger + `sharp` memory caps.*
- [ ] **Compiled Entry Point**: Compile server code to plain JS (or Next.js `output: 'standalone'`) so production runs `node ...` instead of `tsx server.ts` at runtime.
- [ ] **`sharp` Binary Verification**: Test `sharp` installation and 10-image batch WebP conversion inside the target cPanel/VPS environment to confirm glibc compatibility and LVE memory limits (`>= 1 GB` RAM recommended for Sharp + Node).
- [ ] **MySQL Credentials & Pooling**: Configure `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_DATABASE`, `MYSQL_USER`, `MYSQL_PASSWORD` in cPanel Node environment variables (never `.env` committed to git) with bounded `connectionLimit` (`<= 10` for shared hosting).
- [ ] **Persistent Upload Directory**: Store the 4,500+ WebP files in a persistent folder **outside** `dist/` (or external S3/R2 bucket) so deployments never erase uploaded fabric photos, and configure Apache/Nginx/Express to serve it with `Cache-Control: public, max-age=31536000, immutable`.
- [ ] **Production Security Flags**: Set `NODE_ENV=production`, `STANDALONE_MODE=true` (enables `X-Frame-Options: SAMEORIGIN` and strict CSP `frame-ancestors 'self'`), `APP_URL=https://yourdomain.com`, strong `SESSION_SECRET`, `ADMIN_TOTP_SECRET` (optional 2FA), and `TURNSTILE_SECRET_KEY`.
- [ ] **Clean Build Bundle**: Remove `public/assets/aistudio/` (`12.4 MB`) and unused `src/assets/` before building; verify code-split chunks `< 300 kB`.
- [ ] **SPA / Route Fallback & HTTPS**: Ensure Apache `.htaccess` / Nginx or Express fallback routes unknown paths cleanly (serving `404` status for missing routes/catalogs) and redirects HTTP -> HTTPS.
- [ ] **Automated Backups**: Schedule daily cron `mysqldump` + incremental backup of the uploaded media folder off-server.
