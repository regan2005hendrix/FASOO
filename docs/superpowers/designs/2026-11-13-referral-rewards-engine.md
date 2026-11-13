# FASOO Viral Referral & Rewards Engine ("Give ₹150, Get ₹150") Design Document

## 1. Context & Business Need
To drive viral, organic customer acquisition and reduce customer acquisition costs (CAC), FASOO needs a high-converting referral loop. Modern food delivery platforms thrive on personal recommendations paired with a compelling incentive.

---

## 2. Goals & Non-Goals

### Goals
- **Personalized Referral Code**: Every signed-in user receives a unique, short referral code (e.g. `FASOO-9A2B` or `REGAN150`) and personal link (`https://fasoofood.vercel.app/?ref=...`).
- **1-Tap WhatsApp Share**: Single click generates a pre-formatted, appetizing WhatsApp message with the referral link.
- **Referee Incentive**: Friends who click the link or apply the referral code receive **₹150 OFF** on their first order with a minimum cart item total of **₹450**.
- **Referrer Reward**: Once the friend's order is delivered, the referrer automatically receives a fresh **₹150 OFF (Min ₹450)** reward voucher in their Rewards Hub.
- **Anti-Fraud Guardrails**:
  - Self-referrals are strictly blocked (cannot use your own referral code).
  - Referral discount is strictly single-use per new account.
  - Referrer is only credited after the friend's order is successfully **Delivered** (prevents exploitation via cancelled or fake orders).

### Non-Goals
- Real money withdrawals to external bank accounts.
- Multi-tier MLM / affiliate structures (keep it direct 1-to-1).

---

## 3. Approaches Considered & Decision

| Approach | Description | Pros | Cons | Verdict |
| :--- | :--- | :--- | :--- | :--- |
| **Approach 1: Dynamic Referral Vouchers** *(Selected)* | Uses FASOO's existing coupon engine with dynamic database-backed codes and automatic post-delivery reward voucher creation. | Fast, reliable, zero ledger race conditions, familiar to users. | Rewards are vouchers rather than a unified digital wallet balance. | **Selected by User** |
| **Approach 2: Full Wallet Ledger System** | Maintains a transactional database ledger with cash balances applied at checkout. | Balances accumulate seamlessly. | Heavy database state, high complexity, risk of double-spend concurrency issues. | Discarded |

---

## 4. Technical Architecture

### 4.1 Database Models (Supabase)
```sql
-- User Referral Codes
CREATE TABLE IF NOT EXISTS public.user_referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referral_code TEXT UNIQUE NOT NULL,
  total_invited INT DEFAULT 0,
  total_earned INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Referral Redemptions
CREATE TABLE IF NOT EXISTS public.referral_redemptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES auth.users(id),
  referee_id UUID NOT NULL REFERENCES auth.users(id),
  order_id UUID REFERENCES public.orders(id),
  referral_code TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'rewarded', 'cancelled')),
  reward_voucher_code TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  rewarded_at TIMESTAMPTZ
);
```

### 4.2 Billing & Pricing Engine (`src/lib/pricing.ts`)
- In `calculateBill`:
  - When `couponCode` matches a valid referral code or user reward voucher:
    - If `itemTotal >= 450`: Discount = ₹150.
    - If `itemTotal < 450`: Returns error `"Referral coupons require a minimum order of ₹450."`

### 4.3 Lifecycle & Reward Workflow
1. User clicks **"Refer & Earn ₹150"** in header, profile, or after placing an order.
2. Clicks **"Share on WhatsApp"** -> Opens WhatsApp with prefilled message and link `/?ref=FASOO-XXXX`.
3. Friend opens link -> Storefront shows floating toast: *"Regan gifted you ₹150 off on orders above ₹450!"*
4. Friend adds dishes (>= ₹450) and places order.
5. In `POST /api/orders/create`: Server verifies friend is not the referrer and hasn't redeemed a referral before. Records redemption as `pending`.
6. Delivery Rider completes delivery -> in `POST /api/delivery/orders/[orderId]/stage` (when stage = `delivered`), system:
   - Marks redemption as `rewarded`.
   - Generates a reward voucher (e.g. `REWARD-150-XXXX`) for the referrer.
   - Referrer can view and apply this voucher directly from their Rewards tab.

---

## 5. UI Enhancements
- **Top Header**: Prominent **"🎁 Refer & Earn ₹150"** pill.
- **Interactive Share Drawer / Modal**:
  - Big visual card with personalized code.
  - 1-tap **"Share via WhatsApp"** button.
  - 1-tap **"Copy Link"** button.
  - Stats counter: Friends Invited, Total ₹ Earned, Active Vouchers.
- **Profile Rewards Tab (`/profile?tab=rewards`)**:
  - Dedicated "Your Referral Rewards" section listing earned ₹150 vouchers with instant "Apply to Cart" button.
- **Order Tracking Screen (`/orders`)**:
  - Post-delivery celebration banner encouraging immediate friend sharing.

---

## 6. Testing & Rollout Plan
- Implement exclusively on the **`testing`** branch.
- Mirror all code between `src/` and `web/src/`.
- Full TypeScript typecheck and build validation.
- Push to `origin/testing` and verify live on `https://fasoofood-git-testing-loan-readiness.vercel.app`.
