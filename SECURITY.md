# FASOO — Security Audit & Hardening Log

This document summarizes every security vulnerability identified during internal and end-to-end security QA audits of **FASOO** (`https://fasoofood.vercel.app`) and the exact remediations implemented across application code and Supabase PostgreSQL.

> **Zero Secrets Policy:** No API secrets, service-role keys, webhook secrets, or admin credentials are stored in this repository. All sensitive values are injected via environment variables at runtime.

---

## 1. Access Control & Authorization (`A-01` – `A-07`)

| ID | Severity | Vulnerability / Gap | Fix Implemented |
|---|---|---|---|
| **A-01** | Verified | Admin & Delivery route protection | `/admin` and `/api/admin/*` verify server-only credentials using `crypto.timingSafeEqual` and `HttpOnly`, `SameSite=Strict` HMAC-SHA256 cookies (`src/lib/adminAuth.ts`, `src/app/api/admin/auth/route.ts`). `/api/delivery/*` requires authenticated Supabase partner context. |
| **A-02** | **High** | Open redirect on `/login?next=//evil.com` | Sanitized all `?next=` redirect targets with `sanitizeInternalRedirect` (`src/lib/redirects.ts`), rejecting `//`, `/\`, backslashes, and external origins (`3a7cd46`). |
| **A-02b** | **Medium** | Pre-claim customer PII (`formatted_address`, `customerName`) exposed in `GET /api/delivery/orders` | Scrubbed `availableOrders` to return `"FASOO Customer"` and coarse `{ area_street, city, pincode }` until a rider claims the order (`3a7cd46`). |
| **A-03** | **Critical** | `handle_new_user()` signup trigger trusted `raw_user_meta_data->>'role'` | Rewrote `public.handle_new_user()` (`SECURITY DEFINER SET search_path = ''`) in `supabase/migrations/20261128_security_qa_remediation.sql` to hardcode `'customer'::public.user_role`. |
| **A-04** | Verified | Customer RLS write hardening | Restricted browser writes on `orders`, `order_items`, `user_reward_vouchers`, `referral_redemptions`, and `user_referrals` to `service_role`, while enforcing `protect_profile_privileges()` on `profiles` (`20261120071203_harden_customer_writes_and_security_limits.sql`). |
| **A-06** | Verified | Password recovery token reuse & expiry | `/reset-password` and `/auth/callback` enforce Supabase single-use recovery verification with StrictMode deduplication and scrub query tokens from browser history (`bc4e4c9`). |
| **A-07** | **High** | Plaintext `delivery_otp` leaked in `GET /api/delivery/orders` + weak PRNG + unthrottled OTP guessing | Stripped `delivery_otp` from `GET /api/delivery/orders` (`hasDeliveryOtp` flag instead), switched OTP generation to `crypto.randomInt(1000, 10000)`, and added `enforceRateLimit("delivery-otp", ..., 5, 900)` on `/api/delivery/orders/[orderId]/stage` (`3a7cd46`). |

---

## 2. Business Logic Abuse (`B-01` – `B-04`)

| ID | Severity | Vulnerability / Gap | Fix Implemented |
|---|---|---|---|
| **B-01** | **Medium** | Client-submitted prices/quantities in payment & bill routes | Created `resolveAndCalculateServerBill` (`src/lib/serverPricing.ts`) to resolve authoritative prices from `menu_items` and enforce integer quantities `1..10`; wired into `/api/payment/create-order` and `/api/orders/create`, plus strict `400` quantity validation in `/api/cart/calculate-bill` (`e18d7f8`). |
| **B-02** | **High** | Expired `FASOO100` coupon, `|| validFriendOrders.length > 0` referral voucher bypass, and TOCTOU multi-session coupon race | Enforced coupon expiry in `src/lib/coupons.ts`; removed the `validFriendOrders.length > 0` fallback and unauthenticated 500-profile scan in `/api/referrals/validate` & `/api/orders/create`; added `enforce_single_use_order_coupon()` trigger with `pg_advisory_xact_lock` and atomic voucher rollback (`3a7cd46`). |
| **B-04** | **High** | Unpaid `"pending"` Razorpay orders placed as `"placed"`, production sandbox fallback, and payment replay | Configured `/api/payment/create-order` to fail closed (`503`) in production without real keys; gated `"Instant Test Simulation"` out of production; required `paymentStatus === "captured"` + Razorpay signature + Razorpay Payment API status/amount verification + `idx_orders_unique_razorpay_payment_id` unique index (`3a7cd46`). |

---

## 3. Injection & Input Validation (`C-01` – `C-04`)

| ID | Severity | Vulnerability / Gap | Fix Implemented |
|---|---|---|---|
| **C-01** | Verified | SQLi & query injection | Supabase parameterized queries and strict `isValidUuid()` guards reject malformed IDs (`400`); Sanity GROQ queries use bound parameters. |
| **C-02 / C-03** | Verified | Stored XSS, prompt injection & `avatar_url` scheme abuse | Offline `FAS-AI` refuses prompt-injection attempts and React escapes output without HTML injection; `protect_profile_privileges()` and `handleSelectAvatar` enforce `^(https://|/assets/)` on profile avatars; partner applications escape HTML fields (`escapeHtml`). |
| **C-04** | **Medium** | Avatar upload trusted client `Content-Type` header only | Created `detectImageFromBuffer` (`src/lib/imageValidation.ts`) checking JPEG, PNG, and WebP magic bytes on `/api/delivery/avatar` and `/api/profile/avatar`, routing customer uploads through `/api/profile/avatar` (`3a7cd46`). |

---

## 4. Infrastructure, CSRF & Rate Limiting (`D-01` – `D-04`)

| ID | Severity | Vulnerability / Gap | Fix Implemented |
|---|---|---|---|
| **D-01 / D-02** | Verified | Secret exposure in JS bundles or git history | Scanned live `/_next/static/*.js` chunks and `git log` history for `.env*` files and live secret prefixes (`rzp_live_`, `sb_secret_`, private PEMs) — `0` live secrets exposed. |
| **D-03** | **High** | Missing CSRF origin checks & rate limiting on mutating routes | Applied `rejectCrossOrigin` (`403` on cross-site requests) and Postgres-backed `enforceRateLimit` across `orders/create`, `payment/create-order`, `payment/verify`, `cart/calculate-bill`, `referrals/validate`, `orders/[orderId]/messages`, `orders/[orderId]/rating`, `delivery/me`, `delivery/avatar`, `profile/avatar`, `delivery/orders/[orderId]/claim`, `delivery/orders/[orderId]/cod`, `partner/apply`, `admin/auth`, and `admin/delivery/*` (`3a7cd46`). |
| **D-04** | **Medium** | `x-forwarded-host` / `host` header poisoning in `/api/referrals/me` | Derived `referralLink` strictly from validated `https:` `NEXT_PUBLIC_SITE_URL` or `https://fasoofood.vercel.app` (`3a7cd46`). |
