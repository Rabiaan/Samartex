# Security Summary

**Reviewed Files**: 17
**Issues Resolved**: 10

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Overly Broad Database Write Policies | `supabase/migrations/001_initial_schema.sql` | 101 | Write policies allowed any signed-in user (`auth.role() = 'authenticated'`) to modify or delete catalog records and media. | Critical | Fixed | Replaced permissive write policies with `public.is_admin()` checks backed by `public.user_roles` and `app_metadata.role`, added `002_security_hardening.sql`, and restricted public reads to active catalog records. |
| Missing Login Rate Limit & Mass Assignment | `server.ts` | 407, 452, 498 | Admin login/setup had no brute-force limit, and category/catalog update routes spread raw `req.body` directly onto records. | High | Fixed | Added 5-attempt/15-min sliding-window rate limiting on login/setup, server-side role verification, optional TOTP 2FA, and strict Zod allowlisted update fields. |
| Client-Only Admin Role Assumption | `src/pages/AdminPage.tsx` | 105 | When Supabase Auth was active, any signed-in user session unlocked the admin UI without checking admin role permissions. | High | Fixed | Added `is_admin()` RPC and `/api/admin/session` server verification, rejecting non-admin accounts on sign-in. |
| Unvalidated Query, Form & URL Inputs | `server.ts` | 121, 319, 577 | Search queries, media parameters, XML sitemap slugs, and inquiry forms lacked strict schema validation and URL scheme checks. | High | Fixed | Added Zod schemas (`server/security/schemas.ts`), XML escaping for `/sitemap.xml`, `safeImageUrl` scheme filtering, and Zod validation for `localStorage` favorites. |
| Unchecked Image Uploads & Missing Originals Bucket | `scripts/bulk-import.ts` | 98 | Image uploads checked filename extensions only without magic-byte verification, size limits, or private archival for originals. | High | Fixed | Created `server/security/uploadValidator.ts` (10 MB limit, JPEG/PNG/WebP magic bytes, SVG/script rejection, UUID filenames, Sharp re-encoding), added `/api/admin/upload`, and added private `catalog-originals` bucket. |
| Missing HTTP Security Headers | `server.ts` | 115 | Responses did not include CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, or `Permissions-Policy`. | High | Fixed | Added `securityHeadersMiddleware` in `server/security/headers.ts` setting CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy, and conditional `X-Frame-Options`. |
| Unthrottled APIs & Missing Bot Protection | `server.ts` | 318, 577 | Public search and contact routes lacked rate limits and spam/bot protection. | High | Fixed | Added Upstash-compatible sliding-window rate limiters (`server/security/rateLimiter.ts`) plus honeypot, timing, and Turnstile/hCaptcha checks (`server/security/botProtection.ts`). |
| Unhandled Error Leaks & Raw DB Errors | `server.ts`, `src/lib/catalogApi.ts` | 182, 32 | Malformed JSON or runtime faults could return default error details, and raw Supabase messages were surfaced to UI alerts. | Medium | Fixed | Added global JSON/unhandled error middleware returning sanitized JSON errors and mapped database errors to safe messages. |
| Missing Explicit CORS & Session Cookie Flags | `server.ts` | 115 | API routes lacked an origin allowlist and hardened `HttpOnly; Secure; SameSite` cookie attributes. | Medium | Fixed | Enabled `trust proxy`, added origin-allowlist CORS (`strictApiCorsMiddleware`), `Origin`/`X-Requested-With` CSRF verification, and `HttpOnly; Secure; SameSite` cookie helpers. |
| Untrusted Control Chars in WhatsApp Links | `src/lib/whatsapp.ts` | 20 | Already used `encodeURIComponent`, but individual fields lacked length bounds and control-character stripping. | Low | Fixed | Added `cleanField` stripping control/newline characters and enforcing bounded message lengths before `encodeURIComponent`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Keys & Secrets | `.env.example`, `.gitignore`, `src/lib/supabase.ts` | `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSCODE`, `ADMIN_TOTP_SECRET`, and `TURNSTILE_SECRET_KEY` are kept strictly in server `process.env` without client env prefixes. |
| Dependencies | `package.json`, `bun.lock` | `bun audit` checked all 302 installed packages (including `zod`) with zero known vulnerabilities. |
| WhatsApp URLs | `src/lib/whatsapp.ts` | Phone numbers are stripped to digits and all dynamic inquiry text is sanitized and encoded with `encodeURIComponent`. |

## PoC Verification

### 1. Unauthenticated Admin Mutation & Mass Assignment
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Auth Enforcement & Mass Assignment |
| Impact | High |
| Affected File | `server.ts:446` |
| Test Scenario | `PUT /api/admin/catalogs/catlog-1` sent without credentials or with `{ "id": "hijacked-id" }` |

#### How It Was Fixed
`requireAdmin` verifies a valid admin JWT or HMAC-signed token/cookie before entering the handler, and `updateCatalogSchema` strips unrecognized fields including `id`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at `PUT /api/admin/catalogs/:id` (`server.ts`) | Hits `requireAdmin` middleware |
| 2 | Missing valid Bearer token or signed `st_admin_session` cookie | Returns `401 Admin authentication required.` |
| 3 | Even if authenticated, `updateCatalogSchema.safeParse` parses only allowlisted fields | **`id` mutation and unauthenticated access blocked** |

#### Conclusion
**Fix Verified** - Unauthenticated callers cannot invoke admin endpoints and `id` fields cannot be overwritten.

---

### 2. Disguised SVG Script Upload
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsafe File Upload / Script Payload |
| Impact | High |
| Affected File | `server/security/uploadValidator.ts:36` |
| Test Scenario | Uploading `<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>` renamed as `disguised.png` (`image/png`) |

#### How It Was Fixed
`validateImageUpload` checks extension, size (`<= 10 MB`), MIME type, leading markup tokens (`<svg`, `<?xml`, `<script`), and binary magic bytes before Sharp re-encodes to WebP.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Payload enters `POST /api/admin/upload` or `scripts/bulk-import.ts` | Passed to `validateImageUpload` |
| 2 | `detectImageMagicBytes` inspects leading bytes and detects `<svg` / `<script` | Returns `null` immediately |
| 3 | Handler returns `400 Invalid or unsafe image signature` | **Malicious upload blocked cleanly** |

#### Conclusion
**Fix Verified** - Disguised SVG and non-image payloads are rejected prior to image processing or storage.
