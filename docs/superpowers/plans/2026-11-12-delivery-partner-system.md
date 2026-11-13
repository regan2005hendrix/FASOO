# FASOO Complete Delivery Partner System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an end-to-end, production-ready Swiggy/Zomato-grade Delivery Partner ecosystem (`/delivery`, `/delivery/profile`, `/admin` Delivery Management, and `/orders` real-time customer tracking, calling, live chat, COD collection, and 1–5★ ratings) integrated with Supabase Auth, PostgreSQL, Storage, and Realtime.

**Architecture:** Modular Next.js App Router API routes backed by Supabase PostgreSQL + strict Row Level Security (RLS), a pure TypeScript delivery state-machine (`src/lib/deliveryWorkflow.ts`), mobile-first React client workspaces (`src/components/delivery/`, `src/components/tracking/`, `src/components/admin/`), and Supabase Realtime subscriptions (`postgres_changes`) for live order, COD, rating, and chat synchronization across Customer, Rider, and Admin screens.

**Tech Stack:** Next.js 16.4 (App Router), React 19, TypeScript, Tailwind CSS v4, Supabase (`@supabase/ssr`, `@supabase/supabase-js` Postgres, Auth, Storage, Realtime).

## Inspection Findings (Current State vs. Required Scope)
1. **Existing Supabase Tables (`supabase/migrations/20261106_fasoo_schema.sql`):** `profiles` (already includes `'delivery_partner'` and `'admin'` in `user_role` enum), `addresses`, `restaurants`, `categories`, `menu_items`, `orders`, `order_items` exist in live Supabase (`trtapfwydcikmkbclyfh.supabase.co`).
2. **Missing Database Objects:** `delivery_partners`, `order_tracking_events`, `delivery_ratings`, `cod_collections`, `order_messages`, `delivery_audit_logs`, `orders.delivery_partner_id`, extended `order_status` values (`assigned`, `accepted`, `reached_restaurant`, `picked_up`, `reached_customer`), and the `avatars` Storage bucket do NOT exist yet in live Supabase.
3. **Existing Admin Console (`/admin`):** Built with HMAC-signed `HttpOnly` cookie gate (`src/lib/adminAuth.ts`), IST analytics (`src/lib/adminAnalytics.ts`), and interactive SVG charts (`src/components/admin/SalesCharts.tsx`). Needs Delivery Management tabs (Partners, Assignments, COD Reconciliation, Ratings Moderation) added.
4. **Existing Customer Order Tracking (`src/app/profile/page.tsx` + `/orders`):** Currently has a static 4-step progress stepper and hardcoded placeholder rider `"Ramesh Kumar"` with an `alert(...)` call button. Must be upgraded to 7-stage real-time tracking backed by live Supabase records, permitted partner profile card, native `tel:` link, real-time in-app chat, COD status sync, and post-delivery rating submission.

## Global Constraints
- Never expose `SUPABASE_SERVICE_ROLE_KEY` or private residential partner addresses to public or customer endpoints.
- Never allow customers to rate incomplete/cancelled orders, duplicate ratings, or other users' orders.
- Never allow delivery partners to modify their own `role`, `account_status`, `avg_rating`, `total_reviews`, `completed_deliveries`, or another partner's assigned orders.
- Every state change, COD collection, and assignment must validate server-side, write timestamps, and append an audit log.
- Support both `src/` (primary Vercel deployment root) and `web/src/` cleanly.

---

### Task 1: SQL Migration, Storage Bucket & Shared Delivery Workflow State Machine
**Files:**
- Create: `supabase/migrations/20261112_delivery_partner_system.sql`
- Create: `src/lib/deliveryWorkflow.ts` (mirror to `web/src/lib/deliveryWorkflow.ts`)
- [ ] Write idempotent migration creating enums, `delivery_partners`, `order_tracking_events`, `delivery_ratings` (+ rating aggregation trigger), `cod_collections`, `order_messages`, `delivery_audit_logs`, `orders` delivery columns, RLS policies, Realtime publication entries, and `avatars` storage bucket policies.
- [ ] Ensure `avatars` Storage bucket exists cleanly using Supabase admin SDK (`supabase.storage.createBucket`).
- [ ] Write `src/lib/deliveryWorkflow.ts` with pure transition validators, 7-stage labels, rating definitions, and privacy sanitizer (`sanitizePartnerForCustomer`).

### Task 2: Customer Tracking, Calling, Real-Time Chat & Ratings APIs
**Files:**
- Create: `src/app/api/orders/[orderId]/tracking/route.ts`
- Create: `src/app/api/orders/[orderId]/rating/route.ts`
- Create: `src/app/api/orders/[orderId]/messages/route.ts`
- [ ] Enforce strict ownership (`order.user_id === user.id`), strip private residential address, hide partner phone once delivered/cancelled, validate 1–5 star ratings strictly once on `delivered` orders, and restrict chat strictly to the order's customer and assigned delivery partner.

### Task 3: Delivery Partner Backend APIs (`/api/delivery/*`)
**Files:**
- Create: `src/lib/deliveryAuth.ts`
- Create: `src/app/api/delivery/me/route.ts`
- Create: `src/app/api/delivery/avatar/route.ts`
- Create: `src/app/api/delivery/orders/route.ts`
- Create: `src/app/api/delivery/orders/[orderId]/stage/route.ts`
- Create: `src/app/api/delivery/orders/[orderId]/cod/route.ts`
- [ ] Implement authenticated rider profile lookup/update (forbidding `role` and `account_status` edits), real DB stats (Today, Week, Month, Lifetime, Rating 5★..1★ distribution, avg completion minutes, COD collected vs pending), validated image upload (MIME + 5MB limit) to Supabase Storage, 7-stage state machine transition endpoint with OTP & timestamp recording, and duplicate-proof server-validated COD collection endpoint (with `partial_review` flagging on amount mismatch).

### Task 4: Admin Delivery Management Backend APIs (`/api/admin/delivery/*`)
**Files:**
- Create: `src/app/api/admin/delivery/route.ts`
- Create: `src/app/api/admin/delivery/partners/route.ts`
- Create: `src/app/api/admin/delivery/assign/route.ts`
- Create: `src/app/api/admin/delivery/cod/route.ts`
- Create: `src/app/api/admin/delivery/ratings/route.ts`
- [ ] Gate every route with `isAdminAuthenticated()`. Enable onboarding/creating/activating/deactivating delivery partners, assigning/reassigning orders, reconciling/flagging COD collections, and monitoring/moderating reviews.

### Task 5: Delivery Partner Mobile-First Dashboard & Profile Pages (`/delivery` & `/delivery/profile`)
**Files:**
- Create: `src/app/delivery/page.tsx`
- Create: `src/app/delivery/profile/page.tsx`
- Create: `src/components/delivery/DeliveryDashboardClient.tsx`
- Create: `src/components/delivery/DeliveryProfileClient.tsx`
- Create: `src/components/delivery/DeliveryCharts.tsx`
- Create: `src/components/OrderChatDrawer.tsx`
- [ ] Build all 9 sections (Overview, My Orders, Active Deliveries, Completed Deliveries, COD Collections, My Performance charts, My Ratings & Reviews, My Profile link, Delivery History) with real Supabase Realtime subscriptions, mobile-first navigation, touch-friendly workflow buttons, and chat drawer.

### Task 6: Customer Live Tracking Modal Upgrade & Admin Delivery Management UI
**Files:**
- Create: `src/components/tracking/CustomerTrackingModal.tsx`
- Modify: `src/app/profile/page.tsx`
- Create: `src/components/admin/AdminDeliveryManager.tsx`
- Modify: `src/components/admin/AdminDashboardClient.tsx`
- [ ] Replace hardcoded mock `"Ramesh Kumar"` in `profile/page.tsx` with `CustomerTrackingModal`: live 7-stage progress timeline synced via Supabase Realtime, `Your Delivery Partner` card with real photo/rating/deliveries/`tel:` Call button/Chat drawer (strictly scoped & privacy-safe), COD `Payment Received` badge sync, and post-delivery 1–5★ rating + feedback submission.
- [ ] Integrate `AdminDeliveryManager` into `/admin` (`Sales Overview` | `Delivery Management` tabs) with Partner verification/activation, Order Assignment/Reassignment, COD Reconciliation, and Ratings Investigation views.

### Task 7: Verification, Security Testing & Live Deployment
- [ ] Run `npx tsc --noEmit`, `npx eslint`, and `npm run build`.
- [ ] Apply database migration (and storage bucket setup) + execute real end-to-end Playwright/Puppeteer & API integration tests covering Assignment → 7-Stage Workflow → Profile & Photo Upload → Customer Privacy & `tel:` Call & Live Chat → COD Collection & Duplicate Rejection → Ratings & Duplicate/Unauthorized Rejection → Admin Controls → Mobile Responsiveness (`390px` & `1440px`).
