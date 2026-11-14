# 🚀 FASOO Testing Branch — Direct Links & Testing Guide

This document contains all direct URLs and instructions for testing new features on the **`testing`** branch.

---

## 🌐 Primary Testing URLs

| Portal | URL | Description |
| :--- | :--- | :--- |
| **🚀 Auto-Updating Testing URL** | [https://fasoofood-git-testing-loan-readiness.vercel.app](https://fasoofood-git-testing-loan-readiness.vercel.app) | Automatically updates with every git push to `testing` |
| **🔒 Production URL (For Reference)** | [https://fasoofood.vercel.app](https://fasoofood.vercel.app) | Live production website |

---

## 🔗 Direct Portal Links (Testing Branch)

### 1. 🛒 Customer Storefront & Ordering
- **Home / Menu**: [https://fasoofood-git-testing-loan-readiness.vercel.app/](https://fasoofood-git-testing-loan-readiness.vercel.app/)
- **Cart & Secure Checkout**: [https://fasoofood-git-testing-loan-readiness.vercel.app/cart](https://fasoofood-git-testing-loan-readiness.vercel.app/cart)
  - *New Feature:* Mandatory address gate (cannot order without an address)
  - *New Feature:* 1-tap **"Use Live Location (GPS)"** with OpenStreetMap Nominatim reverse geocoding
  - *New Feature:* Inline **"+ Enter Address Manually"** form
- **Live Order Tracking**: [https://fasoofood-git-testing-loan-readiness.vercel.app/orders](https://fasoofood-git-testing-loan-readiness.vercel.app/orders)
  - Reordered delivery milestones: 1. Delivery Partner Assigned → 2. Order Confirmed → 3. Restaurant Picking → 4. Order Picked Up → 5. Out for Delivery → 6. Reached Customer → 7. Delivered
  - Realtime status updates via WebSockets (zero refresh needed)
  - 1–5★ star rating submission after delivery
- **Customer Profile & Address Book**: [https://fasoofood-git-testing-loan-readiness.vercel.app/profile](https://fasoofood-git-testing-loan-readiness.vercel.app/profile)
- **🎁 Referral & Rewards Hub**: [https://fasoofood-git-testing-loan-readiness.vercel.app/profile?tab=rewards](https://fasoofood-git-testing-loan-readiness.vercel.app/profile?tab=rewards)
  - *New Feature:* Unique referral code and 1-tap WhatsApp sharing
  - *New Feature:* Real-time referral earnings counter (Total Earned, Friends Invited, In-Progress)
  - *New Feature:* Earned ₹150 vouchers list with 1-tap **"Apply to Cart"** button

---

### 2. 🛵 Delivery Partner Portal
- **Rider Dashboard**: [https://fasoofood-git-testing-loan-readiness.vercel.app/delivery](https://fasoofood-git-testing-loan-readiness.vercel.app/delivery)
  - **Online / Offline Toggle**: Switch duty status with instant visual indicator
  - **Open Orders Queue**: Delivery partners can view and choose which open order to take
  - **Atomic Claiming**: Prevents multiple riders from claiming the same order
  - **7-Stage Workflow**:
    1. Assigned
    2. Accepted
    3. Reached Restaurant
    4. Order Picked Up
    5. Out for Delivery
    6. Reached Customer
    7. Delivered (Doorstep 4-digit OTP verification)
  - **Cash on Delivery (COD)**: Cash collection confirmation toggle
  - **Live Chat**: Realtime messaging between rider and customer

---

### 3. 📊 Admin Operations Dashboard
- **Admin Portal**: [https://fasoofood-git-testing-loan-readiness.vercel.app/admin](https://fasoofood-git-testing-loan-readiness.vercel.app/admin)
  - **Live Dispatcher**: Monitor all incoming food orders and assign delivery partners
  - **Partner Onboarding Applications**:
    - **Requests Tab**: View pending kitchen and courier applications
    - **Approved Tab**: Filter approved applications
    - **Rejected Tab**: Filter rejected applications (action buttons safely removed)
    - **Collapsible Views**: Clean toggle between Gourmet Kitchens and Delivery Partners

---

### 4. 🤝 Partner Application Portal
- **Partner Signup**: [https://fasoofood-git-testing-loan-readiness.vercel.app/partner](https://fasoofood-git-testing-loan-readiness.vercel.app/partner)
  - **Two Tracks**: Gourmet Kitchen & Delivery Courier
  - **Two-Wheeler Dropdown**: Electric Scooter, Petrol Scooter, Petrol Motorcycle, Electric Bicycle, Bicycle
  - **License Plate Validation**: Indian format auto-formatting (e.g. `MH-02-AB-1234`)
  - **Single-Submission Lock**: Prevents spam duplicate submissions

---

## 🧪 Recommended End-to-End Test Scenarios

### Scenario A: Mandatory Address & Live GPS Ordering
1. Open [Cart Page](https://fasoofood-git-testing-loan-readiness.vercel.app/cart) in an incognito or new account.
2. Add dishes to cart and try to click **"Place Order"**.
3. Verify that order placement is **blocked** and prompts: *"Delivery Address Required"*.
4. Click **"📍 Use Live Location (GPS)"**. Allow browser location access.
5. Verify your area, city, and pincode are auto-filled. Enter your flat/house number and click **"Save & Deliver Here"**.
6. Place the order via Cash on Delivery or Razorpay.

### Scenario B: Multi-Tab Coordination Test
1. **Tab 1 (Customer)**: Place an order on [`/cart`](https://fasoofood-git-testing-loan-readiness.vercel.app/cart).
2. **Tab 2 (Admin)**: Open [`/admin`](https://fasoofood-git-testing-loan-readiness.vercel.app/admin). See the new order arrive in the Live Dispatcher.
3. **Tab 3 (Delivery Rider)**: Open [`/delivery`](https://fasoofood-git-testing-loan-readiness.vercel.app/delivery). Go Online. See the order in "Available Orders" and click **"Claim Order"**.
4. **Tab 3**: Advance stage to *"Order Picked Up"* and *"Out for Delivery"*.
5. **Tab 1**: Watch the Customer Tracking on [`/orders`](https://fasoofood-git-testing-loan-readiness.vercel.app/orders) automatically update without refreshing.
6. **Tab 3**: Enter the 4-digit OTP to complete delivery.
7. **Tab 1**: Submit 5-star rating and review.

### Scenario C: Viral Referral & Rewards Test ("Give ₹150, Get ₹150")
1. **User A (Referrer)**: Sign in, click the **"🎁 Refer & Earn ₹150"** header button or navigate to [`/profile?tab=rewards`](https://fasoofood-git-testing-loan-readiness.vercel.app/profile?tab=rewards).
2. Copy your referral link (e.g. `https://fasoofood-git-testing-loan-readiness.vercel.app/?ref=FASOO-XXXX`) or tap **"Share on WhatsApp"**.
3. **User B (Friend / Referee)**: Open the link in a private/incognito window. Notice the welcome notification banner and the referral code automatically stored.
4. **User B**: Add items to cart.
   - If cart total is **below ₹450**: Notice the reminder: *"Add ₹X more to unlock ₹150 OFF!"*.
   - If cart total is **₹450 or above**: Notice the **₹150 discount** is automatically unlocked and deducted!
5. **User B**: Place the order with delivery address.
6. **Delivery Workflow**: Rider delivers User B's order and enters OTP.
7. **User A (Referrer)**: Open [`/profile?tab=rewards`](https://fasoofood-git-testing-loan-readiness.vercel.app/profile?tab=rewards). Total Earned updates (+₹150), and a new ₹150 Reward Voucher appears with 1-tap **"Apply to Cart"**!
8. **Customer Tracking**: In [`/orders`](https://fasoofood-git-testing-loan-readiness.vercel.app/orders), when an order is marked delivered, a celebratory banner prompts: *"🎁 Loved your meal? Treat your friends! Give ₹150, Get ₹150!"* with 1-tap WhatsApp sharing.

---

## 🎭 Automated Playwright Senior QA Test Suite

The repository has an automated End-to-End test suite built with Playwright on the **`testing`** branch.

### Quick Commands:
```powershell
# 1. Run full test suite on Testing branch (Desktop + Mobile)
npm run test:e2e:testing

# 2. Run full test suite on Production / Live URL
npm run test:e2e:live

# 3. Open Interactive HTML Test Report with screenshots & execution timeline
npm run test:report
```

### Verified Test Cases (100% Pass Rate):
1. **Inbound Referral Link Capture**: Verifies `/?ref=CODE` stores in `localStorage` and triggers welcome toast.
2. **Refer & Earn Modal**: Verifies modal opening, "Give ₹150, Get ₹150" rules, and WhatsApp share button.
3. **Profile Rewards Hub**: Verifies `/profile?tab=rewards` tab rendering, stat cards, and voucher list.
4. **Cart Auto Pre-load**: Verifies that visiting with a referral link auto-fills the referral code in the cart checkout.
5. **Mandatory Address Gate**: Verifies that checkout blocks orders without an address and enforces address entry / GPS auto-detect.
