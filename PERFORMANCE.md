# FASOO — Mobile & Multi-Page Performance Report

This document details the mobile performance bottlenecks identified on **`https://fasoofood.vercel.app`**, the optimizations implemented in commits `123bd15` and `0f10615`, and the live Lighthouse results across every public page.

---

## 1. Homepage Mobile Optimization Impact (Before vs. After)

Measured via Google Lighthouse Mobile (`--only-categories=performance --form-factor=mobile`, local throttled Chrome):

| Metric / Insight | Before Optimization | After `123bd15` + `0f10615` | Delta |
|---|---|---|---|
| **Mobile Performance Score** | `53` | **`84–85`** | **+31 to +32 pts** |
| **First Contentful Paint (FCP)** | `1.3 s` | **`1.4–1.6 s`** | Green (`0.95–0.97`) |
| **Largest Contentful Paint (LCP)** | `4.9 s` | **`2.4–2.7 s`** | **-2.2 to -2.5 s** (`0.85–0.92`) |
| **Total Blocking Time (TBT)** | `1,820 ms` | **`350–470 ms`** | **-74% to -81%** |
| **Cumulative Layout Shift (CLS)** | `0.05` | **`0.013`** | **-74%** (`1.00`) |
| **Speed Index (warm)** | `3.2 s` | **`2.1 s`** | **-1.1 s** (`0.99`) |
| **Total Mobile Payload** | `1,658 KiB` | **`530–571 KiB`** | **-66% network weight** |
| **Render-Blocking CSS** | `620 ms` (`22.6 KiB` CSS) | **Passed (`score: 1`)** | `0` blocking stylesheets |
| **LCP `fetchpriority="high"`** | Failed | **Passed (`score: 1`)** | Applied on preload + `<img>` |
| **Mobile Poster / Video Delivery** | `1,080px` poster + `882 KiB` MP4 | **Passed (`score: 1`)** | `480px` poster + lazy video |

> **Desktop Baseline Verification:** Desktop Lighthouse scored **`87`** (`FCP: 0.4 s`, `Speed Index: 1.2 s`, `LCP: 1.6 s`, `TBT: 200 ms`, `CLS: 0.013`).

### Key Optimizations Implemented
1. **Inline Critical CSS (`next.config.ts`):** Enabled Next.js 16 `experimental.inlineCss: true` to inline utility CSS into `<head>`, removing render-blocking `<link>` requests and breaking the CSS → `.woff2` font chain.
2. **Hero LCP Priority (`BannerMedia.tsx`, `layout.tsx`):** Replaced deprecated `priority` with `preload` + `fetchPriority="high"`, narrowed mobile split-image `sizes` to `(max-width: 767px) 160px, 220px`, and added `preconnect` for `https://cdn.sanity.io`.
3. **Mobile Video & Poster Sizing (`api/video-banner/route.ts`, `HomepageVideoBanner.tsx`):** Sized mobile posters to `480px` WebP (`quality: 75`) and deferred `<video>` loading on mobile with `IntersectionObserver` (`rootMargin: '150px 0px'`).
4. **Mobile TBT & CLS Reduction (`layout.tsx`, `page.tsx`, `AuthModalClient.tsx`, `BannerCarousel.tsx`):** Deferred Google Tag Manager on mobile (`< 768px`) until first user interaction or 12s idle, lazy-loaded `HomeChatbot`, `AuthModal`, and `ReferralModal` until opened, staggered off-LCP Sanity syncs on mobile, reserved banner dot height (`min-h-[36px]`) to eliminate CLS, and applied `contentVisibility: "auto"` on the mobile footer.

---

## 2. Multi-Page Lighthouse Audit Summary (Mobile, Full 4-Category Run)

> **Environment Note:** These 9 reports were captured sequentially in a full 4-category (`performance`, `accessibility`, `best-practices`, `seo`) Lighthouse mobile run on a local Windows machine (`CPU slowdown multiplier` warning visible in reports), which increases TBT compared to Google's cloud PageSpeed Insights runners.

| Page | Route | Perf | A11y | Best Practices | SEO | FCP | LCP | TBT | CLS | Report Screenshot |
|---|---|---|---|---|---|---|---|---|---|---|
| **Storefront** | `/` | `59` | `96` | `100` | `92` | `1.5 s` | `2.8 s` | `1,590 ms` | `0.013` | [home-lighthouse.png](docs/performance/home-lighthouse.png) |
| **Cart** | `/cart` | `35` | `92` | `96` | `92` | `5.6 s` | `5.6 s` | `1,310 ms` | `0.001` | [cart-lighthouse.png](docs/performance/cart-lighthouse.png) |
| **Sign In** | `/login` | `64` | `91` | `100` | `92` | `1.1 s` | `2.8 s` | `2,210 ms` | `0` | [login-lighthouse.png](docs/performance/login-lighthouse.png) |
| **Password Reset** | `/reset-password` | `71` | `100` | `100` | `61` | `1.3 s` | `2.6 s` | `790 ms` | `0.076` | [reset-password-lighthouse.png](docs/performance/reset-password-lighthouse.png) |
| **Partner Portal** | `/partner` | `68` | `93` | `100` | `100` | `1.7 s` | `1.7 s` | `2,210 ms` | `0` | [partner-lighthouse.png](docs/performance/partner-lighthouse.png) |
| **Delivery Portal** | `/delivery` | `64` | `100` | `100` | `92` | `1.5 s` | `1.5 s` | `2,530 ms` | `0.133` | [delivery-lighthouse.png](docs/performance/delivery-lighthouse.png) |
| **Admin Gate** | `/admin` | `66` | `98` | `100` | `58` | `2.2 s` | `2.2 s` | `2,360 ms` | `0` | [admin-lighthouse.png](docs/performance/admin-lighthouse.png) |
| **Live Support** | `/support` | `43` | `92` | `100` | `100` | `4.2 s` | `4.2 s` | `2,340 ms` | `0` | [support-lighthouse.png](docs/performance/support-lighthouse.png) |
| **Food Hygiene** | `/hygiene` | `71` | `92` | `100` | `100` | `1.4 s` | `1.4 s` | `2,090 ms` | `0` | [hygiene-lighthouse.png](docs/performance/hygiene-lighthouse.png) |

---

## 3. Page-by-Page Lighthouse Report Screenshots

### Storefront (`/`)
![Home Lighthouse Report](docs/performance/home-lighthouse.png)

### Cart (`/cart`)
![Cart Lighthouse Report](docs/performance/cart-lighthouse.png)

### Sign In (`/login`)
![Login Lighthouse Report](docs/performance/login-lighthouse.png)

### Password Recovery (`/reset-password`)
![Reset Password Lighthouse Report](docs/performance/reset-password-lighthouse.png)

### Partner Onboarding (`/partner`)
![Partner Lighthouse Report](docs/performance/partner-lighthouse.png)

### Delivery Partner Portal (`/delivery`)
![Delivery Lighthouse Report](docs/performance/delivery-lighthouse.png)

### Admin Console Gate (`/admin`)
![Admin Lighthouse Report](docs/performance/admin-lighthouse.png)

### Live Support (`/support`)
![Support Lighthouse Report](docs/performance/support-lighthouse.png)

### Food Hygiene Charter (`/hygiene`)
![Hygiene Lighthouse Report](docs/performance/hygiene-lighthouse.png)
