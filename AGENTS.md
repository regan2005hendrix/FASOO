<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

---

# FASOO — Project Reference & Agent Knowledge Map

> **Agent Workflow Rule:** Read this file and [SECURITY.md](SECURITY.md) first before scanning the repository. Jump directly to the relevant file/line range listed below instead of broad codebase searches.

## 1. Project Overview & Environment
- **Product:** FASOO — Gourmet Cloud Kitchens & On-Demand Food Delivery Platform (`https://fasoofood.vercel.app`)
- **Framework & Runtime:** Next.js `16.4.6` (App Router, Turbopack, `experimental.inlineCss: true`, `withWorkflow`), React `19.3.0`, TypeScript `5`, Tailwind CSS `v4`
- **Backend & Auth:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`) — PostgreSQL + Row-Level Security (RLS) + Triggers
- **CMS:** Sanity (`next-sanity`, `@sanity/image-url`, workspace in `cms/`)
- **Payments:** Razorpay Checkout + Server Verification + Cash on Delivery (`COD`)
- **Durable Workflows:** Vercel Workflow SDK (`workflow@^5.9.0`, docs in `node_modules/workflow/docs/`)
- **Analytics:** Vercel Analytics (`@vercel/analytics`) — Google Tag Manager has been intentionally removed (`a6d7732`)
- **Shell Note (Windows PowerShell 5.1):** Use `;` instead of `&&` (or `cmd /c "..."`), and `Select-String` instead of `rg`/`grep`.

---

## 2. Pages & Frontend Map (`src/app/` & `src/components/`)

| Route | File(s) | Purpose |
|---|---|---|
| `/` | `src/app/page.tsx` | Main storefront (mobile-first SSR + desktop view), banners, categories, Veg toggle, search, `Refer & Earn`, cart/order modals, header-docked mobile `FAS-AI` |
| `/[category]/[[...item]]` | `src/app/[category]/[[...item]]/page.tsx` | Deep-linked category, restaurant, and dish URLs wrapping `HomePage` |
| `/login` | `src/app/login/page.tsx` | Sign-in wrapper with `sanitizeInternalRedirect` (`?next=`) |
| `/auth/callback` | `src/app/auth/callback/route.ts` | PKCE `?code=` and cross-device `?token_hash=&type=` verification |
| `/reset-password` | `src/app/reset-password/page.tsx` | Password recovery with StrictMode-safe `verifyRecoveryTokenOnce` |
| `/cart` | `src/app/cart/page.tsx` | Cart summary, coupon/referral check, server bill preview |
| `/checkout` | `src/app/checkout/page.tsx` | Delivery/Pickup checkout (`PaymentModal` + COD) |
| `/orders` | `src/app/orders/page.tsx` | Order history, `CustomerTrackingModal`, `InvoiceModal`, `OrderChatDrawer`, ratings |
| `/profile` | `src/app/profile/page.tsx` | Saved addresses, avatar upload (`/api/profile/avatar`), referral code |
| `/delivery` | `src/app/delivery/page.tsx`, `src/components/delivery/DeliveryDashboardClient.tsx` | Rider order pool (`availableOrders`), claim, stage transitions, doorstep OTP (`hasDeliveryOtp`), COD collection |
| `/delivery/profile` | `src/app/delivery/profile/page.tsx`, `src/components/delivery/DeliveryProfileClient.tsx` | Rider availability, vehicle details, earnings charts, avatar upload |
| `/partner` | `src/app/partner/page.tsx`, `src/components/partner/PartnerApplicationClient.tsx` | Public Kitchen & Delivery Partner onboarding form |
| `/admin` | `src/app/admin/page.tsx`, `src/components/admin/*` | Private HMAC-SHA256 gated Admin Console (analytics, presence, partner approvals, order assignment, COD ledger, ratings) |
| `/support`, `/hygiene`, `/refunds`, `/privacy`, `/terms`, `/security` | `src/app/*/page.tsx`, `src/components/information/InformationPage.tsx` | CMS-backed informational & policy pages |

**Key Shared Client Components:**
- `src/context/AuthContext.tsx` — Supabase session, profile fetch, `resetPassword`, `updateProfile`
- `src/components/auth/AuthModalClient.tsx` & `AuthModal.tsx` — Lazy-loaded auth modal + `PresenceTracker`
- `src/components/banner/BannerCarousel.tsx`, `BannerMedia.tsx`, `HomepageVideoBanner.tsx` — Hero carousel & video banner
- `src/components/chat/HomeChatbot.tsx` — Offline `FAS-AI` UI (dynamic import; mobile opens from header)
- `src/components/referrals/ReferralModal.tsx`, `src/components/PaymentModal.tsx`, `src/components/BrandLogo.tsx`

---

## 3. API Routes Map (`src/app/api/`)

- **CMS & Catalog:** `banners`, `categories`, `coupons`, `dishes`, `layout`, `prices`, `restaurants`, `video-banner`
- **Cart, Orders & Referrals:**
  - `cart/calculate-bill/route.ts` — Rate-limited; rejects invalid/non-positive/fractional quantities (`400`)
  - `orders/create/route.ts` — Auth + CSRF + rate limit + `resolveAndCalculateServerBill` + Razorpay verification + `crypto.randomInt` OTP + atomic coupon/voucher handling
  - `orders/[orderId]/tracking/route.ts`, `messages/route.ts`, `rating/route.ts` — Participant-checked tracking, chat, and ratings
  - `referrals/me/route.ts` (uses canonical `https:` origin), `referrals/validate/route.ts`
- **Payments:** `payment/create-order/route.ts` (server-priced, prod fail-closed `503`), `payment/verify/route.ts`, `payment/webhook/route.ts`
- **Profile & Delivery:** `profile/avatar/route.ts`, `delivery/me/route.ts`, `delivery/avatar/route.ts`, `delivery/orders/route.ts`, `delivery/orders/[orderId]/claim|cod|stage/route.ts`
- **Partner & Admin:** `partner/apply/route.ts`, `admin/auth/route.ts`, `admin/analytics/route.ts`, `admin/delivery/route.ts`, `admin/delivery/applications|assign|cod|partners|ratings/route.ts`
- **Utilities & Workflows:** `health/route.ts`, `geocode/reverse/route.ts`, `workflows/demo/route.ts`

---

## 4. Core Server & Domain Libraries (`src/lib/` & `src/workflows/`)

- **Security & Auth:** `security.ts` (`rejectCrossOrigin`, `enforceRateLimit`, `requestIp`, `escapeHtml`), `adminAuth.ts`, `deliveryAuth.ts`, `redirects.ts`, `imageValidation.ts` (`detectImageFromBuffer`), `supabase/{client,server,admin}.ts`
- **Pricing & Coupons:** `pricing.ts`, `serverPricing.ts` (`resolveAndCalculateServerBill`), `coupons.ts`
- **Domain & Cache:** `deliveryWorkflow.ts`, `deliveryQueueCache.ts`, `deliveryPageCache.ts`, `adminAnalytics.ts`, `chatbot/fasooChatEngine.ts`, `location/{live-location,location-data}.ts`, `cms-defaults.ts`, `informationPages.ts`, `homepageVideo.ts`, `slugs.ts`, `schema.ts`
- **Workflows:** `src/workflows/order-followup.ts` (`"use workflow"` / `"use step"`)

---

## 5. Database Migrations (`supabase/migrations/`)

1. `20261106_fasoo_schema.sql` — Core tables & enums
2. `20261107_create_avatars_bucket.sql` — Storage bucket setup
3. `20261108_fix_addresses_coords.sql` — Address latitude/longitude columns
4. `20261109_fix_auth_trigger.sql` — Initial auth profile trigger
5. `20261112_delivery_partner_system.sql` — Delivery partners, tracking, COD, ratings, messages
6. `20261113_referral_rewards_system.sql` — Referrals & reward vouchers
7. `20261115_security_fixes_rls.sql` — Initial RLS hardening
8. `20261120065619_server_security_rate_limits.sql` — `consume_security_rate_limit` RPC
9. `20261120071203_harden_customer_writes_and_security_limits.sql` — Browser write revokes & `protect_profile_privileges()`
10. `20261128_security_qa_remediation.sql` — Hardcoded `'customer'` signup role, `avatar_url` scheme guard, `idx_orders_unique_razorpay_payment_id`, `enforce_single_use_order_coupon()`

---

## 6. Critical Product & Performance Invariants
- **No Gold Membership:** Gold Membership was permanently removed (`9161039`) — never re-add it.
- **Support Hours:** Footer & support copy is **`9 AM–1 AM Support`** (never `24/7 Live Support`).
- **Mobile Performance:** Keep `experimental.inlineCss: true` in `next.config.ts`, `preload` + `fetchPriority="high"` on hero LCP (`BannerMedia.tsx`), `mobilePosterUrl` at `480px` + `IntersectionObserver` lazy video on mobile (`HomepageVideoBanner.tsx`), header-docked mobile `FAS-AI`, and lazy `AuthModal`/`ReferralModal`.
- **Workflow Middleware:** Keep `.well-known/workflow/` excluded in `src/middleware.ts`.
