# Mandatory Delivery Address & Live Location Ordering Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Prevent food order placement without an authenticated delivery address by enforcing client-side address selection gates, 1-tap live GPS geolocation detection, and server-side validation.

**Architecture:** 
1. **Server Gate (`POST /api/orders/create`):** Strictly validate `deliveryAddress` whenever `orderType === 'delivery'`, rejecting with `400 Bad Request` if house/flat, street, city, or pincode are missing or fall back to generic placeholders.
2. **Cart & Checkout Gate (`/cart` & `/checkout`):** Add an interactive delivery address manager directly on the checkout screen. When no address is selected or saved, block the payment modal and order submission, offering 1-tap "Use Live Location (GPS)" (with OpenStreetMap Nominatim reverse geocoding + flat/house prompt) and an inline "+ Add Address Manually" drawer/modal that persists to Supabase `addresses`.
3. **Cart Drawer Gate (`page.tsx`):** In the storefront slide-over cart drawer, replace the bypass fallback with an address check. If no address exists, clicking "Place Delivery Order" opens the address editor / live GPS detection dialog immediately.
4. **Mirroring:** Keep all changes perfectly synchronized between `src/` and `web/src/`.

**Tech Stack:** Next.js 15 App Router, TypeScript, Supabase PostgreSQL (`addresses`, `orders`), Browser Geolocation API (`navigator.geolocation`), OpenStreetMap Nominatim Reverse Geocoding, Tailwind CSS.

**Spec:** User reported: *"There is one bug on the website where a user can order food without adding his address. Without adding an address, how can the food be ordered? If you want to fix it, at least the user needs to add his address, so without an address, he can't order. Or else, we can fetch his live location before ordering. That will be better. What's the plan?"*

---

## Global Constraints

- **Design System:** FASOO Navy (`#0A1068`), Neon Lime (`#CCFF00`), Light Purple (`#ECE4F9`), clean mobile-responsive layout, zero horizontal overflow (`[overflow-wrap:anywhere]`).
- **No Mock Bypasses:** Never default to fake `"Main Residence, Bandra West, Mumbai"` snapshot when the user has not entered or verified an address.
- **Pickup Exemption:** If `orderType === 'pickup'`, a delivery address is not mandatory (kitchen address is displayed).
- **Persistence:** Geolocation-detected or manually entered addresses must be saved to the `addresses` table in Supabase so subsequent orders can reuse them.
- **Bi-directional Mirroring:** Every change in `src/` must be identically copied to `web/src/`.

---

## Review Focus

1. **User with 0 saved addresses tries to place COD order:** Blocked immediately with prominent prompt to add address or detect location; order cannot be submitted.
2. **User with 0 saved addresses tries to pay via Razorpay:** Blocked before Razorpay checkout script opens; prompts for address first.
3. **User taps "Use Live Location (GPS)":** Browser requests GPS, reverse geocodes latitude/longitude via Nominatim into Area/Street, City, Pincode, prompts for Flat/Building number, saves to database, and auto-selects it for immediate ordering.
4. **Direct API request with missing or mock address payload (`POST /api/orders/create`):** Server validates snapshot; returns `400 Bad Request` with descriptive error message.
5. **User switches between Delivery and Pickup:** Pickup mode clearly displays the FASOO Central Gourmet Kitchen address and allows instant checkout without requiring a home address.

---

### Task 1: Server-Side Strict Delivery Address Validation

**Files:**
- Modify: `src/app/api/orders/create/route.ts:105-135`
- Modify: `web/src/app/api/orders/create/route.ts:105-135`

- [ ] **Step 1: Inspect and update address validation in API route**
  In `src/app/api/orders/create/route.ts`:
  - Check `isDelivery = orderType.toLowerCase() !== "pickup"`.
  - If `isDelivery`:
    - Ensure `deliveryAddress` is an object.
    - Validate required fields:
      - `flat_building` (or `address` / `street` string length >= 2)
      - `area_street` (or `formatted_address` string length >= 3)
      - `city` (string length >= 2)
      - `pincode` (string length >= 4)
    - If any required field is missing or whitespace only:
      - Return `400 Bad Request`: `{ success: false, error: "A complete delivery address (flat/house number, street/area, city, and pincode) is required to place a delivery order." }`.
    - Do NOT fall back to `"Main Residence", "Bandra West", "Mumbai"` dummy values.
  - If `!isDelivery` (Pickup):
    - Format pickup snapshot with kitchen address: `"FASOO Central Gourmet Kitchen, Plot 42, Waterfield Road, Bandra West, Mumbai 400050"`.

- [ ] **Step 2: Mirror server-side validation to `web/src/app/api/orders/create/route.ts`**
  - Copy exact code changes to `web/src/app/api/orders/create/route.ts`.

- [ ] **Step 3: Verification test**
  - Run `curl` or automated POST request to `/api/orders/create` with missing address and confirm `400 Bad Request`.

---

### Task 2: Interactive Delivery Address & Live Location Manager on `/cart` and `/checkout`

**Files:**
- Modify: `src/app/cart/page.tsx:50-100, 200-240, 380-410, 920-970`
- Modify: `web/src/app/cart/page.tsx:50-100, 200-240, 380-410, 920-970`

- [ ] **Step 1: Add Address Modal State & Live Geolocation Handler to `CartPage`**
  - Add state variables:
    - `isAddressModalOpen`: boolean
    - `isDetectingLocation`: boolean
    - `addressModalForm`: `{ type: "home" | "work" | "other", flat_building: string, area_street: string, landmark: string, city: string, pincode: string }`
  - Implement `handleDetectLiveLocationOnCart()`:
    - Invoke `navigator.geolocation.getCurrentPosition`.
    - Reverse geocode via Nominatim (`https://nominatim.openstreetmap.org/reverse?...`).
    - Parse `suburb`, `neighbourhood`, `road`, `city`, `postcode`.
    - Pre-fill `addressModalForm` with detected area, city, and pincode.
    - Set focus on `flat_building` ("Flat / House / Building Number") so user completes the full address in 3 seconds.
    - Open the address modal with "Detected via GPS" badge.
  - Implement `handleSaveNewAddressOnCart()`:
    - Validate `flat_building`, `area_street`, `city`, `pincode`.
    - Insert into `addresses` table in Supabase.
    - Refresh `userSavedAddresses`.
    - Automatically select the new address (`setSelectedAddressId(newAddr.id)`).
    - Close the modal and show success toast: `"Delivery address saved and selected!"`.

- [ ] **Step 2: Guard Order Placement on `/cart`**
  - In `handlePlaceOrder()` and `launchRazorpayCheckout()`:
    - If `orderType === "Delivery"`:
      - Find selected address from `userSavedAddresses` by `selectedAddressId`.
      - If no valid selected address exists:
        - Set `setOrderError("Please select or add a delivery address to place your order.")`.
        - Open `setIsAddressModalOpen(true)`.
        - Scroll address section into view.
        - Halt order processing immediately.

- [ ] **Step 3: Revamp Address Card UI in `/cart`**
  - When `userSavedAddresses.length === 0`:
    - Show an alert card in `#0A1068` & `#CCFF00` styling:
      - Header: *"📍 Delivery Address Required"*
      - Subtext: *"We need your delivery address or live location to assign the nearest gourmet kitchen and delivery partner."*
      - Two distinct action buttons:
        - Button 1: **"📍 Fetch Current Location (GPS)"** (Instant 1-tap auto-detection)
        - Button 2: **"+ Enter Address Manually"** (Opens manual input form)
  - When addresses exist:
    - Show list of address cards with active selection ring.
    - Show "+ Add Another Address" or "📍 Use Current Location" at the bottom.

- [ ] **Step 4: Mirror all changes to `web/src/app/cart/page.tsx`**
  - Verify zero TypeScript or JSX mismatches between `src/` and `web/src/`.

---

### Task 3: Guard Order Placement in Storefront Quick Cart Drawer (`page.tsx`)

**Files:**
- Modify: `src/app/page.tsx:1900-1940, 5070-5115, 5740-5815`
- Modify: `web/src/app/page.tsx:1900-1940, 5070-5115, 5740-5815`

- [ ] **Step 1: Guard `handleDrawerPlaceOrder`**
  - If `orderType === "Delivery"` and `userSavedAddresses.length === 0`:
    - Stop execution.
    - Display toast: `"Please add a delivery address before placing your order."`
    - Open `handleStartEditAddress()` modal directly on screen.
    - Do NOT call `POST /api/orders/create` with fallback location.

- [ ] **Step 2: Update Drawer Address Section and Place Order Button**
  - In the cart drawer footer:
    - If `userSavedAddresses.length === 0` and `orderType === "Delivery"`:
      - Display a warning banner: *"📍 Please select or add a delivery address to proceed"*.
      - Main action button says: *"Add Address to Place Order"* which opens the address editor modal instead of attempting to place an order.
  - When address editor modal opens:
    - Include a 1-tap **"📍 Auto-Detect Live Location (GPS)"** button directly at the top of the modal that auto-populates street, city, and pincode.

- [ ] **Step 3: Mirror changes to `web/src/app/page.tsx`**
  - Ensure exact synchronization.

---

### Task 4: Build Verification, Regression Testing & Deployment

- [ ] **Step 1: Typecheck and Build**
  - Run `npx tsc --noEmit` to verify type safety.
  - Run `npm run build` to verify Next.js bundle and prerenders.
- [ ] **Step 2: End-to-End Flow Verification**
  - Test delivery order creation without address (verify rejected with `400`).
  - Test delivery order creation with live GPS address (verify accepted and saved).
  - Test pickup order (verify allowed without address).
  - Test mobile viewport (390px) to ensure zero horizontal scroll or layout regressions.
- [ ] **Step 3: Git Commit, Push & Production Deploy Verification**
  - Commit changes to `main`.
  - Push to remote `origin/main`.
  - Verify Vercel deployment builds and deploys successfully.
