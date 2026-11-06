# FASOO — Production REST API Specification

**Protocol:** HTTPS / JSON  
**Base Path:** `/api`  
**Authentication:** Bearer JWT in `Authorization` header or HttpOnly Session Cookie (`sb-access-token`)  
**Error Standard:** RFC 7807 Problem Details for HTTP APIs  

---

## 1. Authentication & Customer Profiles

### 1.1 Send Phone Login OTP
Initiates an SMS OTP to verify customer identity.

- **Method:** `POST`
- **Route:** `/api/auth/otp/send`
- **Rate Limit:** 3 requests per phone number per 10 minutes
- **Request Body:**
  ```json
  {
    "phone": "+919876543210"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "6-digit OTP sent successfully to +91 98765 43210",
    "expiresInSeconds": 300
  }
  ```
- **Response (429 Too Many Requests):**
  ```json
  {
    "error": "RATE_LIMIT_EXCEEDED",
    "message": "Too many OTP requests. Please wait 10 minutes before retrying."
  }
  ```

---

### 1.2 Verify Phone Login OTP
Validates the SMS OTP and establishes a user session.

- **Method:** `POST`
- **Route:** `/api/auth/otp/verify`
- **Request Body:**
  ```json
  {
    "phone": "+919876543210",
    "token": "491204"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI...",
    "user": {
      "id": "e9b25206-2586-4f4c-81b3-c1553c4314c4",
      "phone": "+919876543210",
      "fullName": "Regan Hendriques",
      "role": "customer",
      "isGoldMember": true
    }
  }
  ```

---

### 1.3 Manage Saved Addresses
Lists or saves delivery locations for the authenticated customer.

- **Method:** `GET` | `POST`
- **Route:** `/api/user/addresses`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **POST Request Body:**
  ```json
  {
    "type": "home",
    "flatBuilding": "402, Highrise Royale",
    "landmark": "Near Bandra Gymkhana",
    "areaStreet": "Sector 9, Bandra West",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400050",
    "latitude": 19.0596,
    "longitude": 72.8295,
    "deliveryInstructions": "Leave at door, do not ring bell",
    "isDefault": true
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "success": true,
    "address": {
      "id": "b3e32b09-fa92-4f9e-a0e2-63dd8c47b567",
      "type": "home",
      "flatBuilding": "402, Highrise Royale",
      "landmark": "Near Bandra Gymkhana",
      "areaStreet": "Sector 9, Bandra West",
      "city": "Mumbai",
      "pincode": "400050",
      "latitude": 19.0596,
      "longitude": 72.8295,
      "isDefault": true
    }
  }
  ```

---

## 2. Restaurants, Menus & Catalog Search

### 2.1 List Nearby Active Restaurants
Retrieves kitchens within delivery range of customer coordinates.

- **Method:** `GET`
- **Route:** `/api/restaurants?lat=19.0596&lng=72.8295&cuisine=Asian&isVeg=false`
- **Query Parameters:**
  - `lat` (float, required): User latitude.
  - `lng` (float, required): User longitude.
  - `cuisine` (string, optional): Cuisine filter.
  - `isVeg` (boolean, optional): Pure-veg filter.
- **Response (200 OK):**
  ```json
  {
    "total": 9,
    "restaurants": [
      {
        "id": "c1f7a0b3-d2d4-4f0e-b9e7-4981a8c0490b",
        "slug": "nori-noodles",
        "name": "Nori & Noodles",
        "cuisineTypes": ["Asian", "Ramen", "Pan-Asian"],
        "rating": 4.6,
        "ratingCount": "3K+",
        "timing": "25–35 min",
        "deliveryFee": "₹0 delivery",
        "bannerImage": "/assets/card-nori-full.png",
        "isPureVeg": false,
        "distanceKm": 1.8,
        "fssaiNumber": "11521004000321"
      }
    ]
  }
  ```

---

### 2.2 Get Restaurant Menu with Customization Trees
Returns full dish catalog and addon groups for a specific kitchen.

- **Method:** `GET`
- **Route:** `/api/restaurants/nori-noodles/menu`
- **Response (200 OK):**
  ```json
  {
    "restaurant": {
      "id": "c1f7a0b3-d2d4-4f0e-b9e7-4981a8c0490b",
      "name": "Nori & Noodles",
      "slug": "nori-noodles",
      "rating": 4.6,
      "timing": "25–35 min"
    },
    "dishes": [
      {
        "id": "dish-nori-001",
        "name": "Signature Wok Tossed Asian Noodles",
        "description": "Hand-pulled artisanal ramen tossed in savory umami sesame glaze.",
        "price": 260,
        "originalPrice": 320,
        "isVeg": true,
        "hasEgg": false,
        "image": "/assets/dish-nori-clean.png",
        "isAvailable": true,
        "customizationGroups": [
          {
            "id": "group-spice",
            "name": "Choice of Spice Level",
            "isRequired": true,
            "minSelection": 1,
            "maxSelection": 1,
            "options": [
              { "id": "opt-mild", "name": "Mild", "extraPrice": 0 },
              { "id": "opt-med", "name": "Medium", "extraPrice": 0 },
              { "id": "opt-hot", "name": "Fiery Hot", "extraPrice": 0 }
            ]
          },
          {
            "id": "group-addons",
            "name": "Add-ons & Toppings",
            "isRequired": false,
            "minSelection": 0,
            "maxSelection": 3,
            "options": [
              { "id": "opt-tofu", "name": "Silken Tofu Cubes", "extraPrice": 45 },
              { "id": "opt-chili", "name": "Crispy Chili Garlic Crunch", "extraPrice": 25 },
              { "id": "opt-bokchoy", "name": "Extra Bok Choy & Veggies", "extraPrice": 35 }
            ]
          }
        ]
      }
    ]
  }
  ```

---

## 3. Server-Side Cart & Pricing Engine

### 3.1 Calculate Bill & Validate Pricing
Authoritative server calculation of totals, taxes, delivery fees, and discount eligibility. Never trusts client totals.

- **Method:** `POST`
- **Route:** `/api/cart/calculate-bill`
- **Request Body:**
  ```json
  {
    "orderType": "delivery",
    "deliveryAddressId": "b3e32b09-fa92-4f9e-a0e2-63dd8c47b567",
    "couponCode": "DINNER40",
    "tipAmount": 30,
    "items": [
      {
        "menuItemId": "dish-nori-001",
        "quantity": 2,
        "selectedOptionIds": ["opt-med", "opt-chili"]
      }
    ]
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "itemTotal": 570,
    "itemCount": 2,
    "appliedCoupon": {
      "code": "DINNER40",
      "discountAmount": 228,
      "description": "Save 40% on dinner orders above ₹499"
    },
    "deliveryFee": 35,
    "platformFee": 5,
    "taxes": 17,
    "tip": 30,
    "grandTotal": 429,
    "isEligible": true,
    "validationErrors": []
  }
  ```
- **Response (422 Unprocessable Entity - Item Capped / Unavailable):**
  ```json
  {
    "error": "VALIDATION_FAILED",
    "message": "Maximum allowed quantity is 10 units per dish.",
    "invalidItems": [
      {
        "menuItemId": "dish-nori-001",
        "requestedQuantity": 1118,
        "maxAllowed": 10
      }
    ]
  }
  ```

---

## 4. Coupons & Promotions

### 4.1 Apply Coupon
Validates coupon against minimum cart value, expiry, and user redemption limits.

- **Method:** `POST`
- **Route:** `/api/coupons/apply`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **Request Body:**
  ```json
  {
    "code": "DINNER40",
    "cartItemTotal": 570
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "valid": true,
    "code": "DINNER40",
    "discountType": "percent",
    "discountValue": 40,
    "calculatedDiscount": 228,
    "maxDiscount": 250,
    "message": "₹228 saved with DINNER40!"
  }
  ```
- **Response (400 Bad Request):**
  ```json
  {
    "valid": false,
    "code": "DINNER40",
    "error": "MIN_ORDER_NOT_MET",
    "message": "Add items worth ₹129 more to unlock DINNER40."
  }
  ```

---

## 5. Orders & Checkout Lifecycle

### 5.1 Create Order & Initialize Payment
Validates the entire cart, creates an immutable order record in status `payment_pending`, and initializes a Razorpay order.

- **Method:** `POST`
- **Route:** `/api/orders/create`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **Request Body:**
  ```json
  {
    "restaurantId": "c1f7a0b3-d2d4-4f0e-b9e7-4981a8c0490b",
    "orderType": "delivery",
    "deliveryAddressId": "b3e32b09-fa92-4f9e-a0e2-63dd8c47b567",
    "couponCode": "DINNER40",
    "tipAmount": 30,
    "cookingInstructions": "Make it less spicy, extra napkins please",
    "items": [
      {
        "menuItemId": "dish-nori-001",
        "quantity": 2,
        "selectedOptionIds": ["opt-med", "opt-chili"]
      }
    ]
  }
  ```
- **Response (201 Created):**
  ```json
  {
    "success": true,
    "order": {
      "id": "7f139d1b-7a61-460d-b1e8-782531a729fa",
      "orderNumber": "#FASOO-894123",
      "status": "payment_pending",
      "grandTotal": 429,
      "currency": "INR"
    },
    "razorpay": {
      "orderId": "order_NXgX8Djk2lJkaL",
      "keyId": "rzp_live_fasoo990184",
      "amount": 42900,
      "currency": "INR"
    }
  }
  ```

---

### 5.2 Get Order Details & Live State
Retrieves full order state, itemized breakdown, and current delivery progress.

- **Method:** `GET`
- **Route:** `/api/orders/FASOO-894123`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **Response (200 OK):**
  ```json
  {
    "orderNumber": "#FASOO-894123",
    "status": "preparing",
    "orderType": "delivery",
    "restaurant": {
      "name": "Nori & Noodles",
      "phone": "+91 98765 00001",
      "address": "Bandra West, Mumbai"
    },
    "deliveryPartner": {
      "name": "Vikram Singh",
      "phone": "+91 98000 12345",
      "vehicleNumber": "MH 02 CK 4821",
      "rating": 4.9
    },
    "items": [
      {
        "name": "Signature Wok Tossed Asian Noodles",
        "quantity": 2,
        "unitPrice": 260,
        "subtotal": 570,
        "selectedOptions": ["Medium", "Crispy Chili Garlic Crunch"]
      }
    ],
    "billBreakdown": {
      "itemTotal": 570,
      "discount": 228,
      "deliveryFee": 35,
      "platformFee": 5,
      "taxes": 17,
      "tip": 30,
      "grandTotal": 429
    },
    "deliveryOtp": "8341",
    "estimatedDelivery": "2026-11-05T17:35:00.000Z"
  }
  ```

---

## 6. Payment Processing & Razorpay Verification

### 6.1 Verify Razorpay Payment Signature
Client submits payment signature for server-side HMAC validation.

- **Method:** `POST`
- **Route:** `/api/payments/razorpay/verify`
- **Headers:** `Authorization: Bearer <TOKEN>`
- **Request Body:**
  ```json
  {
    "orderId": "7f139d1b-7a61-460d-b1e8-782531a729fa",
    "razorpayOrderId": "order_NXgX8Djk2lJkaL",
    "razorpayPaymentId": "pay_NXgZ48Xkla902L",
    "razorpaySignature": "49bf5a7e6b01f92e847c1b5a..."
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "orderStatus": "placed",
    "orderNumber": "#FASOO-894123",
    "message": "Payment verified and order confirmed successfully."
  }
  ```
- **Response (400 Bad Request - Signature Mismatch):**
  ```json
  {
    "error": "PAYMENT_VERIFICATION_FAILED",
    "message": "Invalid payment signature. Security audit alert triggered."
  }
  ```

---

### 6.2 Razorpay Webhook Receiver
Asynchronous server-to-server webhook endpoint for payment event reconciliation.

- **Method:** `POST`
- **Route:** `/api/payments/razorpay/webhook`
- **Headers:** `x-razorpay-signature: <HMAC_HEX>`
- **Handled Events:**
  - `payment.captured` $\rightarrow$ Transitions order to `placed`, notifies kitchen.
  - `payment.failed` $\rightarrow$ Transitions order to `payment_failed`.
  - `refund.processed` $\rightarrow$ Updates order to `refunded`.
- **Response (200 OK):**
  ```json
  {
    "status": "ok"
  }
  ```

---

## 7. Kitchen Order Management (KDS)

### 7.1 List Kitchen Orders
Fetches active orders for the authenticated kitchen tablet.

- **Method:** `GET`
- **Route:** `/api/kitchen/orders?status=placed,preparing`
- **Headers:** `Authorization: Bearer <STAFF_TOKEN>`
- **Response (200 OK):**
  ```json
  {
    "kitchenName": "Nori & Noodles - Bandra West",
    "orders": [
      {
        "id": "7f139d1b-7a61-460d-b1e8-782531a729fa",
        "orderNumber": "#FASOO-894123",
        "status": "placed",
        "createdAt": "2026-11-05T17:05:00Z",
        "cookingInstructions": "Make it less spicy, extra napkins please",
        "items": [
          {
            "name": "Signature Wok Tossed Asian Noodles",
            "quantity": 2,
            "options": ["Medium", "Crispy Chili Garlic Crunch"]
          }
        ]
      }
    ]
  }
  ```

---

### 7.2 Update Kitchen Order Status
Allows chefs to accept order and mark it ready for pickup.

- **Method:** `PATCH`
- **Route:** `/api/kitchen/orders/7f139d1b-7a61-460d-b1e8-782531a729fa/status`
- **Headers:** `Authorization: Bearer <STAFF_TOKEN>`
- **Request Body:**
  ```json
  {
    "status": "preparing",
    "estimatedPrepMinutes": 20
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "orderId": "7f139d1b-7a61-460d-b1e8-782531a729fa",
    "newStatus": "preparing"
  }
  ```

---

## 8. Delivery Partner System

### 8.1 Stream Driver Location Coordinates
Delivery partner app pushes GPS location every 5 seconds while an active order is in transit.

- **Method:** `POST`
- **Route:** `/api/delivery/location/update`
- **Headers:** `Authorization: Bearer <RIDER_TOKEN>`
- **Request Body:**
  ```json
  {
    "latitude": 19.0620,
    "longitude": 72.8310,
    "heading": 85.4,
    "speed": 28.5
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "broadcasted": true
  }
  ```

---

### 8.2 Complete Delivery with Customer OTP
Validates the 4-digit OTP provided by the customer at the doorstep.

- **Method:** `POST`
- **Route:** `/api/delivery/orders/7f139d1b-7a61-460d-b1e8-782531a729fa/complete`
- **Headers:** `Authorization: Bearer <RIDER_TOKEN>`
- **Request Body:**
  ```json
  {
    "deliveryOtp": "8341"
  }
  ```
- **Response (200 OK):**
  ```json
  {
    "success": true,
    "status": "delivered",
    "deliveredAt": "2026-11-05T17:32:15Z",
    "message": "Order delivered successfully."
  }
  ```

---

## 9. Real-Time WebSocket Channel Specification

Supabase Realtime provides live bidirectional communication over WebSockets (`wss://<SUPABASE_URL>/realtime/v1`).

### Channel 1: `order:<ORDER_ID>` (Customer Tracking)
- **Subscribed by:** Customer client on order confirmation/tracking screen.
- **Events Published:**
  - `status_changed`: `{ status: "preparing", eta: "20 mins" }`
  - `rider_assigned`: `{ riderName: "Vikram S.", phone: "+919800012345" }`
  - `rider_location`: `{ lat: 19.0620, lng: 72.8310 }`

### Channel 2: `kitchen:<RESTAURANT_ID>` (Kitchen Display)
- **Subscribed by:** Kitchen tablet terminal.
- **Events Published:**
  - `new_order`: Full order payload with audio alert trigger.
  - `order_cancelled`: Emergency cancellation notice.

### Channel 3: `riders:<CITY_ZONE>` (Delivery Broadcast)
- **Subscribed by:** Online delivery partners in Bandra West zone.
- **Events Published:**
  - `dispatch_broadcast`: `{ orderId: "...", pickupLocation: "...", earnings: 65 }`
