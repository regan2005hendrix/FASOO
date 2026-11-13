# FASOO — Production Backend Implementation Roadmap

**Execution Philosophy:** Zero Downtime, Incremental Hydration, 100% Brand & UI Preservation.  
**Target Completion:** 6 Systematic Phases.  

---

## 1. Required Packages & Infrastructure Dependencies

Run the following command at the workspace root to install core backend SDKs:

```bash
npm install @supabase/supabase-js @supabase/ssr razorpay zod swr
npm install -D @types/razorpay
```

### Dependency Audit
| Package | Version | Purpose |
| :--- | :--- | :--- |
| `@supabase/supabase-js` | `^2.48.0` | Official client for PostgreSQL, Realtime & Storage. |
| `@supabase/ssr` | `^0.5.2` | Cookie-based SSR Auth for Next.js 16 App Router. |
| `razorpay` | `^2.9.5` | Indian payments SDK (Order creation, webhook verification). |
| `zod` | `^3.24.2` | TypeScript schema validation for incoming API payloads. |
| `swr` | `^2.3.2` | Client-side data fetching with caching & revalidation. |

---

## 2. Six-Phase Implementation Timeline

```
+-----------------------------------------------------------------------------------+
| PHASE 1: SUPABASE PROVISIONING & DATA SEEDING                                     |
| - Initialize Supabase project (AWS Mumbai ap-south-1)                             |
| - Execute SQL DDL migrations (Tables, Indexes, RLS)                               |
| - Seed existing mock restaurants, menus, dishes, and coupons                      |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| PHASE 2: NEXT.JS SERVER UTILITIES & PRICING ENGINE                                |
| - Configure Supabase server/client helpers (src/lib/supabase/)                    |
| - Build server-side pricing engine (src/lib/pricing.ts)                           |
| - Implement /api/cart/calculate-bill & /api/coupons/apply                         |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| PHASE 3: RAZORPAY PAYMENT GATEWAY & TRANSACTION PIPELINE                          |
| - Implement /api/orders/create with DB transaction                                |
| - Implement /api/payments/razorpay/verify (HMAC-SHA256)                           |
| - Implement /api/payments/razorpay/webhook for automated reconciliation           |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| PHASE 4: FRONTEND HYDRATION (PRESERVING 100% DESIGN)                              |
| - Connect HomePage to SWR endpoints (/api/restaurants, /api/categories)          |
| - Connect CartPage to server-side pricing and Razorpay Checkout modal             |
| - Replace random order ID with real DB order record                               |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| PHASE 5: REALTIME TRACKING & DISPATCH ENGINE                                      |
| - Create dedicated live tracking screen (/orders/[orderNumber]/track)             |
| - Wire Supabase Realtime channels for order status and driver location            |
| - Implement Kitchen Tablet Portal (/kitchen) and Driver Portal (/driver)          |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
+-----------------------------------------------------------------------------------+
| PHASE 6: PRODUCTION HARDENING, AUDIT & LAUNCH                                     |
| - Configure Upstash Redis rate limiting on sensitive routes                       |
| - Run automated end-to-end user journey tests (Puppeteer)                         |
| - Promote environment variables to Vercel Production                              |
+-----------------------------------------------------------------------------------+
```

---

## 3. Detailed Phase Breakdown & File Action Items

### Phase 1: Database Setup & Mock Data Migration
1. **Supabase Setup:** Create project in `ap-south-1` (Mumbai).
2. **Schema Migration:** Run the complete DDL from [DATABASE_SCHEMA.md](file:///c:/Users/Regan%20Hendriques/FASOO/DATABASE_SCHEMA.md).
3. **Data Seeding Script:** Create `scripts/seed_supabase_data.ts` to migrate existing datasets from `src/app/page.tsx`:
   - 9 Restaurants (`allRestaurants` array: Nori & Noodles, Si Nonna's, Curry Leaf, etc.).
   - 8 Categories (`categories` array: Pizza, Indian, Burgers, Healthy, Dessert, Pasta, Biryani, Cold Drinks).
   - Multi-dish menus and options (`restaurantMenus` record).
   - 4 Coupons (`FIRST20`, `FREEDEL`, `DINNER40`, `FASOO100`).

---

### Phase 2: Next.js API Routes & Pricing Engine
Create the foundational server-side utilities:
- `src/lib/supabase/client.ts` — Browser-safe Supabase client (`createBrowserClient`).
- `src/lib/supabase/server.ts` — Server-side Supabase client using Next.js cookies (`createServerClient`).
- `src/lib/supabase/admin.ts` — Privileged admin client using `SUPABASE_SERVICE_ROLE_KEY`.
- `src/lib/pricing.ts` — Pure TypeScript pricing engine enforcing item total, discounts, 5% GST, ₹5 platform fee, ₹35 delivery fee, and ₹1,000 max tip rule.
- `src/app/api/cart/calculate-bill/route.ts` — Server calculation endpoint.
- `src/app/api/coupons/apply/route.ts` — Validates coupon rules against database.

---

### Phase 3: Razorpay Payment Pipeline
- `src/lib/razorpay.ts` — Razorpay instance initialization.
- `src/app/api/orders/create/route.ts`:
  1. Validates cart with Zod.
  2. Queries DB for current menu item prices (rejects modified client prices).
  3. Inserts row into `orders` with status `payment_pending`.
  4. Calls `razorpay.orders.create({ amount: grandTotal * 100, currency: "INR" })`.
  5. Stores `razorpay_order_id` in order record.
- `src/app/api/payments/razorpay/verify/route.ts`:
  1. Computes `crypto.createHmac("sha256", RAZORPAY_KEY_SECRET).update(order_id + "|" + payment_id).digest("hex")`.
  2. Compares against `razorpay_signature` using `crypto.timingSafeEqual`.
  3. Transitions order status to `placed` and creates `coupon_redemptions` record.
- `src/app/api/payments/razorpay/webhook/route.ts` — Backup handler for missed client callbacks.

---

### Phase 4: Frontend Hydration (Preserving Existing UI)
- **Zero UI Changes:** Retain all CSS classes, bespoke SVG icons, animations, and layouts in `src/app/page.tsx` and `src/app/cart/page.tsx`.
- **CartPage Refactoring (`src/app/cart/page.tsx`):**
  - Replace client-side bill math with debounced call to `/api/cart/calculate-bill`.
  - Connect "Confirm & Place Order" button to Razorpay Checkout JS modal (`https://checkout.razorpay.com/v1/checkout.js`).
  - On payment verification, redirect to the real order confirmation view with the permanent database order number.

---

### Phase 5: Real-Time Order Tracking & Portals
- `src/app/orders/[orderNumber]/page.tsx` — Real-time tracking screen displaying live status steps, kitchen preparation ETA, and driver bicycle icon moving on an interactive map.
- `src/app/kitchen/page.tsx` — Protected portal for kitchen staff with sound chimes on incoming orders.
- `src/app/driver/page.tsx` — Mobile view for riders to accept deliveries and update live GPS coordinates.

---

### Phase 6: Production Hardening & Security Audit
- Install Upstash Redis rate limiter on `/api/auth/otp/send` and `/api/coupons/apply`.
- Validate all Row Level Security policies with automated test scripts.
- Verify end-to-end checkout flow using Puppeteer headless integration test.

---

## 4. Priority File Implementation Sequence

When beginning implementation, the developer should create/modify files in this strict sequential order:

1. `.env.local` — Add Supabase and Razorpay configuration keys.
2. `src/lib/supabase/client.ts` — Public client singleton.
3. `src/lib/supabase/server.ts` — Cookie-based server client.
4. `src/lib/supabase/admin.ts` — Service-role backend client.
5. `src/lib/pricing.ts` — Mathematical pricing validation logic.
6. `src/app/api/cart/calculate-bill/route.ts` — Bill calculation route handler.
7. `src/app/api/coupons/apply/route.ts` — Coupon verification handler.
8. `src/app/api/orders/create/route.ts` — Transactional order creation route handler.
9. `src/app/api/payments/razorpay/verify/route.ts` — HMAC verification route handler.
10. `src/app/api/payments/razorpay/webhook/route.ts` — Webhook reconciliation route handler.
11. `src/app/cart/page.tsx` — Integrate Razorpay checkout modal while preserving all existing visuals.
12. `src/app/page.tsx` — Hydrate restaurant menu dialogs from API while maintaining all design components.
