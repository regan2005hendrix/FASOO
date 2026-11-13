# FASOO — Production Backend Architecture Specification

**Document Version:** 1.0.0  
**Platform:** FASOO Food Technologies Pvt. Ltd.  
**Live Application:** [fasoofood.vercel.app](https://fasoofood.vercel.app/)  
**Repository:** [github.com/regan2005hendrix/FASOO](https://github.com/regan2005hendrix/FASOO)  
**Author:** Senior Full-Stack Architect & Backend Systems Engineer  
**Date:** November 2026  

---

## 1. Executive Summary

FASOO is an artisanal cloud-kitchen and gourmet food delivery web application offering curated cuisines (Asian, Neapolitan Pizza, North Indian, Burgers, Healthy Salads, Desserts, Pasta, Biryani, Cold Drinks). Currently, the application features an engaging, polished, mobile-responsive frontend built with Next.js 16 and Tailwind CSS v4.

However, the existing application functions entirely on the client side:
- Product catalogs, categories, and menus are hardcoded JavaScript datasets.
- Cart state and order persistence rely strictly on browser `localStorage`.
- Order placement generates client-side random IDs with simulated confirmation.
- Pricing, discount logic, and coupon validations are executed in client components.
- Zero server-side API routes, database integrations, authentication layers, or real-time communication channels currently exist.

This document details the complete end-to-end backend architecture required to transform FASOO into an enterprise-grade, real-time food delivery platform capable of handling thousands of concurrent orders, real-time kitchen dispatch, driver geolocation tracking, and bank-grade payment processing.

---

## 2. Existing Codebase Audit & Inspection Findings

A comprehensive inspection of the workspace (`c:\Users\Regan Hendriques\FASOO`) reveals the following architectural reality:

### 2.1 Framework, Runtime & Deployment Stack
- **Framework:** Next.js `16.4.4` using the App Router (`/src/app` architecture).
- **React Version:** React `19.3.0` & React DOM `19.3.0`.
- **Styling:** Tailwind CSS `v4` with `@tailwindcss/turbopack`.
- **Package Manager:** NPM (`package.json` and `package-lock.json` present).
- **Hosting & Deployment:** Vercel Hobby/Pro tier linked via `.vercel/repo.json` to project `fasoofoodpvtltd` deployed at `fasoofood.vercel.app`.
- **Monorepo / Folder Anomaly:** A secondary folder `web/` mirrors `src/`. The active production root deployed by Vercel is the workspace root `.`.

### 2.2 Client-Side State, Hardcoded Datasets & Mock Functionality
| System / Feature | Current Implementation | Production Backend Requirement |
| :--- | :--- | :--- |
| **Authentication** | Hardcoded profile modal displaying "Regan Hendriques", `+91 98765 43210`, "FASOO GOLD MEMBER". No login/signup flow. | Supabase Auth with Phone OTP (via Twilio/MessageBird for Indian market) & JWT sessions. |
| **Customer Addresses** | Hardcoded address list ("Home", "Work") in modal; Nominatim reverse geocoding directly from browser. | PostGIS-backed `addresses` table linked to user profile, with default tags and delivery geofencing. |
| **Restaurants & Menus** | In-memory JavaScript arrays `allRestaurants` (9 entries) and `restaurantMenus` in `src/app/page.tsx`. | Relational Postgres tables: `restaurants`, `menu_items`, `customization_groups`, `customization_options`. |
| **Cart Management** | Client-side React state synced to `localStorage` key `fasoo_cart`. No server validation. | Server-validated cart session; client computes UI previews, but server re-verifies prices before order creation. |
| **Coupon Engine** | Hardcoded array `availableCoupons` (`FIRST20`, `FREEDEL`, `DINNER40`, `FASOO100`) validated in client. | PostgreSQL `coupons` table with usage counters, max discount limits, per-user redemption tracking, and expiry rules. |
| **Order Creation** | Generates `#FASOO-${Math.floor(100000 + Math.random() * 900000)}` in React state and clears `localStorage`. | ACID-compliant transaction in PostgreSQL creating `orders` and `order_items` records with unique order numbers. |
| **Payment Processing** | Visual string "Online / UPI Paid" with zero payment gateway interaction. | Razorpay Orders API, client checkout SDK, and server-side HMAC-SHA256 signature verification via webhooks. |
| **Order Tracking** | Static text "Estimated delivery in 20–25 minutes". No tracking interface or driver coordination. | Supabase Realtime channels broadcasting order status events and driver GPS coordinates to customer UI. |
| **Kitchen Operations** | Non-existent. Kitchens have no portal to receive, accept, prepare, or pack orders. | Realtime Kitchen Order Management (KDS) dashboard with audio chime and kanban workflow. |
| **Driver Assignment** | Non-existent. | Automated batch dispatch algorithm assigning orders to nearest online delivery partner within a 5 km radius. |

### 2.3 API Routes, Server Logic & Environment Variables
- **API Routes:** Exactly `0` API routes exist (`src/app/api/` does not exist).
- **Server Actions:** `0` server actions implemented; all components run under `"use client"`.
- **Environment Variables:** Only `VERCEL_OIDC_TOKEN` is present in `web/.env.local`. Zero database URLs, secret keys, or gateway tokens exist.

### 2.4 Critical Vulnerabilities in Current Architecture
1. **Price Tampering Vulnerability:** An attacker can alter item prices or quantities in `localStorage` prior to checkout. Without server-side verification, order amounts can be manipulated.
2. **Infinite Coupon Abuse:** With client-side coupon handling, users can reuse one-time coupons (`FIRST20`) repeatedly across browser sessions without validation.
3. **Ghost Orders & Lost State:** Since orders exist only in browser memory, refreshing the confirmation screen permanently deletes all evidence of the order.
4. **Zero Authorization & Data Isolation:** No concept of user roles (`customer`, `restaurant_staff`, `driver`, `admin`).

---

## 3. Target Technology Stack Evaluation

```
                      +---------------------------------------+
                      |       FASOO Client Applications       |
                      |  (Web Customer, Mobile PWA, Kitchen)  |
                      +-------------------+-------------------+
                                          |
                                          | HTTPS / REST / WebSockets
                                          v
                      +---------------------------------------+
                      |         Next.js App Router API        |
                      |       (Vercel Fluid Compute Edge)     |
                      |  - Request Validation (Zod)           |
                      |  - Session & Role Verification        |
                      |  - Server-Side Pricing Engine         |
                      |  - Razorpay Webhook Signatures        |
                      +-------+-----------------------+-------+
                              |                       |
               Postgres Query |                       | Auth / Realtime
               via PgBouncer  v                       v
        +-----------------------------+     +-----------------------------+
        |     Supabase PostgreSQL     |     |   Supabase Realtime Engine  |
        |  - PostGIS Spatial Queries  |     |  - Live Status Broadcasts   |
        |  - Row Level Security (RLS) |     |  - Driver GPS Coords Stream |
        |  - ACID Order Transactions  |     |  - Kitchen Audio Chimes     |
        +-----------------------------+     +-----------------------------+
                              |
                              +-----------------------+
                              |                       |
                              v                       v
               +-----------------------------+ +-----------------------------+
               |      Razorpay Payments      | |     Mapping & Geocoding     |
               |  - UPI / Cards / NetBanking | |  - Mappls / Google Maps API |
               |  - Automated Webhooks       | |  - Distance Matrix / ETA    |
               +-----------------------------+ +-----------------------------+
```

### 3.1 Next.js 16 App Router API Route Handlers
- **Suitability:** High (Native fit).
- **Role:** Centralized backend API layer co-located with the existing frontend.
- **Advantages:** Zero additional server infrastructure to provision; scales dynamically on Vercel; benefits from Turbopack and Edge/Node.js runtimes; unified TypeScript definitions shared between client and server.
- **Implementation Strategy:** All endpoints will reside under `src/app/api/...` using standard Next.js `export async function POST(req: Request)`.

### 3.2 Supabase PostgreSQL & PostGIS
- **Suitability:** Exceptional (Industry benchmark for scalable food delivery).
- **Role:** Primary transactional database with relational guarantees.
- **Advantages:**
  - Complete support for PostGIS extension (`geometry`/`geography` data types) enabling instant `ST_DWithin` calculations for restaurant delivery radius (e.g., "Find all kitchens within 7 km of customer coordinates").
  - Native JSONB support for immutable snapshots of menus, ordered items, and ingredient customizations at the moment of order placement.
  - Built-in connection pooling via PgBouncer / Supabase Supavisor for serverless workloads.

### 3.3 Supabase Auth
- **Suitability:** High.
- **Role:** Identity provider supporting Customer, Kitchen Staff, Delivery Partner, and Admin roles.
- **Strategy for Indian Market:** In India, food delivery platforms (Swiggy, Zomato) rely predominantly on **Phone Number OTP Login** rather than email/password. Supabase Auth supports Phone OTP natively via SMS providers (Twilio, Kaleyra, Msg91).
- **Token Mechanism:** Secure HttpOnly cookies containing JWTs with custom claims (`role`, `restaurant_id`).

### 3.4 Supabase Realtime
- **Suitability:** High.
- **Role:** WebSocket infrastructure for live bidirectional updates without managing custom WebSocket servers.
- **Use Cases:**
  1. Customer order tracking page receives immediate pushes when status shifts (`PREPARING` $\rightarrow$ `READY_FOR_PICKUP` $\rightarrow$ `OUT_FOR_DELIVERY`).
  2. Kitchen display receives sound notifications and order insertion events instantaneously.
  3. Delivery partner location pushes coordinates every 5 seconds to active order channels.

### 3.5 Supabase Storage
- **Suitability:** High.
- **Role:** S3-compatible asset store.
- **Buckets:**
  - `restaurant-assets` (Public CDN: kitchen logos, banner images).
  - `menu-dishes` (Public CDN: dish photography, food item thumbnails).
  - `compliance-documents` (Private RLS-protected: FSSAI food licenses, driver driving licenses, GST certificates).

### 3.6 Razorpay Payment Gateway
- **Suitability:** Mandatory for Indian Food Delivery.
- **Capabilities:** Native support for UPI Intent (Google Pay, PhonePe, Paytm), UPI QR, Credit/Debit cards, Net Banking, and Wallets.
- **Architecture:** Two-step payment flow:
  1. Server initiates a Razorpay Order (`razorpay.orders.create({ amount, currency: "INR", receipt })`).
  2. Client launches Razorpay Standard Checkout modal.
  3. On completion, client submits payment signature to server. Server recomputes HMAC-SHA256 hash using `RAZORPAY_KEY_SECRET` before marking the order as `PAID`.
  4. Razorpay Webhooks act as a resilient fallback for network drops or closed browser tabs.

### 3.7 Geocoding & Mapping Services (Mappls vs. Google Maps)
- **Primary Recommendation:** **Mappls (MapmyIndia)** or **Google Maps Platform**.
- **Mappls Advantage:** Substantially lower API pricing in India, superior house-level door address database in tier-1/tier-2 Indian cities.
- **Google Maps Advantage:** Universal developer familiarity, flawless Distance Matrix API for dynamic ETA calculation based on real-time traffic.
- **Hybrid Strategy:** Use OpenStreetMap Nominatim for free initial reverse geocoding in staging, and switch to Google Maps / Mappls Distance Matrix API for production routing and driver distance calculations.

---

## 4. Subsystem Architectures

### 4.1 Customer Accounts & Address System
- **Profiles:** Extends `auth.users` via database triggers. Stores user's name, verified mobile number, email, and FASOO Gold membership status.
- **Saved Addresses:** Multi-address support (`Home`, `Work`, `Other`) with exact latitude/longitude, flat/apartment number, delivery instructions (e.g., "Don't ring the bell", "Leave at door"), and landmark.

### 4.2 Restaurant & Cloud Kitchen Management
- **Multi-Kitchen Architecture:** FASOO operates multiple culinary brands ("Nori & Noodles", "Si Nonna's", "Curry Leaf & Co.", etc.).
- **Kitchen Attributes:** Operating hours, active toggle (emergency pause during rush hours), FSSAI license number, preparation buffer time, pure-veg indicator, and geographic delivery polygon.
- **Staff Assignment:** Kitchen managers and chefs are linked to specific `restaurant_id`s with restricted permissions.

### 4.3 Menu Catalog & Deep Customization Engine
- **Hierarchical Structure:** `Restaurant` $\rightarrow$ `Category` $\rightarrow$ `MenuItem` $\rightarrow$ `CustomizationGroup` $\rightarrow$ `CustomizationOption`.
- **Validation Rules:**
  - Mutually exclusive choices (e.g., Spice Level: Mild, Medium, Hot — exactly 1 choice required).
  - Multi-select addons (e.g., Extra Cheese, Extra Bok Choy — min 0, max 3).
  - Each customization carries an independent delta price (`extra_price`), validated strictly server-side.

### 4.4 Server-Side Cart & Pricing Engine
The single source of truth for pricing resides on the backend. The mathematical formula enforced by the server:

$$\text{Item Total} = \sum_{i=1}^{n} \left[ \left(\text{Base Price}_i + \sum \text{Option Price}_{i,j}\right) \times \text{Quantity}_i \right]$$

$$\text{Discount} = \text{CalculateCoupon}(\text{CouponCode}, \text{Item Total}, \text{UserId})$$

$$\text{Taxes (GST 5\%)} = \operatorname{Round}\left((\text{Item Total} - \text{Discount}) \times 0.05\right)$$

$$\text{Delivery Fee} = \begin{cases} 0 & \text{if OrderType} = \text{Pickup} \\ 0 & \text{if Coupon} = \text{FREEDEL and Item Total} \ge 399 \\ 35 & \text{otherwise} \end{cases}$$

$$\text{Platform Fee} = 5$$

$$\text{Final Total} = \text{Item Total} - \text{Discount} + \text{Delivery Fee} + \text{Platform Fee} + \text{Taxes} + \text{Tip}$$

*Constraint:* $\text{Tip} \le 1000$ and $\text{Quantity}_i \le 10$.

### 4.5 Coupon & Promotional Engine
- Validation occurs inside a database transaction to prevent race conditions.
- Checks:
  1. Is the coupon code active and within `valid_from` / `valid_until` timestamps?
  2. Does the order meet `min_order_amount`?
  3. Has the global `usage_limit` been exceeded?
  4. Has this specific `user_id` already redeemed this coupon up to `usage_per_user`?
- On successful order completion, a row is inserted into `coupon_redemptions`.

### 4.6 Payment Processing & Verification Pipeline
```
Customer               FASOO Next.js API         Razorpay Gateway        Postgres DB
   |                           |                        |                     |
   |--- 1. Place Order ------->|                        |                     |
   |    (Cart + Delivery Info) |                        |                     |
   |                           |--- 2. Create Order --->|                     |
   |                           |<-- 3. Return order_id -|                     |
   |                           |                        |                     |
   |                           |--- 4. Insert Order (status: PAYMENT_PENDING)->|
   |<-- 5. Return razorpay_id -|                                              |
   |                                                                          |
   |--- 6. Launch Razorpay Checkout Modal ------------->|                     |
   |<-- 7. Payment Success (signature, payment_id) -----|                     |
   |                                                                          |
   |--- 8. Verify Payment (signature) ----------------->|                     |
   |                           |--- 9. Verify HMAC-SHA256 signature           |
   |                           |--- 10. Update Status: PLACED --------------->|
   |                           |--- 11. Broadcast to Kitchen Channel -------->|
   |<-- 12. Order Confirmed ---|
```

### 4.7 Kitchen Order Management (KDS)
- Web dashboard built for kitchen tablet screens.
- Sound alert on new incoming orders (`audio.play()`).
- Action buttons:
  - **Accept Order** (Estimates preparation time).
  - **Mark Food Ready** (Triggers delivery partner dispatch).
  - **Out of Stock** (Instantly marks menu item unavailable for future orders).

### 4.8 Delivery Partner Assignment & Geolocation
- Delivery partner registers status as `ONLINE` or `OFFLINE`.
- When an order reaches `READY_FOR_PICKUP` (or 10 mins into `PREPARING`), the backend queries:
  ```sql
  SELECT id, user_id, ST_Distance(current_location, kitchen_location) AS dist
  FROM delivery_partners
  WHERE is_online = true AND is_available = true
    AND ST_DWithin(current_location, kitchen_location, 5000) -- 5 km
  ORDER BY dist ASC
  LIMIT 3;
  ```
- The closest driver receives a 45-second acceptance prompt via Supabase Realtime. If rejected or timed out, the system cascades to the next driver.

---

## 5. Order State Machine & Lifecycle Transitions

```
[ CREATED ]
     |
     v
[ PAYMENT_PENDING ] ----(Payment Failed / Timeout)----> [ PAYMENT_FAILED ]
     |
     | (Razorpay HMAC Verified)
     v
[ PLACED ] -------------(Kitchen Rejection)---------> [ CANCELLED ] (Auto-Refund)
     |
     | (Kitchen Accepts)
     v
[ PREPARING ]
     |
     | (Chef Completes Cooking & Packs)
     v
[ READY_FOR_PICKUP ]
     |
     +-------------------------------+
     | (Delivery Mode)               | (Pickup Mode)
     v                               v
[ DRIVER_ASSIGNED ]           [ READY_AT_COUNTER ]
     |                               |
     v                               v
[ OUT_FOR_DELIVERY ]          [ CUSTOMER_COLLECTED ]
     |                               |
     v                               v
[ DELIVERED ]                 [ COMPLETED ]
```

### Permitted Transitions & Authorizations
| From Status | To Status | Triggered By | Side Effects |
| :--- | :--- | :--- | :--- |
| `PAYMENT_PENDING` | `PLACED` | Razorpay Webhook / Verify API | Emit `order_placed` event to Kitchen Realtime channel. |
| `PLACED` | `PREPARING` | Kitchen Staff | Updates ETA, emits notification to Customer. |
| `PLACED` | `CANCELLED` | Kitchen / Customer (within 60s) | Initiates Razorpay auto-refund API, restores coupon. |
| `PREPARING` | `READY_FOR_PICKUP` | Kitchen Staff | Notifies assigned driver; rings kitchen completion bell. |
| `READY_FOR_PICKUP`| `OUT_FOR_DELIVERY` | Delivery Partner | Verifies 4-digit pickup PIN; starts live GPS stream. |
| `OUT_FOR_DELIVERY`| `DELIVERED` | Delivery Partner | Validates customer delivery OTP; closes order. |

---

## 6. Multi-Tenant Role-Based Access Control (RBAC)

The platform defines five distinct roles enforced via Supabase JWT claims and API middleware:

1. **`customer`**:
   - Access to public menus, categories, and active restaurants.
   - Read/write access strictly to own profile, saved addresses, cart, and orders.
2. **`kitchen_staff`**:
   - Read access to incoming orders assigned strictly to their `restaurant_id`.
   - Update permissions for order status (`PREPARING`, `READY_FOR_PICKUP`).
   - Toggle dish availability (`in_stock` / `out_of_stock`).
3. **`restaurant_owner`**:
   - Full management of kitchen profile, opening hours, menu pricing, staff accounts, and daily revenue analytics.
4. **`delivery_partner`**:
   - Access to assigned order details, delivery customer address, and phone masking proxy.
   - Permission to broadcast GPS coordinates to active order channel.
5. **`admin` (Super Admin)**:
   - Platform-wide read and write permissions across all restaurants, orders, users, coupons, settlements, and dispute resolutions.

---

## 7. Deployment Architecture & Infrastructure

- **Frontend & Edge API:** Vercel Pro with Fluid Compute (Mumbai, India region `bom1` to minimize latency to local users).
- **Primary Database & Realtime:** Supabase AWS Mumbai (`ap-south-1`) for sub-15ms roundtrip latency to Vercel Functions.
- **Connection Management:** PgBouncer connection pooler enabled with transaction pooling mode for serverless environments.
- **Caching Layer:** Next.js `unstable_cache` / HTTP `stale-while-revalidate` for restaurant catalogs and categories (revalidated on menu updates via Supabase Webhook tag invalidation).
- **Payment Gateway:** Razorpay Indian production servers with TLS 1.3 encryption.
