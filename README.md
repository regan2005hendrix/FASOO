# 🍲 FASOO — Gourmet Cloud Kitchen Platform

Modern full-stack gourmet food delivery and cloud kitchen management platform built with Next.js 15 (Turbopack), TypeScript, Supabase PostgreSQL, Tailwind CSS, and Razorpay.

---

## 🚀 Live Environments

- **🔒 Production**: [https://fasoofood.vercel.app](https://fasoofood.vercel.app)
- **🧪 Testing Branch Preview**: [https://fasoofood-git-testing-loan-readiness.vercel.app](https://fasoofood-git-testing-loan-readiness.vercel.app)
  - *Full testing guide and portal links:* See **[TESTING_LINKS.md](./TESTING_LINKS.md)**

---

## 📱 Portals & Key Routes

| Route | Name | Key Capabilities |
| :--- | :--- | :--- |
| `/` | **Storefront** | Gourmet menu, categories, fast search, nutrition filters, quick cart drawer. |
| `/cart` | **Cart & Checkout** | Authoritative bill breakdown, coupon redemption, 1-tap GPS location detection, mandatory address gates, Razorpay & COD. |
| `/orders` | **Customer Tracking** | 7-stage delivery milestones, live Supabase Realtime tracking, rider chat, 1–5★ rating submission. |
| `/delivery` | **Delivery Portal** | Rider duty toggle, atomic open-order claiming, step-by-step dispatch execution, COD cash collection, OTP handover. |
| `/admin` | **Admin Dashboard** | Realtime live dispatch, partner assignment, onboarding requests/approved/rejected review tabs. |
| `/partner` | **Partner Onboarding** | Gourmet kitchen & courier applications, vehicle selector, auto-formatted license plates. |
| `/profile` | **User Profile** | Manage saved delivery addresses, past order receipts, profile avatar. |

---

## 🛠️ Tech Stack

- **Framework**: Next.js 15 (App Router with Turbopack)
- **Frontend**: React 19, Tailwind CSS, Lucide Icons
- **Backend & Database**: Supabase PostgreSQL with Row Level Security (RLS) & Realtime WebSockets
- **Geolocation**: Browser Geolocation API + OpenStreetMap Nominatim Reverse Geocoding
- **Payments**: Razorpay Gateway (UPI, Cards, NetBanking, COD)
- **Deployment**: Vercel Fluid Compute
