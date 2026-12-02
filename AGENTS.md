# AGENTS.md: Secure Development SOP

This file is binding. Read it fully before writing any code in this repository, and re-check the relevant sections before every feature, migration, API route, and deployment change. If a user request conflicts with this file, follow this file, explain the conflict in one or two sentences, and propose a secure alternative. Never silently skip a rule.

---

## 0. How to work

1. **Inspect first.** Read the existing codebase (framework, styling, structure, auth, DB schema) before changing anything. Match existing conventions and design language. Do not restyle or rewrite things that were not asked about.
2. **Threat-model before building.** For every new feature, write 3-5 lines before coding: who can call this, what data does it touch, what is the worst abuse, and which rules below apply.
3. **Build in small verified phases.** Finish and verify one phase before the next. After each phase, summarize what was built, how to test it, and any security assumptions.
4. **Secure by default.** If a choice is between convenient and secure, pick secure and note the tradeoff.
5. **Never fake security.** No placeholder auth, no "TODO: add auth later", no commented-out checks, no `// @ts-ignore` on security code. If something cannot be done safely now, stop and say so.
6. **Report, don't hide.** If you find an existing vulnerability while working, flag it in your summary even if it is out of scope.

---

## Background processes

- Before starting a server, check that the port is free. Use port 3100 for production checks and 3000 for dev. Run npm run build first so the server serves current code.
- Whenever you start a server, record its PID and stop it when you finish the task, using taskkill /PID <pid> /T /F. Never leave background Node processes running.
- If the port is already in use, stop the old process first, do not start another.
- Prefer a single script that starts the server, runs the checks, and stops the server, instead of leaving it running.
- At the end of every task, report any process you started that is still running.

---

## 1. Non-negotiables (never do these)

- Never trust the client for prices, totals, discounts, stock, roles, user IDs, order status, or payment status.
- Never hardcode secrets, API keys, tokens, or passwords. Never commit `.env` files. Never log secrets.
- Never expose `service_role` / admin / secret keys to the browser or any `NEXT_PUBLIC_*` / `VITE_*` variable.
- Never build SQL by string concatenation. Never use `eval`, `new Function`, or `child_process` with user input.
- Never use `dangerouslySetInnerHTML` / `innerHTML` with unsanitized content.
- Never store raw card data. Use hosted payment fields (Stripe Elements / Checkout or equivalent).
- Never rely on hiding UI or on middleware alone for authorization.
- Never disable TLS verification, CORS restrictions, CSRF protection, or RLS to "make it work".
- Never return full database rows to the client. Select only the fields needed.
- Never use sequential or guessable IDs for sensitive resources (orders, invoices, downloads).
- Never install a package without checking that it is real, maintained, and necessary.
- Never leave debug mode, verbose errors, test credentials, or seed admin accounts in production.

---

## 2. Input validation and output encoding

- Validate **every** input on the server with a schema library (Zod or equivalent): body, query, params, headers, cookies, form data, file metadata, webhooks.
- Use allowlists (known-good values), not denylists. Enforce type, length, range, format, and enum.
- Validate again on the server even when the client validates.
- Reject unknown fields (`.strict()`) to prevent **mass assignment**. Never spread request bodies into DB writes (`{...body}`). Pick fields explicitly.
- Encode output for its context. Rely on the framework's default escaping. Sanitize rich text with a vetted library (e.g. DOMPurify) on the server before storing or rendering.
- Treat user-generated content (names, order notes, reviews, addresses, support messages) as hostile everywhere, **especially in admin views**.
- Prevent path traversal: never build file paths from user input. Use generated IDs and an allowlist.
- Prevent open redirects: only redirect to relative paths or an allowlist of hosts.
- Prevent SSRF: if the server fetches a user-supplied URL, allowlist hosts, block private/internal IP ranges and cloud metadata addresses, and disable redirects or re-validate them.

---

## 3. Authentication and sessions

- Use a proven auth provider/library (Supabase Auth, Auth.js, Clerk, etc.). Do not hand-roll crypto, sessions, or password storage.
- If passwords are handled manually: argon2id or bcrypt only, with proper cost factors. Enforce a sensible minimum length, check against breached-password lists where possible, and allow long passphrases.
- Cookies: `HttpOnly`, `Secure`, `SameSite=Lax` (or `Strict`), scoped path/domain. Do not store access tokens in `localStorage`.
- Short-lived access tokens, rotating refresh tokens, server-side revocation on logout and password change.
- Regenerate the session on login and privilege change (prevent session fixation).
- Rate-limit and lock out login, signup, password reset, OTP, and magic-link endpoints (per IP **and** per account).
- Use generic error messages ("Invalid email or password") to prevent user enumeration, including on password reset and signup.
- Password reset tokens: random, single-use, short expiry, hashed at rest, invalidated after use.
- Require **MFA** for admin and staff accounts.
- Verify email ownership before trusting the email address.

---

## 4. Authorization and access control

- **Deny by default.** Every route, server action, API handler, and DB table requires an explicit permission check.
- Enforce authorization **on the server, per request, inside the handler**, not only in middleware or the UI.
- Check **ownership** on every object access (prevent IDOR): `WHERE id = $1 AND user_id = $session_user`.
- Roles live in the database or signed server-side claims. Never accept `role`, `is_admin`, `user_id`, `price`, or `status` from the client.
- Separate roles (customer, staff, admin) with least privilege. Staff do not get admin powers by default.
- Admin area: protected by role check on every route and action, MFA, audit logging, and ideally IP allowlisting or a non-obvious path (obscurity is only an extra layer, never the control).
- Database: **Row Level Security (RLS) enabled on every table**, with explicit policies. A table without RLS is a bug. Test policies using the anon key and a normal-user token, not only the admin key.
- Storage buckets: private by default; explicit read/write/delete policies; signed URLs with short expiry for private files.

---

## 5. API, CSRF, CORS, and rate limiting

- All state-changing requests use POST/PUT/PATCH/DELETE, never GET.
- CSRF protection on cookie-authenticated mutations: SameSite cookies plus anti-CSRF tokens or origin/referer checks. Treat Next.js Server Actions as public HTTP endpoints: they need their own auth and validation.
- CORS: allowlist exact origins. Never `*` together with credentials.
- Rate-limit all public endpoints, with stricter limits on login, signup, checkout, coupon, search, contact forms, and password reset. Use a shared store (Redis/Upstash/Cloudflare) so limits work across instances.
- Add bot protection (Cloudflare Turnstile / reCAPTCHA) on signup, login, contact forms, and checkout.
- Set request body size limits and timeouts. Paginate every list endpoint with a maximum page size.
- Return consistent, minimal error responses. No stack traces, SQL errors, file paths, or internal IDs to the client.
- GraphQL (if used): disable introspection in production, limit depth and complexity, limit batching.
- Make state-changing operations **idempotent** where retries can happen (payments, order creation, webhooks) using idempotency keys.
- Use DB transactions and row locks (or atomic SQL such as `UPDATE ... SET stock = stock - $n WHERE stock >= $n`) to prevent race conditions.

---

## 6. Secrets and configuration

- Secrets live only in environment variables or a secrets manager. Provide `.env.example` with placeholder values only.
- `.env*` (except `.example`) must be in `.gitignore`. If a secret was ever committed, treat it as leaked: rotate it.
- Separate keys per environment (dev/staging/prod). Use least-privilege API keys.
- Only variables intended to be public may carry the `NEXT_PUBLIC_` / `VITE_` prefix. Review every one.
- Production: debug off, source maps not publicly exposed (or uploaded to the error tracker only), default credentials removed, directory listing off.

### Security headers (set in config/middleware)
- `Content-Security-Policy`: strict. No `unsafe-inline`/`unsafe-eval` where avoidable; use nonces. `frame-ancestors 'none'` (or specific origins).
- `Strict-Transport-Security` (HSTS) with long max-age and includeSubDomains
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy`: disable unused features (camera, mic, geolocation)
- `X-Frame-Options: DENY` (or CSP frame-ancestors)
- Cookies flagged `Secure` + `HttpOnly` + `SameSite`
- Force HTTPS everywhere; no mixed content.

---

## 7. File uploads

- Validate size, extension, and **actual content type** (magic bytes) on the server. Do not trust the client MIME type.
- Allowlist formats (e.g. jpg, png, webp, pdf). Treat SVG as dangerous: reject or sanitize.
- Rename files to random IDs. Never use the user's filename in storage paths.
- Store in isolated storage (Supabase Storage / S3), never in a web-executable directory. Never execute uploaded files.
- Strip EXIF metadata from images where privacy matters. Scan for malware if files are shared with other users.
- Set `Content-Disposition` and `X-Content-Type-Options: nosniff` on served files. Enforce per-user quotas.

---

## 8. Dependencies and supply chain

- Prefer well-maintained, widely used packages. Check name spelling (typosquatting) before installing.
- Commit lockfiles. Pin versions. Run `npm audit` (or equivalent) and fix high/critical issues. Enable Dependabot/Renovate.
- Avoid unnecessary packages; fewer dependencies mean a smaller attack surface.
- Third-party scripts (analytics, chat, tag managers): minimize, load with Subresource Integrity where possible, and **never load them on checkout or payment pages** unless essential.
- Never use nulled/pirated themes or plugins (WordPress/WooCommerce). Keep CMS core and plugins updated; remove unused ones.
- WordPress hardening: disable `xmlrpc.php` if unused, limit login attempts, change default admin username, disable file editing in the dashboard, restrict `wp-admin`.

---

## 9. Ecommerce rules (apply to any store, cart, or checkout)

### Pricing and cart
- The cart stores **only product/variant IDs and quantities**. Price, discounts, shipping, and tax are recomputed on the server from the database at checkout and at payment-intent creation.
- Quantities must be integers, minimum 1, with a sane maximum. Reject negative, zero, fractional, or huge values.
- Recheck product `is_active`, stock, and variant validity at checkout.
- Order items store a **snapshot** (name, price, image, qty) at purchase time.
- Money is stored as integers (minor units) or exact decimals, never floats. Currency is set server-side.

### Coupons and promotions
- Validate server-side: active, not expired, min order, per-user and total usage limits, eligible products.
- Redeem inside a DB transaction with locking so a single-use code cannot be redeemed twice concurrently.
- Rate-limit coupon attempts. Use unguessable codes. Define stacking rules explicitly (default: no stacking).
- Gift cards and loyalty/wallet balances: server-side only, transactional updates, rate-limited lookups, no balance enumeration.

### Inventory
- Decrement stock atomically at order placement. Never oversell.
- Use cart/reservation expiry to limit inventory hoarding. Add purchase limits and bot protection for limited drops.
- Cancellation/refund restores stock in a transaction.

### Orders
- Order status and payment status change **only** server-side via trusted code paths (admin action or verified webhook), never via a client-supplied field.
- Order numbers shown to customers can be readable, but the access key is an unguessable UUID or signed token. Always check ownership; for guest orders, require order number **plus** email or a signed link with expiry.
- Order success pages must verify real payment state from the DB or gateway, never from a URL parameter.

### Payments
- Use hosted fields / hosted checkout (Stripe Checkout, Elements, or equivalent). Card data must never touch your servers or logs (PCI-DSS scope reduction).
- Create the payment intent server-side with the server-computed amount and currency.
- **Verify webhook signatures.** Confirm event data, handle events idempotently (store processed event IDs), and tolerate replays and out-of-order delivery.
- Mark an order paid only after a verified webhook or server-side gateway confirmation.
- Defend against card testing: CAPTCHA, rate limits, velocity checks, gateway fraud tools (e.g. Stripe Radar), and block repeated failed attempts.
- Handle failures explicitly: out of stock mid-checkout, declined payment, abandoned payment, duplicate submissions (disable button and use idempotency keys).
- Refunds: server-side only, admin-authorized, logged, and protected against double refunds.

### Customer data and privacy
- Collect the minimum PII necessary. Never expose other users' PII in API responses.
- Encrypt in transit (TLS) and at rest. Mask sensitive values in the UI and logs (e.g. phone, address where possible).
- Provide account data export and deletion paths (GDPR/CCPA readiness), a privacy policy, and consent for marketing email.
- Email templates: no sensitive data beyond what is needed. Links expire. Protect contact/newsletter forms from header injection and use as a spam relay.

### Reviews and user content
- Sanitize on input **and** escape on output. Only verified purchasers may review (if applicable). Rate-limit and moderate.

---

## 10. Admin dashboard rules

- Every admin route, server action, and API: authenticated, role-checked server-side, validated, and logged.
- Admin tables render user-controlled data (customer names, notes, addresses) as plain escaped text. This prevents stored XSS from escalating to admin takeover.
- **CSV/Excel export:** neutralize formula injection by prefixing cells that start with `=`, `+`, `-`, `@`, tab, or carriage return with a single quote.
- Destructive actions (delete, refund, role change) require confirmation, are logged with who/what/when, and prefer soft-delete.
- Maintain an **audit log** table: actor, action, target, before/after, IP, timestamp. Admins cannot edit or delete audit logs.
- No shared admin accounts. Support separate staff roles with granular permissions.
- Never ship a default admin password. Create the first admin via a documented one-time script or invite flow.

---

## 11. Logging, monitoring, and incident readiness

- Log security events: logins (success/failure), password resets, role changes, admin actions, payment events, webhook failures, rate-limit hits, authorization failures.
- Never log passwords, tokens, full card data, secrets, or full PII.
- Add error tracking (e.g. Sentry) with PII scrubbing and alerts for spikes in 401/403/500s and payment failures.
- Automated, encrypted backups with periodic restore tests. Document how to rotate secrets and disable accounts quickly.

---

## 12. Frontend and client-side

- Use framework escaping. Treat URL params, `postMessage` data, and local storage as untrusted.
- Add `rel="noopener noreferrer"` on external `target="_blank"` links.
- Do not put secrets, internal URLs, or business logic that must be trusted into client bundles.
- Use `next/image` (or equivalent) with an allowlist of remote image domains.
- Avoid sensitive data in URLs and query strings.
- Autocomplete attributes on forms should be correct (`autocomplete="new-password"`, etc.).

---

## 13. Database rules (Postgres / Supabase)

- Use migrations for all schema changes. No manual production edits.
- Enable RLS on all tables and write explicit policies per role and operation (select/insert/update/delete). Verify them with tests.
- Use `SECURITY DEFINER` functions sparingly, with a fixed `search_path` and input validation.
- Add constraints: `NOT NULL`, `CHECK` (e.g. `stock >= 0`, `price >= 0`, `quantity > 0`), foreign keys, unique indexes.
- Use least-privilege DB roles. The app never connects as a superuser.
- Never expose the `service_role` key outside trusted server code. Never use it for requests that originate from user input without independent authorization checks.

---

## 14. Testing and definition of done

A feature is **not done** until all of these pass:

- [ ] Inputs validated server-side with strict schemas
- [ ] Authentication required where applicable; authorization and ownership checked server-side
- [ ] Tested as: anonymous, normal user A accessing user B's data, and admin
- [ ] RLS policies exist and were tested for any new or changed table
- [ ] No secrets in code, client bundle, or logs
- [ ] Rate limiting on any new public or sensitive endpoint
- [ ] Prices, totals, stock, and coupons computed server-side (ecommerce)
- [ ] Webhooks verified and idempotent (payments)
- [ ] User content escaped/sanitized; no unsafe HTML rendering
- [ ] Error states handled with safe, generic messages
- [ ] Security-relevant events logged
- [ ] `npm audit` clean for high/critical; lockfile committed
- [ ] Types strict; no `any` in security-sensitive code
- [ ] Automated tests exist for auth, access control, and pricing/checkout logic

Where possible, write tests that attempt the attacks: changing another user's ID, sending a negative quantity, tampering with a price, replaying a webhook, redeeming a coupon concurrently, posting a script tag in a text field.

---

## 15. Pre-launch checklist

- [ ] HTTPS enforced, HSTS enabled, security headers verified (securityheaders.com or similar)
- [ ] All environment variables set correctly in production; debug and verbose errors off
- [ ] Default and test accounts removed; first admin created securely with MFA
- [ ] RLS verified on every table with the anon key
- [ ] Storage buckets reviewed for correct public/private settings
- [ ] Webhook endpoints verified with real signature checks
- [ ] Rate limiting and bot protection active
- [ ] Backups configured and a restore tested
- [ ] Error monitoring and alerting configured
- [ ] Dependencies audited; unused packages removed
- [ ] `.env`, `.git`, backups, and source maps not publicly accessible
- [ ] Privacy policy, terms, cookie consent (where required) in place
- [ ] Full end-to-end test of signup, login, checkout, payment, refund, and admin flows

---

## 16. Response format for the agent

At the end of each task, include a short **Security Notes** section covering:

1. Which rules from this file applied
2. Any assumptions made
3. Anything intentionally deferred, and why (with a clear TODO the user must act on)
4. Any vulnerabilities spotted in existing code

If a request would violate this file, stop, say which rule it violates, and offer a compliant alternative before proceeding.
