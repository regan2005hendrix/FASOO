# FASOO — Gourmet Cloud Kitchens & On-Demand Food Delivery Platform

One day when I was scrolling to order food, I saw a website with a decent UI, but it was not user-friendly. The performance was too low, taking too much time, and there was no payment gateway like cash on delivery or a delivery partner option, so I decided to build something far better from the ground up. That moment sparked a personal challenge: **why not build a complete, production-grade food delivery website in a month?** I started **FASOO** on **November 3rd, 2026**, in the afternoon, sketching and refining the UI/UX design first so every interaction felt fast, intuitive, and attractive. From there, I moved into full-stack development on **November 5th**, building the storefront, ordering logic, Supabase database, authentication, delivery partner workflow, and admin operations—completing core development on **November 24th**, integrating **Sanity Headless CMS** on **November 26th**, and spending **3–4 days (November 27th–30th)** running end-to-end QA, security audits, UX reviews, and mobile performance optimizations before wrapping up around **December 1st, 2026**.

**Live Website:** [https://fasoofood.vercel.app](https://fasoofood.vercel.app)

---

## Table of Contents

- [Project Timeline & Build Journey](#project-timeline--build-journey)
- [Complete Site Map (All Live Pages)](#complete-site-map-all-live-pages)
- [System Architecture & Logic Flow](#system-architecture--logic-flow)
- [Pages & Visual Walkthrough](#pages--visual-walkthrough)
- [Technology Stack](#technology-stack)
- [Security & Performance Highlights](#security--performance-highlights)
- [Getting Started (Local Development)](#getting-started-local-development)

---

## Project Timeline & Build Journey

- **Nov 3, 2026 (Afternoon):** Project initiated & UI/UX design started
- **Nov 5, 2026:** Full-stack development started (Next.js frontend, API routes, Supabase Postgres & Auth, Razorpay + COD, Delivery & Admin portals)
- **Nov 24, 2026:** Core application & backend feature development completed
- **Nov 26, 2026:** Sanity Headless CMS integration completed (banners, video banner, dishes, coupons, dynamic pricing, layout & policy pages)
- **Nov 27 – Nov 30, 2026 (3–4 Days):** End-to-end functional QA, cybersecurity audit, UX review & mobile Lighthouse optimization (final testing wrapped on **Nov 30, 2026**)
- **Dec 1, 2026:** Project completion & production showcase

```mermaid
flowchart TD
    T1["Nov 3, 2026 (Afternoon)<br/>Project Initiated & UI/UX Design Started"] --> T2["Nov 5, 2026<br/>Core Full-Stack Development Started"]
    T2 --> T2A["Storefront, Search, Veg Filter & Offline FAS-AI"]
    T2 --> T2B["Supabase Auth, Postgres RLS & Order Engine"]
    T2 --> T2C["Razorpay + COD, Delivery Portal & Admin Console"]
    T2A --> T3["Nov 24, 2026<br/>Core Development Completed"]
    T2B --> T3
    T2C --> T3
    T3 --> T4["Nov 26, 2026<br/>Sanity Headless CMS Integration Completed"]
    T4 --> T5["Nov 27 – Nov 30, 2026 (3–4 Days)<br/>Security Audit, E2E QA, UX & Mobile Performance Testing"]
    T5 --> T6["Dec 1, 2026<br/>Production Launch & Portfolio Showcase"]
```

---

## Complete Site Map (All Live Pages)

| Area | Route | Live Link | Purpose |
|---|---|---|---|
| **Storefront** | `/` | [fasoofood.vercel.app](https://fasoofood.vercel.app/) | Main desktop & mobile storefront, banners, categories, Veg filter, search, FAS-AI chat |
| **Deep Links** | `/[category]/[[...item]]` | [/burger/the-smash-house](https://fasoofood.vercel.app/burger/the-smash-house) | Direct shareable URLs for categories, kitchens, and individual dishes |
| **Sign In / Sign Up** | `/login` | [/login](https://fasoofood.vercel.app/login) | Email/Password & Google OAuth sign-in with open-redirect protection |
| **Auth Callback** | `/auth/callback` | `/auth/callback` | PKCE & cross-device `token_hash` verification redirect handler |
| **Password Recovery** | `/reset-password` | [/reset-password](https://fasoofood.vercel.app/reset-password) | Forgot-password email recovery & password update flow |
| **Cart** | `/cart` | [/cart](https://fasoofood.vercel.app/cart) | Cart review, server bill preview, coupon & referral voucher validation |
| **Checkout** | `/checkout` | [/checkout](https://fasoofood.vercel.app/checkout) | Delivery/Pickup selection, Razorpay online payment, or Cash on Delivery |
| **Order History** | `/orders` | [/orders](https://fasoofood.vercel.app/orders) | Live order tracking timeline, invoice modal, rider chat, delivery ratings |
| **Customer Profile** | `/profile` | [/profile](https://fasoofood.vercel.app/profile) | Saved addresses, referral code/rewards, and verified avatar upload |
| **Delivery Portal** | `/delivery` | [/delivery](https://fasoofood.vercel.app/delivery) | Rider order pool, claim flow, stage updates, doorstep OTP & COD ledger |
| **Delivery Profile** | `/delivery/profile` | [/delivery/profile](https://fasoofood.vercel.app/delivery/profile) | Rider availability, vehicle details, earnings summary & avatar upload |
| **Partner Onboarding** | `/partner` | [/partner](https://fasoofood.vercel.app/partner) | Gourmet Kitchen & Delivery Partner application portal |
| **Admin Console** | `/admin` | [/admin](https://fasoofood.vercel.app/admin) | Private HMAC-SHA256 gated analytics, presence, partner approvals & COD ops |
| **Live Support** | `/support` | [/support](https://fasoofood.vercel.app/support) | CMS-driven customer assistance (`9 AM–1 AM Support`) & FAQs |
| **Food Hygiene** | `/hygiene` | [/hygiene](https://fasoofood.vercel.app/hygiene) | Kitchen hygiene charter, tamper-proof seals & FSSAI standards |
| **Refund Policy** | `/refunds` | [/refunds](https://fasoofood.vercel.app/refunds) | Refund & cancellation guidelines |
| **Privacy Policy** | `/privacy` | [/privacy](https://fasoofood.vercel.app/privacy) | Data handling & privacy policy |
| **Terms of Service** | `/terms` | [/terms](https://fasoofood.vercel.app/terms) | Platform terms of service |
| **Security** | `/security` | [/security](https://fasoofood.vercel.app/security) | Platform security & trust overview |

---

## System Architecture & Logic Flow

```mermaid
flowchart TD
    U["Customer Browser (Desktop & Mobile)"] -->|"Browse / Search / Filter"| FE["Next.js 16 App Router Storefront"]
    FE -->|"Dynamic Content (Banners, Dishes, Coupons, Layout)"| CMS["Sanity CMS"]
    FE -->|"Live Location Reverse Geocode"| GEO["/api/geocode/reverse"]
    FE -->|"Offline Assistant"| BOT["FAS-AI Rule Engine"]

    U -->|"Sign In / Sign Up / Reset Password"| AUTH["Supabase Auth (Email, Google OAuth, Recovery)"]
    U -->|"Cart & Promo / Referral Check"| BILL["/api/cart/calculate-bill & /api/referrals/validate"]

    U -->|"Checkout (Online or COD)"| PAY["/api/payment/create-order & Razorpay"]
    PAY -->|"Verify Signature & Server Catalog Prices"| ORD["/api/orders/create (Service Role)"]
    ORD -->|"Atomic Coupon Lock & Unique Payment Index"| DB[("Supabase Postgres + RLS")]

    DB -->|"New Placed Order"| POOL["/api/delivery/orders (Scrubbed Pool)"]
    POOL -->|"Claim Order & Advance Stages"| RIDER["Delivery Partner Portal (/delivery)"]
    RIDER <-->|"Order Chat & Doorstep OTP Check"| U
    RIDER -->|"COD Handover & Ledger"| ADMIN["Private Admin Console (/admin)"]
    ADMIN -->|"Approve Partners, Assign Orders, Analytics"| DB
```

---

## Pages & Visual Walkthrough

### 1. Storefront & Discovery (`/`, `/[category]/[[...item]]`)
- **Desktop & Mobile Responsive Views:** Dedicated desktop navigation and mobile app-shell layout with sticky bottom navigation, location selector (`Bandra West, Mumbai` & live GPS detection), `VEG` mode toggle, `Refer & Earn ₹150`, and live search across dishes and kitchens.
- **Offline FAS-AI Chatbot:** Embedded in the desktop floating launcher and docked cleanly in the mobile header to assist with dish discovery, promo checks, and order status without external AI API latency.

| Desktop Storefront | Mobile Storefront |
|---|---|
| ![Desktop Storefront](docs/screenshots/homepage-desktop.png) | ![Mobile Storefront](docs/screenshots/homepage-mobile.png) |

---

### 2. Authentication & Password Recovery (`/login`, `/auth/callback`, `/reset-password`)
- Supports **Email/Password**, **Google OAuth**, and **Forgot Password** email recovery (`resetPasswordForEmail` with PKCE and cross-device `token_hash` verification).
- Open-redirect sanitization (`sanitizeInternalRedirect`) restricts post-login `?next=` parameters strictly to safe internal paths.

| Sign In Page | Password Recovery (`/reset-password`) |
|---|---|
| ![Sign In Page](docs/screenshots/login-page.png) | ![Password Recovery](docs/screenshots/reset-password-page.png) |

---

### 3. Cart, Checkout, Orders & Profile (`/cart`, `/checkout`, `/orders`, `/profile`)
- **Cart & Checkout (`/cart`, `/checkout`):** Server-authoritative bill calculation against catalog prices, coupon & referral voucher validation, tip selection, Delivery vs. Self-Pickup toggle, Razorpay checkout, and Cash on Delivery (COD).
- **Order Tracking & Profile (`/orders`, `/profile`):** Live stage timeline (`Placed` → `Preparing` → `Out for Delivery` → `Delivered`), printable invoice modal, customer-rider chat, delivery ratings, saved addresses, and magic-byte validated avatar uploads.

![Shopping Cart Page](docs/screenshots/cart-page.png)

---

### 4. Delivery Partner & Onboarding Portals (`/delivery`, `/delivery/profile`, `/partner`)
- **Delivery Partner Portal (`/delivery`, `/delivery/profile`):** View unassigned orders (customer PII scrubbed until claimed), claim deliveries, update delivery stages, verify 4-digit doorstep OTPs, and record COD cash collection.
- **Partner Onboarding (`/partner`):** Public onboarding portal for Gourmet Kitchen & Delivery Partners with input validation, vehicle plate format checks, rate limiting, and HTML-escaped storage.

| Delivery Partner Portal | Partner Onboarding Portal |
|---|---|
| ![Delivery Partner Portal](docs/screenshots/delivery-portal.png) | ![Partner Onboarding Portal](docs/screenshots/partner-portal.png) |

---

### 5. Private Admin Console (`/admin`)
- Gated behind private server credentials verified with constant-time comparison (`crypto.timingSafeEqual`) and signed `HttpOnly`, `SameSite=Strict` HMAC-SHA256 cookies.
- Provides order & revenue analytics, active user presence, partner application approvals, manual rider assignment, COD settlement tracking, and delivery rating moderation.

![Admin Console Login](docs/screenshots/admin-portal.png)

---

### 6. Support & Compliance Pages (`/support`, `/hygiene`, `/refunds`, `/privacy`, `/terms`, `/security`)
- CMS-backed informational pages covering Live Order Assistance (`9 AM–1 AM Support`), Food Hygiene Charter, Refund & Cancellation Policy, Privacy & Data Security, Terms of Service, and Security.

| Customer Support (`/support`) | Food Hygiene Charter (`/hygiene`) |
|---|---|
| ![Customer Support Page](docs/screenshots/support-page.png) | ![Food Hygiene Charter](docs/screenshots/hygiene-page.png) |

---

## Technology Stack

| Layer | Technologies Used |
|---|---|
| **Framework & Language** | Next.js `16.4.6` (App Router, Turbopack), React `19.3.0`, TypeScript `5` |
| **Styling & UI** | Tailwind CSS `v4` (`@tailwindcss/turbopack`), Plus Jakarta Sans (`next/font/google`), bespoke inline SVG icons |
| **Database & Auth** | Supabase (`@supabase/supabase-js`, `@supabase/ssr`), PostgreSQL with Row-Level Security (RLS) & triggers |
| **Headless CMS** | Sanity CMS (`next-sanity`, `@sanity/image-url`) for banners, video banners, categories, dishes, coupons, dynamic prices, layout & policy pages |
| **Payments & QR** | Razorpay Checkout & Server Verification + Cash on Delivery (COD) + `qrcode` |
| **Analytics** | Vercel Analytics (`@vercel/analytics`) and Google Tag Manager (deferred on mobile viewports) |
| **Testing & Audits** | Playwright (`@playwright/test`) & Google Lighthouse |
| **Hosting** | Vercel (edge deployment, automatic image optimization) |

---

## Security & Performance Highlights

- **Security Hardening:**
  - Server-authoritative item pricing and integer quantity bounds (`1–10`) via `resolveAndCalculateServerBill`.
  - CSRF origin validation (`rejectCrossOrigin`) and Postgres-backed rate limiting (`enforceRateLimit`) on mutating, auth, and OTP endpoints.
  - Database triggers & constraints hardening signup roles (`'customer'`), atomic single-use coupon redemptions (`pg_advisory_xact_lock`), Razorpay `razorpay_payment_id` replay prevention, and safe `avatar_url` schemes.
  - Magic-byte file validation (JPEG, PNG, WebP) on customer and rider avatar uploads.
- **Mobile Performance Optimization:**
  - `experimental.inlineCss: true` in Next.js 16 to remove render-blocking CSS stylesheets.
  - `fetchPriority="high"` + `preload` on hero LCP images and `cdn.sanity.io` preconnect.
  - Viewport-aware deferral of GTM, closed modals/chatbot chunks, and offscreen mobile video downloads (`IntersectionObserver` + `480px` WebP poster).

---

## Getting Started (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment variables:**
   Create a local `.env.local` file (never commit `.env*` files) with your Supabase project URL/keys, Sanity project ID/dataset, Razorpay credentials, and admin session configuration.
3. **Apply Supabase SQL migrations:**
   Run the migration scripts under `supabase/migrations/` in your Supabase SQL Editor.
4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.
