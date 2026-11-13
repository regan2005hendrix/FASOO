# Viral Referral & Rewards Engine ("Give ₹150, Get ₹150") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and launch a viral customer referral engine on the `testing` branch where customers share personalized links, referred friends get ₹150 off on their first order above ₹450, and referrers receive a ₹150 voucher once the order is delivered.

**Architecture:**
- **Database (Supabase PostgreSQL):** `user_referrals` (stores unique codes and stats), `referral_redemptions` (tracks referrers, referees, orders, and statuses), and `user_reward_vouchers` (stores earned vouchers).
- **Billing Engine (`pricing.ts`):** Validates referral codes and earned vouchers: grants ₹150 discount on orders with `itemTotal >= 450`.
- **Order Lifecycle (`/api/orders/create` & `/api/delivery/orders/[orderId]/stage`):** Records pending redemptions upon order placement; unlocks and creates referrer's reward voucher automatically when the order is marked `delivered`.
- **Frontend Experience:**
  - Header badge & modal for 1-tap WhatsApp sharing (`https://wa.me/?text=...`).
  - Auto-detection of `?ref=CODE` in URL to greet new users and pre-apply discount.
  - Rewards Hub in `/profile?tab=rewards` showing active vouchers, friends joined, and earnings.
  - Post-delivery celebration banner in order tracking.

**Tech Stack:** Next.js 15 (Turbopack), TypeScript, Supabase PostgreSQL, Tailwind CSS, WhatsApp Web API.

---

## Global Constraints
- **Branch:** Implement and test exclusively on the **`testing`** branch.
- **Bi-directional Mirroring:** Every change in `src/` must be identically copied to `web/src/`.
- **Unit Economics Guard:** Referral discount is strictly applied ONLY when `itemTotal >= 450`.
- **Zero Self-Referral:** User cannot redeem their own referral code.
- **Delivery Verification:** Referrer reward is only credited when the courier marks order as `delivered`.
- **Design System:** FASOO Navy (`#0A1068`), Neon Lime (`#CCFF00`), Light Purple (`#ECE4F9`), zero horizontal overflow.

---

## Review Focus
1. **User shares via WhatsApp:** Opens WhatsApp with prefilled message containing custom link `https://fasoofood-git-testing-loan-readiness.vercel.app/?ref=FASOO-XXXX`.
2. **Referee clicks link:** Lands on storefront, sees welcome banner with ₹150 discount notice, and code auto-applies in cart.
3. **Referee cart total < ₹450:** Coupon engine rejects with *"Referral coupon requires a minimum order of ₹450"*.
4. **Referee cart total >= ₹450:** ₹150 discount successfully deducted from bill.
5. **Self-referral check:** If referrer tries to use their own code, system rejects with *"You cannot use your own referral code"*.
6. **Order completion:** Courier marks order `delivered` -> Referrer receives a ₹150 reward voucher in `/profile?tab=rewards`.

---

### Task 1: Supabase Database Schema & Migration

**Files:**
- Create: `supabase/migrations/20261113_referral_rewards_system.sql`

- [ ] **Step 1: Write SQL migration file**
  - Create table `public.user_referrals` with `id`, `user_id` (FK to `auth.users`), `referral_code` (unique, uppercase), `total_invited`, `total_earned`, `created_at`.
  - Create table `public.referral_redemptions` with `id`, `referrer_id`, `referee_id`, `order_id`, `referral_code`, `status` (`pending`, `rewarded`, `cancelled`), `reward_voucher_code`, `created_at`, `rewarded_at`.
  - Create table `public.user_reward_vouchers` with `id`, `user_id`, `code` (unique), `discount_amount` (default 150), `min_order` (default 450), `is_used` (boolean default false), `created_at`, `used_at`.
  - Add RLS policies allowing authenticated users to read their own referrals and vouchers.
  - Enable Supabase Realtime on `user_referrals` and `user_reward_vouchers`.

---

### Task 2: Pricing Engine & Referral API Endpoints

**Files:**
- Modify: `src/lib/pricing.ts` & `web/src/lib/pricing.ts`
- Create: `src/app/api/referrals/me/route.ts` & `web/src/app/api/referrals/me/route.ts`
- Create: `src/app/api/referrals/validate/route.ts` & `web/src/app/api/referrals/validate/route.ts`

- [ ] **Step 1: Update `calculateBill` in `pricing.ts`**
  - Add support for referral codes (e.g. `REF-*` or `FASOO-*`) and reward vouchers (`REWARD-150-*`):
    - If `itemTotal >= 450`: discount = 150, appliedCoupon = code.
    - If `itemTotal < 450`: push error `"Referral coupons require a minimum order of ₹450."`.
  - Mirror to `web/src/lib/pricing.ts`.

- [ ] **Step 2: Create `GET /api/referrals/me` route**
  - Authenticate user via Supabase server client.
  - Fetch or auto-generate unique referral code (e.g. `FASOO-${user.id.substring(0, 6).toUpperCase()}`).
  - Fetch referral stats (`total_invited`, `total_earned`) and active earned vouchers from `user_reward_vouchers`.
  - Return `{ success: true, referralCode, referralLink, totalInvited, totalEarned, vouchers }`.
  - Mirror to `web/src/app/api/referrals/me/route.ts`.

- [ ] **Step 3: Create `POST /api/referrals/validate` route**
  - Accept `{ code, itemTotal }`.
  - Check if code belongs to authenticated user (reject self-referral).
  - Verify referee has not previously redeemed a referral code.
  - Return validity and discount details.
  - Mirror to `web/src/app/api/referrals/validate/route.ts`.

---

### Task 3: Order Creation & Post-Delivery Reward Hook

**Files:**
- Modify: `src/app/api/orders/create/route.ts` & `web/src/app/api/orders/create/route.ts`
- Modify: `src/app/api/delivery/orders/[orderId]/stage/route.ts` & `web/src/app/api/delivery/orders/[orderId]/stage/route.ts`

- [ ] **Step 1: Track Referral on Order Creation**
  - In `POST /api/orders/create`:
    - If `couponCode` is a referral code:
      - Resolve `referrer_id` from `user_referrals`.
      - Insert row into `referral_redemptions` with `status: 'pending'`, `referee_id: user.id`, `order_id: newOrder.id`.
    - If `couponCode` is a reward voucher (`REWARD-150-*`):
      - Mark voucher as used (`is_used = true, used_at = now()`) in `user_reward_vouchers`.
  - Mirror to `web/src/app/api/orders/create/route.ts`.

- [ ] **Step 2: Trigger Referrer Reward on Order Delivery**
  - In `POST /api/delivery/orders/[orderId]/stage`:
    - When `stage === 'delivered'`:
      - Query `referral_redemptions` where `order_id = orderId` and `status = 'pending'`.
      - If found:
        - Generate unique reward voucher: `REWARD-150-${randomSuffix}`.
        - Update redemption to `status: 'rewarded'`, `reward_voucher_code: voucherCode`, `rewarded_at: now()`.
        - Insert voucher into `user_reward_vouchers` for `referrer_id`.
        - Increment `user_referrals.total_invited` and `user_referrals.total_earned += 150`.
  - Mirror to `web/src/app/api/delivery/orders/[orderId]/stage/route.ts`.

---

### Task 4: Interactive Frontend Components & Rewards Hub

**Files:**
- Create: `src/components/referrals/ReferralModal.tsx` & `web/src/components/referrals/ReferralModal.tsx`
- Modify: `src/app/page.tsx` & `web/src/app/page.tsx`
- Modify: `src/app/cart/page.tsx` & `web/src/app/cart/page.tsx`
- Modify: `src/app/profile/page.tsx` & `web/src/app/profile/page.tsx`
- Modify: `src/components/tracking/CustomerTrackingModal.tsx` & `web/...`

- [ ] **Step 1: Create `ReferralModal` component**
  - Display user's referral code with 1-tap copy button.
  - Display 1-tap **"Share on WhatsApp"** button opening:
    `https://wa.me/?text=Hey!%20Here%20is%20%E2%82%B9150%20OFF%20your%20first%20meal%20at%20FASOO%20Gourmet%20Kitchens%20%F0%9F%8D%B2%20Use%20code%20${code}%20on%20orders%20above%20%E2%82%B9450:%20${link}`.
  - Display referral metrics: Friends Invited, Total ₹ Earned, Active Vouchers.
  - Mirror to `web/src/components/referrals/ReferralModal.tsx`.

- [ ] **Step 2: Add Header Pill & `?ref=` Inbound Detection in `page.tsx`**
  - Add **"🎁 Refer & Earn ₹150"** button in navigation header.
  - On page load, read `window.location.search` for `?ref=...`.
  - If found:
    - Save to `localStorage.setItem("fasoo_referral_code", refCode)`.
    - Display welcome toast: *"🎉 Welcome to FASOO! You have a ₹150 discount voucher waiting on orders above ₹450!"*.
  - Mirror to `web/src/app/page.tsx`.

- [ ] **Step 3: Auto-apply in `/cart`**
  - In `src/app/cart/page.tsx`:
    - If `appliedCoupon` is not set and `localStorage.getItem("fasoo_referral_code")` exists, pre-fill it and show referral badge.
    - If cart total is below ₹450, show reminder: *"Add ₹X more to unlock ₹150 referral discount!"*.
  - Mirror to `web/src/app/cart/page.tsx`.

- [ ] **Step 4: Update Rewards Hub in `/profile`**
  - In `src/app/profile/page.tsx` (`activeTab === 'rewards'`):
    - Add "Your Referral Rewards & Earnings" section.
    - List earned ₹150 reward vouchers with 1-tap **"Apply to Next Order"** button.
    - Embed Referral Sharing Card with WhatsApp button.
  - Mirror to `web/src/app/profile/page.tsx`.

- [ ] **Step 5: Add Post-Delivery Referral Prompt in `CustomerTrackingModal`**
  - When order status is `delivered`, display a celebration prompt:
    *"Loved your meal? Gift a friend ₹150 off & get ₹150 back on your next order!"* with WhatsApp button.
  - Mirror to `web/src/components/tracking/CustomerTrackingModal.tsx`.

---

### Task 5: Testing, Build Verification & Deployment

- [ ] **Step 1: Run typechecks and Next.js build**
  - Run `npx tsc --noEmit` on the `testing` branch.
  - Run `npm run build` to verify all routes.
- [ ] **Step 2: Commit and push to `testing`**
  - Commit all changes to `testing`.
  - Push to `origin/testing`.
- [ ] **Step 3: Live Verification**
  - Verify live preview at `https://fasoofood-git-testing-loan-readiness.vercel.app`.
  - Test referral modal, WhatsApp link generation, coupon calculation on ₹450+, and Rewards Hub tab.
