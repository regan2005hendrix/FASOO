# FASOO — Gourmet Cloud Kitchens & On-Demand Food Delivery Platform

One day when I was scrolling to order food, I saw a website with a decent UI, but it was not user-friendly. The performance was too low, taking too much time, and there was no payment gateway like cash on delivery or a delivery partner option, so I decided to make my own food delivery app. I started the project on **November 3rd, 2026**, in the afternoon. I began with the UI/UX design, iterated through layout and usability refinements, built out the storefront content, implemented the backend and Supabase database, integrated Sanity CMS, and finished with comprehensive security, UX, and mobile performance audits—completing the project around **December 1st, 2026**.

**Live Site:** [https://fasoofood.vercel.app](https://fasoofood.vercel.app)

---

## Table of Contents

- [Project Timeline & Overview](#project-timeline--overview)
- [System Architecture & Logic Flow](#system-architecture--logic-flow)
- [Pages & Features](#pages--features)
- [Technology Stack](#technology-stack)
- [Security & Performance Highlights](#security--performance-highlights)
- [Getting Started (Local Development)](#getting-started-local-development)

---

## Project Timeline & Overview

- **Project Start:** November 3, 2026 (Afternoon)
- **Project Completion:** ~December 1, 2026

**FASOO** is an end-to-end gourmet food delivery platform built around cloud kitchens in Mumbai. It brings together four connected experiences under one Next.js application:

1. **Customer Storefront & Ordering** — Browse curated cuisines, filter Pure Veg dishes, search restaurants, manage a live cart with server-validated coupons and referral vouchers, pay online via Razorpay or Cash on Delivery (COD), and track orders in real time.
2. **Offline Food Assistant (FAS-AI)** — Instant, zero-API-latency conversational assistant for dish recommendations by budget/craving, active promo codes, order tracking, and store policies.
3. **Delivery Partner Portal** — Dedicated rider dashboard to go online/offline, claim available orders, update delivery stages, verify doorstep customer OTPs, chat with customers, and settle COD collections.
4. **Private Admin Console** — Server-authenticated operations dashboard for analytics, live presence, partner onboarding approvals, manual order assignment, COD reconciliation, and delivery rating moderation.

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

## Pages & Features

### 1. Storefront & Discovery (`/`, `/[category]/[[...item]]`)
- **Desktop & Mobile Responsive Views:** Dedicated desktop navigation and mobile app-shell layout with sticky bottom navigation, location selector (`Bandra West, Mumbai` & live GPS detection), `VEG` mode toggle, `Refer & Earn ₹150`, and live search across dishes and kitchens.
- **Deep-Linked Routes (`/[category]/[[...item]]`):** Direct shareable URLs for food categories, individual restaurants, and specific dishes.
- **Offline FAS-AI Chatbot:** Embedded in the desktop floating launcher and docked cleanly in the mobile header to assist with dish discovery, promo checks, and order status without external AI API latency.

| Desktop Storefront | Mobile Storefront |
|---|---|
| ![Desktop Storefront](docs/screenshots/homepage-desktop.png) | ![Mobile Storefront](docs/screenshots/homepage-mobile.png) |

---

### 2. Authentication & Password Recovery (`/login`, `/auth/callback`, `/reset-password`)
- Supports **Email/Password**, **Google OAuth**, and **Forgot Password** email recovery (`resetPasswordForEmail` with PKCE and cross-device `token_hash` verification).
- Open-redirect sanitization (`sanitizeInternalRedirect`) restricts post-login `?next=` parameters strictly to safe internal paths.

![Sign In Page](docs/screenshots/login-page.png)

---

### 3. Cart, Checkout, Orders & Profile (`/cart`, `/checkout`, `/orders`, `/profile`)
- **Cart & Checkout (`/cart`, `/checkout`):** Server-authoritative bill calculation against catalog prices, coupon & referral voucher validation, tip selection, Delivery vs. Self-Pickup toggle, Razorpay checkout, and Cash on Delivery (COD).
- **Order Tracking & Invoices (`/orders`):** Live stage timeline (`Placed` → `Preparing` → `Out for Delivery` → `Delivered`), printable invoice modal, customer-rider in-order chat, and post-delivery rating submission.
- **Customer Profile (`/profile`):** Manage saved delivery addresses, view referral rewards, and upload profile avatars verified via server-side magic-byte inspection.

---

### 4. Delivery Partner Portal (`/delivery`, `/delivery/profile`)
- **Rider Queue & Active Orders:** View available unassigned orders (customer PII scrubbed until claimed), claim deliveries, advance delivery stages, verify 4-digit doorstep OTPs, and record COD cash collection.
- **Rider Profile (`/delivery/profile`):** Manage availability, vehicle details, earnings metrics, and verified avatar uploads.

![Delivery Partner Portal](docs/screenshots/delivery-portal.png)

---

### 5. Partner Onboarding (`/partner`)
- Public onboarding portal for **Gourmet Kitchen Partners** and **Delivery Partners** with input validation, vehicle plate format checks, rate limiting, and HTML-escaped storage before admin review.

![Partner Onboarding Portal](docs/screenshots/partner-portal.png)

---

### 6. Private Admin Console (`/admin`)
- Gated behind private server credentials verified with constant-time comparison (`crypto.timingSafeEqual`) and signed `HttpOnly`, `SameSite=Strict` HMAC-SHA256 cookies.
- Provides order & revenue analytics, active user presence, partner application approvals, manual rider assignment, COD settlement tracking, and delivery rating moderation.

![Admin Console Login](docs/screenshots/admin-portal.png)

---

### 7. Support & Policy Pages (`/support`, `/hygiene`, `/refunds`, `/privacy`, `/terms`, `/security`)
- CMS-backed informational and compliance pages covering Live Order Assistance (`9 AM–1 AM Support`), Food Hygiene Charter, Refund & Cancellation Policy, Privacy & Data Security, and Terms of Service.

![Customer Support Page](docs/screenshots/support-page.png)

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
