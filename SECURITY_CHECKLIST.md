# FASOO — Production Backend Security & Compliance Checklist

**Classification:** Confidentially Critical  
**Target Environment:** Vercel Fluid Compute Edge & Supabase AWS Mumbai (`ap-south-1`)  
**Standard:** OWASP Top 10 API Security Risks (2023) & Indian Digital Personal Data Protection (DPDP) Act  

---

## 1. Secrets Management & Environment Isolation

### 1.1 Strict Key Segregation Matrix
Never prefix private secrets with `NEXT_PUBLIC_`. Any variable starting with `NEXT_PUBLIC_` is bundled into browser JavaScript and visible to anyone inspecting the client source code.

| Environment Variable | Target Scope | Permitted in Browser? | Purpose |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public / Edge | **YES** | Supabase project endpoint for public reads. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public / Edge | **YES** | Anon JWT key for public client (restricted by RLS). |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-Only | **STRICTLY NO** | Super-admin key that bypasses RLS. Must only be loaded in server routes. |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public / Client | **YES** | Public merchant ID for Razorpay Standard Checkout modal. |
| `RAZORPAY_KEY_SECRET` | Server-Only | **STRICTLY NO** | Secret key used to generate and verify HMAC-SHA256 signatures. |
| `RAZORPAY_WEBHOOK_SECRET` | Server-Only | **STRICTLY NO** | Secret key for validating incoming webhook signatures. |
| `UPSTASH_REDIS_REST_URL` | Server-Only | **STRICTLY NO** | Redis endpoint for rate-limiting. |
| `UPSTASH_REDIS_REST_TOKEN` | Server-Only | **STRICTLY NO** | Redis token for rate-limiting. |

---

## 2. Preventing Price Tampering & Cart Injections

### 2.1 The Threat
In frontend-only implementations, malicious users can edit `localStorage` or send manipulated POST payloads (e.g., changing a ₹380 pizza to ₹1 or modifying quantity from 1 to 1,118).

### 2.2 Defensive Architecture
- **Rule 1: Never Trust Client Pricing:** The client only submits `{ menuItemId, quantity, selectedOptionIds }`. The server fetches the true price from the `menu_items` and `customization_options` database tables.
- **Rule 2: Server-Side Math Verification:** All calculations for discounts, delivery fee, GST taxes, and tip are computed on the server.
- **Rule 3: Quantity Capping:** Every item addition is validated against `quantity <= 10` and `quantity > 0` using Zod:
  ```typescript
  const CartItemSchema = z.object({
    menuItemId: z.string().uuid(),
    quantity: z.number().int().min(1).max(10),
    selectedOptionIds: z.array(z.string().uuid()).max(10)
  });
  ```
- **Rule 4: Maximum Tip Restriction:** The server rejects any tip greater than ₹1,000.

---

## 3. Payment Integrity & Webhook Security

### 3.1 HMAC-SHA256 Signature Verification
Payment confirmation is only accepted when verified via cryptographic hash matching:
```typescript
import crypto from "crypto";

export function verifyRazorpaySignature({
  orderId,
  paymentId,
  signature,
  secret
}: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret: string;
}): boolean {
  const generatedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  // Prevent timing attacks using timingSafeEqual
  return crypto.timingSafeEqual(
    Buffer.from(generatedSignature, "utf-8"),
    Buffer.from(signature, "utf-8")
  );
}
```

### 3.2 Webhook Replay & Idempotency Protection
- In Next.js App Router, webhooks must read the **raw request body buffer** before JSON parsing to calculate the exact HMAC digest.
- Every processed payment event is tracked in the `payments` table with a `UNIQUE(razorpay_payment_id)` constraint. Duplicate webhook events are acknowledged with `200 OK` but discarded without duplicate order updates or double kitchen dispatches.

---

## 4. Database Row Level Security (RLS) Rules

1. **Mandatory RLS:** Every single table in the `public` schema must execute `ALTER TABLE <table> ENABLE ROW LEVEL SECURITY;`.
2. **Deny by Default:** Tables without an explicit matching policy reject all queries.
3. **Role Checks:** Restrict all admin actions to tokens where `auth.jwt() ->> 'role' = 'admin'`.
4. **Data Isolation:**
   - A customer cannot query another customer's orders or saved addresses.
   - A restaurant kitchen can only view orders whose `restaurant_id` matches their authorized kitchen ID.
   - A delivery partner can only view customer delivery details for orders currently assigned to them.

---

## 5. Authentication, Sessions & Rate Limiting

### 5.1 Phone OTP Rate Limiting
To prevent SMS flooding attacks and high carrier charges, the `/api/auth/otp/send` route must enforce strict rate limits via Upstash Redis:
- Max 3 OTP requests per phone number per 10 minutes.
- Max 10 OTP verification attempts per IP per 10 minutes.
- OTP valid for maximum 5 minutes (300 seconds).

### 5.2 Session Integrity
- Supabase Auth tokens stored in secure, HttpOnly, SameSite=Lax cookies to mitigate XSS-based token theft.
- Cross-Site Request Forgery (CSRF) protection enabled for state-changing POST/PATCH/DELETE endpoints.

---

## 6. Input Validation & Injection Prevention

- **SQL Injection:** 100% prevented by using Supabase PostgREST parameterization and Prisma / Kysely prepared statements. Raw SQL string concatenation is strictly prohibited.
- **Payload Validation:** All API Route Handlers must validate inputs using strict Zod schemas before running business logic. Unknown payload fields are stripped.

---

## 7. Customer PII Protection & Regulatory Compliance

### 7.1 Indian Digital Personal Data Protection (DPDP) Act Compliance
- **Customer Phone Number Masking:** Delivery partners never see the customer's real phone number in plain text. A virtual call forwarding proxy or in-app calling service is used.
- **Delivery Instructions:** Special instructions and addresses are purged from active driver app views 2 hours after delivery completion.
- **Right to Erasure:** Customer account deletion permanently purges personal addresses and phone records while anonymizing past financial transactions for GST audit records.
- **FSSAI Food Safety Compliance:** Every restaurant card and order invoice displays the verified 14-digit FSSAI license number.
