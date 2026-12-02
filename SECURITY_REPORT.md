# Security Audit Report — Samar Tex Catalog Platform

**Audit Date**: 2026-11-27  
**Repository Architecture**: React 19 + Vite 8 + Express (`server.ts`) + Supabase SQL/Storage  
*(Note: No `next.config.*` or Next.js App Router files exist in this repository; security headers, middleware, Zod validation, rate limiting, and session/cookie controls were audited and hardened directly in the active Express backend, Vite build, Supabase SQL migrations, and React components.)*

---

## Summary Checklist (11 Controls)

| # | Control Area | Pre-Audit Status | Post-Fix Status | Key Verification |
|---|---|---|---|---|
| 1 | Supabase RLS & Admin Role Policies | **FAIL** | **PASS** | All 6 tables enable RLS; public role has `SELECT` only on active catalog tables; writes require `public.is_admin()`. Verified by `npm run test:security`. |
| 2 | Keys, Secrets & `.env` Hygiene | **PASS** | **PASS** | `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSCODE`, `ADMIN_TOTP_SECRET`, `TURNSTILE_SECRET_KEY`, and `UPSTASH_REDIS_REST_TOKEN` never use `VITE_`/`NEXT_PUBLIC_` prefixes and never enter the client bundle. `.gitignore` blocks `.env*`. |
| 3 | `/admin` Protection, Rate Limit & 2FA | **FAIL** | **PASS** | Server-side session & role checks on `/api/admin/*` (`requireAdmin`), 5-req/15-min login rate limiter, optional RFC 6238 TOTP 2FA (`ADMIN_TOTP_SECRET`), and Supabase `is_admin()` role enforcement. |
| 4 | Server-Side Zod Input Validation, SQLi & XSS | **FAIL** | **PASS** | `zod` schemas validate all query params, slugs, forms, and admin mutations; mass-assignment `...req.body` spreads removed; XML sitemap escaped; dynamic URLs sanitized (`safeImageUrl`). |
| 5 | File Upload Controls & Magic Bytes | **FAIL** | **PASS** | `/api/admin/upload` & `scripts/bulk-import.ts` enforce `.jpg`/`.png`/`.webp` allowlist, 10 MB cap, magic-byte inspection, SVG/script rejection, Sharp WebP re-encoding, UUID renaming, and private `catalog-originals` bucket. |
| 6 | WhatsApp Link Encoding | **PASS** | **PASS** | `encodeURIComponent` applied to all dynamic message bodies; control chars/newlines stripped and lengths bounded in `src/lib/whatsapp.ts`. |
| 7 | HTTP Security Headers | **FAIL** | **PASS** | `CSP`, `HSTS`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Cache-Control: no-store` on admin endpoints enforced in `server/security/headers.ts` (`X-Frame-Options` gated by `STANDALONE_MODE`). |
| 8 | API Rate Limiting & Bot Protection | **FAIL** | **PASS** | Sliding-window rate limiting (Upstash Redis REST + in-memory fallback) on search, contact/sample requests, login, media, and admin APIs; honeypot + timing + Turnstile/hCaptcha verification on inquiry routes. |
| 9 | Dependency Vulnerability Audit | **PASS** | **PASS** | `bun audit` checked 302 packages (including newly installed `zod`) — **0 vulnerabilities found**. |
| 10 | Safe Error Handling & Logging | **FAIL** | **PASS** | Global Express JSON/unhandled error handler blocks stack traces; client/API handlers hide raw Postgres/DB error strings and never log tokens or PII. |
| 11 | CORS & Cookie Security Flags | **FAIL** | **PASS** | Strict origin-allowlist CORS on `/api/*`, `trust proxy` enabled, `HttpOnly; Secure; SameSite` session cookies (`st_admin_session`) with `Origin`/`X-Requested-With` CSRF protection on mutations. |

---

## Detailed Findings & Concrete Fixes

### Finding 1 — Overly Permissive Supabase Write Policies (Critical)
- **Location**: `supabase/migrations/001_initial_schema.sql` (lines 101–120, 130–140)
- **What Was Happening**: All write policies on `categories`, `catalogs`, `colors`, `designs`, and `storage.objects` checked `auth.role() = 'authenticated'`. Any signed-in Supabase user (not just admins) could insert, modify, or delete catalog data and images. `SELECT` on `catalogs`/`colors`/`designs` also exposed rows belonging to inactive or coming-soon categories.
- **Concrete Fix**:
  - Updated `supabase/migrations/001_initial_schema.sql` and created incremental migration `supabase/migrations/002_security_hardening.sql`.
  - Added `public.user_roles` (RLS enabled; zero client write policies) and `SECURITY DEFINER` function `public.is_admin()` verifying `app_metadata.role = 'admin'` or a matching `user_roles` entry.
  - Restricted public `SELECT` policies to `categories` (`is_active = true`), `catalogs` (active parent), `colors`, and `designs` (active non-coming-soon parent), and restricted all writes on tables and storage buckets exclusively to `public.is_admin()`.

### Finding 2 — Missing Server-Side Role Check, Login Brute-Force Limit, and Mass Assignment on `/admin` (High)
- **Location**: `server.ts` (lines 382–510), `src/pages/AdminPage.tsx` (lines 105–159)
- **What Was Happening**:
  1. `/api/admin/login` and `/api/admin/setup` had no rate limiting, allowing unlimited passcode guessing.
  2. `PUT /api/admin/categories/:id` (line 452) and `PUT /api/admin/catalogs/:id` (line 498) spread raw `...req.body` directly onto stored records (mass assignment, allowing `id` overwrite).
  3. `AdminPage.tsx` granted UI admin state to *any* Supabase session without checking an `admin` role claim, and no optional 2FA verification existed.
- **Concrete Fix**:
  - Added `loginLimiter` (5 requests / 15 min) on `/api/admin/login` and `/api/admin/setup`.
  - Upgraded `requireAdmin` in `server.ts` to verify Supabase JWTs + `is_admin` role server-side when Supabase is active, or signed HMAC session tokens (`Bearer` or `HttpOnly` cookie) in preview mode.
  - Added `/api/admin/session` and `/api/admin/logout` endpoints plus optional RFC 6238 TOTP 2FA verification (`server/security/totp.ts`, `ADMIN_TOTP_SECRET`).
  - Updated `AdminPage.tsx` to verify admin role via `supabase.rpc('is_admin')` / `/api/admin/session` and explicitly reject non-admin sessions.

### Finding 3 — Missing Server-Side Input Validation & XML Escaping (High)
- **Location**: `server.ts` (lines 119–125, 223–233, 318–323, 425–590)
- **What Was Happening**: Route parameters, query strings (`/api/catalog/search`), admin payloads (`image_url`, `cover_image`), and `/api/contact` lacked Zod validation. Unvalidated `image_url` values allowed dangerous schemes (`javascript:`), and `/sitemap.xml` interpolated slugs into XML without escaping.
- **Concrete Fix**:
  - Installed `zod` and created `server/security/schemas.ts` covering every query, param, auth, upload, CRUD, and inquiry endpoint (`safeUrlSchema` allows only `https://`, `http://`, or clean `/...` paths).
  - Replaced `...req.body` spreads with explicit allowlisted field updates.
  - Added `escapeXml()` and slug validation in `/sitemap.xml`, plus `src/lib/urlSafety.ts` (`safeImageUrl`) across `DesignLightbox.tsx`, `ColorDesignsModal.tsx`, `FavoritesDrawer.tsx`, and `AdminPage.tsx`, and Zod validation on `localStorage` reads in `src/lib/favorites.ts`.

### Finding 4 — Missing Magic-Byte File Validation, Size Limits, SVG Blocking & Private Originals Bucket (High)
- **Location**: `scripts/bulk-import.ts` (lines 98–155), `src/pages/AdminPage.tsx` (lines 785–791)
- **What Was Happening**: Bulk import checked filename extensions only without inspecting magic bytes or enforcing a file size cap; no authenticated admin image upload endpoint existed in `server.ts`, and no private storage bucket existed for raw originals.
- **Concrete Fix**:
  - Built `server/security/uploadValidator.ts` enforcing `.jpg`/`.jpeg`/`.png`/`.webp` extensions, 10 MB max size, magic-byte inspection (`FF D8 FF`, `89 50 4E 47`, `RIFF....WEBP`), SVG/HTML/XML/`<script` rejection, UUID file renaming, and `path.resolve` confinement.
  - Added `POST /api/admin/upload` in `server.ts` (Sharp metadata stripping + WebP conversion) and wired upload UI into `AdminPage.tsx`.
  - Hardened `scripts/bulk-import.ts` with magic-byte validation and `--keep-originals` archival into private `catalog-originals` Supabase bucket (`public: false`).

### Finding 5 — Missing HTTP Security Headers & Next.js Config Equivalent (High)
- **Location**: `server.ts` (no header middleware existed)
- **What Was Happening**: Responses omitted `Content-Security-Policy`, `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy`, and `Permissions-Policy`.
- **Concrete Fix**:
  - Implemented `securityHeadersMiddleware` in `server/security/headers.ts` and mounted it globally in `server.ts`.
  - Configured `CSP` (`object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, scoped `frame-ancestors`), `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `X-Frame-Options: SAMEORIGIN` when `STANDALONE_MODE=true` (using `frame-ancestors` in embedded preview mode so the AI Studio iframe stays functional).
  - *Next.js Reference Note*: If ported to Next.js, add the identical header set to `headers()` inside `next.config.ts`.

### Finding 6 — Unthrottled API Endpoints & Missing Bot Protection (High)
- **Location**: `server.ts` (lines 119, 318, 407, 577), `src/pages/ContactPage.tsx`
- **What Was Happening**: Search, media generation, contact submissions, and login had no rate limits or bot verification.
- **Concrete Fix**:
  - Implemented `server/security/rateLimiter.ts` with distributed Upstash Redis REST sliding-window support (`UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`) and bounded in-memory fallback.
  - Implemented `server/security/botProtection.ts` verifying hidden honeypot fields (`website`), submission elapsed time (`>= 800ms`), and Cloudflare Turnstile (`TURNSTILE_SECRET_KEY`) or hCaptcha (`HCAPTCHA_SECRET_KEY`), wired into `ContactPage.tsx` and `/api/contact` + `/api/sample-request`.

### Finding 7 — Raw Error Leaks, CORS Policy & Cookie Hardening (Medium)
- **Location**: `server.ts` (lines 182–208, 607–615), `src/lib/catalogApi.ts` (lines 32–33, 75, 136), `src/pages/AdminPage.tsx` (lines 193, 236, 289, 323)
- **What Was Happening**: No global Express error middleware existed (risking stack traces on malformed JSON or runtime faults), raw Supabase error messages were bubbled to client alerts, and no explicit CORS allowlist or `HttpOnly`/`Secure`/`SameSite` cookie policy existed.
- **Concrete Fix**:
  - Added global Express JSON syntax & error-handling middleware returning generic JSON errors without stack traces or sensitive logs.
  - Sanitized client-facing error messages in `catalogApi.ts` and `AdminPage.tsx`.
  - Enabled `app.set('trust proxy', 1)`, `strictApiCorsMiddleware` (origin allowlist, zero wildcards), `Origin`/`X-Requested-With` CSRF validation, and `HttpOnly; Secure; SameSite` cookie helpers (`setAdminSessionCookie` / `clearAdminSessionCookie`).

### Finding 8 — Keys, Secrets, WhatsApp Encoding & Dependency Audit (Low / Verified)
- **WhatsApp (`src/lib/whatsapp.ts`)**: Confirmed `encodeURIComponent` across all URL builders and added control-character stripping + field length caps (`cleanField`).
- **Secrets (`.env.example`, `.gitignore`, `src/lib/supabase.ts`)**: Verified `SUPABASE_SERVICE_ROLE_KEY` and all private secrets remain server-side only; no `.env` file or git history leaks exist in the workspace.
- **Dependencies (`bun audit`)**: Installed `zod` and ran `bun audit` across all 302 packages — **0 vulnerabilities found**.

---

## Verification Command Results
- `npm run test:security` (`scripts/test-rls.ts`): **PASS** (verified RLS enabled on all 6 tables, `public.is_admin()` write enforcement, private `catalog-originals` bucket, and magic-byte SVG/polyglot rejection).
- `bun audit`: **PASS** (`No vulnerabilities found (checked 302 packages)`).
