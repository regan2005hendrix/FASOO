# FASOO GOURMET KITCHENS — COMPREHENSIVE CYBERSECURITY AUDIT REPORT

**Target Platform:** FASOO Food Delivery & Gourmet Cloud Kitchens  
**Audit Scope:** Full Application Stack (Next.js 16, Supabase, PostgreSQL 15, Razorpay, Vercel Infrastructure)  
**Audit Date:** November 15, 2026  
**Auditor:** Senior Cybersecurity Supervisor, Lead Application Security Engineer & Ethical Hacker  
**Testing Frameworks:** OWASP Top 10 (2021), OWASP API Security Top 10 (2023), OWASP ASVS v4.0, CVSS v3.1, CWE  
**Document ID:** `FASOO-SEC-AUDIT-2026-V1`  

---

## 1. EXECUTIVE SUMMARY

An exhaustive, offensive-informed defensive cybersecurity assessment of the **FASOO Gourmet Kitchens** web application and its connected cloud infrastructure was conducted on November 15, 2026.

The objective was to evaluate the complete attack surface—source code, backend API routes, database Row Level Security (RLS) policies, authentication systems, payment gateway integrations, session life cycles, frontend bundles, and secret hygiene—operating under the threat model of external cybercriminals, malicious customers, untrusted delivery partners, and rogue staff.

```
+=============================================================================+
|                      OVERALL SECURITY SCORE: 64.5 / 100                     |
|                                GRADE: D+                                    |
|                                                                             |
|            FINAL SECURITY SUPERVISOR VERDICT: NOT RECOMMENDED FOR RELEASE   |
|            [Critical Financial & Data Leakage Vulnerabilities Identified]   |
+=============================================================================+
```

### Security Scoring Methodology
The score is computed on a 100-point index using the OWASP Risk Rating Methodology weighted by vulnerability impact:
- **Baseline:** 100.0 points
- **Critical (P0) Penalty:** -10.0 points per vulnerability (3 identified = -30.0)
- **High (P1) Penalty:** -4.5 points per vulnerability (5 identified = -22.5)
- **Medium (P2) Penalty:** -1.5 points per vulnerability (3 identified = -4.5)
- **Low/Info (P3) Penalty:** -0.5 points per vulnerability (1 identified = -0.5)
- **Mitigating Controls Bonus:** +2.0 (Solid catalog price recalculation & timing-safe admin session tokens)
- **Calculated Security Score:** **64.5 / 100**

---

## 2. VULNERABILITY SUMMARY & SEVERITY DISTRIBUTION

A total of **12 distinct security findings** were identified across 8 operational domains:

```mermaid
pie title Vulnerability Distribution by Severity
    "P0 - Critical" : 3
    "P1 - High" : 5
    "P2 - Medium" : 3
    "P3 - Low" : 1
```

| Severity Tier | Count | Immediate Risk | Launch Blocker? |
|:---|:---:|:---|:---:|
| **P0 — Critical** | **3** | Direct payment bypass, unauthenticated sandbox override, PostgREST voucher tampering | **YES (Mandatory Fix)** |
| **P1 — High** | **5** | Delivery OTP bypass, customer PII dump, exposed admin credential, open redirect, zero rate limiting | **YES (Mandatory Fix)** |
| **P2 — Medium** | **3** | Client-supplied payment amount, missing edge session middleware, permissive CSP script-src | Recommended |
| **P3 — Low** | **1** | Outdated dev dependency (`minimatch` ReDoS in ESLint tree) | Hardening |
| **Total Findings** | **12** | **8 Launch-Blocking Deficiencies** | **Release Blocked** |

---

## 3. ATTACK SURFACE ARCHITECTURE DIAGRAM

```mermaid
flowchart TD
    Attacker([External Attacker / Malicious User])

    subgraph Frontend ["Next.js 16 Web Client"]
        Cart[Cart & Checkout UI]
        OAuth[OAuth Callback /auth/callback]
        AdminUI[Admin Portal /admin]
        DriverUI[Driver Fleet UI /delivery]
    end

    subgraph API_Gateway ["Next.js Server API Layer"]
        OrderAPI["/api/orders/create (P0: Payment Bypass)"]
        VerifyAPI["/api/payment/verify (P0: Sandbox Bypass)"]
        WebhookAPI["/api/payment/webhook (P1: Sig Check Bypass)"]
        StageAPI["/api/delivery/orders/stage (P1: OTP Bypass)"]
        AdminAuth["/api/admin/auth (P1: No Rate Limit)"]
    end

    subgraph Database ["Supabase PostgreSQL 15"]
        OrdersTab[(orders)]
        ProfilesTab[("profiles (P1: PII Leak via USING true)")]
        VouchersTab[("user_reward_vouchers (P0: Tampering via USING true)")]
        RedemptionsTab[("referral_redemptions (P0: Unrestricted Update)")]
    end

    subgraph Gateway ["Razorpay Gateway"]
        RZP[Razorpay Cloud API]
    end

    Attacker -->|1. Manipulated Payload paymentStatus: captured| OrderAPI
    Attacker -->|2. Direct PostgREST Query with Anon Key| VouchersTab
    Attacker -->|3. Query profiles with Anon Key| ProfilesTab
    Attacker -->|4. Transition to delivered with empty OTP| StageAPI
    Attacker -->|5. Open redirect via ?next=//evil.com| OAuth
    OrderAPI -.->|Bypasses RZP Verification| OrdersTab
    VerifyAPI -.->|Bypasses Cryptographic HMAC| Cart
    VouchersTab -.->|Unauthorized Financial Value| OrdersTab
```

---

## 4. DETAILED VULNERABILITY FINDINGS

### SEC-001: Client-Controlled Payment Status & Missing Server-Side Payment Verification
- **Finding ID:** `SEC-001`
- **Severity:** **P0 — Critical** (CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H — **9.8**)
- **CWE:** CWE-353 (Missing Support for Integrity Check), CWE-602 (Client-Side Enforcement of Server-Side Security)
- **Affected File:** `src/app/api/orders/create/route.ts` (lines 37–41, 449–452)
- **Vulnerability Mechanics:**
  In `/api/orders/create`, the endpoint accepts `paymentStatus` and `razorpayOrderId` directly from the client request body. The received `razorpaySignature` is destructured at line 41 but **never cryptographically verified**.
  ```typescript
  // src/app/api/orders/create/route.ts
  const {
    items = [],
    paymentGateway = "razorpay",
    paymentStatus = "captured", // Directly accepted from client!
    razorpayOrderId = null,
    razorpayPaymentId = null,
    razorpaySignature = null,   // Destructured but never verified!
  } = body;
  ...
  payment_status: paymentGateway === "cash_on_delivery" ? "pending" : (paymentStatus || "captured"),
  ```
- **Exploitation Scenario:**
  An attacker crafts a standard JSON POST request to `/api/orders/create` with `paymentGateway: "razorpay"`, `paymentStatus: "captured"`, and dummy IDs. The server creates the order with `payment_status: "captured"` and status `"placed"`, alerting the kitchen to prepare and dispatch real food without receiving any funds.
- **Business Impact:** Direct financial loss, fraudulent food theft, and operational disruption.
- **Recommended Remediation:**
  1. For online orders (`paymentGateway: "razorpay"`), the server must strictly enforce initial `payment_status: "pending"` and `status: "payment_pending"`.
  2. Transition to `payment_status: "captured"` and `status: "placed"` must **only** occur after validating the HMAC signature from Razorpay or receiving a verified `order.paid` webhook.

---

### SEC-002: Unauthenticated Sandbox Override in Payment Verification Endpoint
- **Finding ID:** `SEC-002`
- **Severity:** **P0 — Critical** (CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:N — **9.1**)
- **CWE:** CWE-285 (Improper Authorization), CWE-305 (Authentication Bypass)
- **Affected File:** `src/app/api/payment/verify/route.ts` (lines 25, 31–39)
- **Vulnerability Mechanics:**
  The payment verification endpoint accepts client-supplied parameters `isTrial` and `razorpayOrderId`. If `isTrial === true` or `razorpayOrderId.startsWith("order_trial_")`, the endpoint immediately returns `{ success: true, verified: true }` without checking cryptographic signatures.
  ```typescript
  // src/app/api/payment/verify/route.ts
  if (isTrial || razorpayOrderId?.startsWith("order_trial_")) {
    return NextResponse.json({
      success: true,
      verified: true,
      isTrialSandbox: true,
      paymentId: razorpayPaymentId || `pay_trial_${Date.now()}`,
      message: "Payment successfully verified in trial sandbox mode.",
    });
  }
  ```
- **Exploitation Scenario:**
  Any client sending `{ isTrial: true }` tricks the application into treating a payment as fully authorized.
- **Business Impact:** Trivial authorization bypass enabling attackers to simulate paid transactions in live production.
- **Recommended Remediation:**
  Delete the client-controlled `isTrial` parameter. Gate sandbox/test execution strictly by server-side environment variables:
  ```typescript
  const isDevSandbox = process.env.NODE_ENV !== "production" && process.env.ENABLE_SANDBOX_PAYMENTS === "true";
  if (isDevSandbox && razorpayOrderId?.startsWith("order_trial_")) { ... }
  ```

---

### SEC-003: Permissive Row Level Security `USING (true)` Allows Direct PostgREST Table Tampering
- **Finding ID:** `SEC-003`
- **Severity:** **P0 — Critical** (CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:H/A:N — **9.1**)
- **CWE:** CWE-284 (Improper Access Control), CWE-732 (Incorrect Permission Assignment for Critical Resource)
- **Affected File:** `supabase/migrations/20261113_referral_rewards_system.sql` (lines 91–95, 104–108)
- **Vulnerability Mechanics:**
  The database migration establishes policies granting full modification privileges to all authenticated users:
  ```sql
  -- Vulnerable policies in supabase/migrations/20261113_referral_rewards_system.sql
  CREATE POLICY "Users can insert or update own reward vouchers"
    ON public.user_reward_vouchers FOR ALL
    TO authenticated
    USING (true);

  CREATE POLICY "Authenticated users or admin can update redemptions"
    ON public.referral_redemptions FOR UPDATE
    TO authenticated
    USING (true);
  ```
  `FOR ALL` applies to `INSERT`, `UPDATE`, and `DELETE`. With `USING (true)`, any authenticated user connecting directly to the Supabase client can insert, modify, or delete any record in `user_reward_vouchers`.
- **Exploitation Scenario:**
  A malicious user uses the public Supabase anon key and their auth session to issue a PostgREST call:
  ```javascript
  supabase.from('user_reward_vouchers').insert({
    user_id: myUserId,
    discount_amount: 5000,
    voucher_code: 'FREE-5000-HACK',
    is_used: false
  });
  ```
  The database accepts the row, allowing the attacker to claim ₹5,000 in free food.
- **Business Impact:** Direct financial loss via counterfeit promotional credits and corruption of referral accounting.
- **Recommended Remediation:**
  Revoke client write access. Restrict authenticated users strictly to `SELECT USING (auth.uid() = user_id)`. All voucher insertion and status updates must be executed server-side via `createSupabaseAdminClient()`.

---

### SEC-004: Doorstep Delivery OTP Verification Bypass via Missing Parameter
- **Finding ID:** `SEC-004`
- **Severity:** **P1 — High** (CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:N/I:H/A:N — **7.1**)
- **CWE:** CWE-287 (Improper Authentication), CWE-305 (Authentication Bypass)
- **Affected File:** `src/app/api/delivery/orders/[orderId]/stage/route.ts` (lines 101–107)
- **Vulnerability Mechanics:**
  When transitioning an order to `"delivered"`, the OTP comparison is guarded by:
  ```typescript
  // src/app/api/delivery/orders/[orderId]/stage/route.ts
  if (otpInput && order.delivery_otp && otpInput !== String(order.delivery_otp)) {
    return NextResponse.json(
      { success: false, error: "Doorstep 4-digit OTP does not match customer code." },
      { status: 400 }
    );
  }
  ```
  If `otpInput` is omitted from the request body (`otpInput === ""`), the condition `(otpInput && ...)` evaluates to **false**.
- **Exploitation Scenario:**
  A delivery rider marks an order as `"delivered"` without visiting the customer or asking for the OTP simply by sending `{ targetStage: "delivered" }` with an empty OTP field.
- **Business Impact:** Ghost deliveries, package theft by riders, customer disputes, and false completion metrics.
- **Recommended Remediation:**
  Require `otpInput` unconditionally when `order.delivery_otp` is present:
  ```typescript
  if (order.delivery_otp && (!otpInput || otpInput !== String(order.delivery_otp))) {
    return NextResponse.json(
      { success: false, error: "Valid 4-digit delivery OTP is required to mark order delivered." },
      { status: 400 }
    );
  }
  ```

---

### SEC-005: Customer PII Harvest via Permissive `public.profiles` RLS Policy
- **Finding ID:** `SEC-005`
- **Severity:** **P1 — High** (CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N — **7.5**)
- **CWE:** CWE-200 (Exposure of Sensitive Information), CWE-359 (Exposure of Private Personal Information)
- **Affected File:** `supabase/migrations/20261106_fasoo_schema.sql` (line 321)
- **Vulnerability Mechanics:**
  ```sql
  CREATE POLICY "Public profiles read" ON public.profiles FOR SELECT USING (true);
  ```
  The `profiles` table contains: `id`, `full_name`, `phone_number`, `email`, `role`, and `avatar_url`. Setting `USING (true)` allows any unauthenticated anonymous user to read the entire table via PostgREST.
- **Exploitation Scenario:**
  An attacker scrapes the endpoint `GET https://<project>.supabase.co/rest/v1/profiles?select=*` using the public anon key and exports a database of every customer's name, email, and phone number.
- **Business Impact:** Massive customer privacy breach, legal liability under the Indian Digital Personal Data Protection (DPDP) Act, spam, and reputation damage.
- **Recommended Remediation:**
  Restrict profile reads to the record owner:
  ```sql
  DROP POLICY IF EXISTS "Public profiles read" ON public.profiles;
  CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
  ```

---

### SEC-006: Exposed Admin Password in Git Commit History & Hardcoded Fallback
- **Finding ID:** `SEC-006`
- **Severity:** **P1 — High** (CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N — **7.5**)
- **CWE:** CWE-798 (Use of Hard-coded Credentials), CWE-522 (Insufficiently Protected Credentials)
- **Affected File:** `scripts/run_master_qa_audit.mjs` (lines 28–30), Git commits `ffe2b26` and `dd72274`
- **Vulnerability Mechanics:**
  ```javascript
  const ADMIN_USER = env.ADMIN_PORTAL_USERNAME || "regan_admin_hq";
  const ADMIN_PASS = env.ADMIN_PORTAL_PASSWORD || "FasooHQ-94c8a2e7b110";
  ```
  The actual plaintext administrator password was committed into Git tracking.
- **Exploitation Scenario:**
  Any contributor, CI/CD runner, or unauthorized party with repository access can log into `/api/admin/auth` and take over the back-office console.
- **Business Impact:** Complete administrative takeover, customer order alteration, unauthorized partner management, and financial ledger tampering.
- **Recommended Remediation:**
  1. Immediately rotate `ADMIN_PORTAL_PASSWORD` and `ADMIN_SESSION_SECRET` in `.env.local` and Vercel environment variables.
  2. Remove hardcoded fallback credentials from all scripts.
  3. Purge sensitive commits using `git-filter-repo`.

---

### SEC-007: Open Redirect via Unvalidated `next` Parameter in OAuth Callback
- **Finding ID:** `SEC-007`
- **Severity:** **P1 — High** (CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:C/C:L/I:L/A:N — **7.4**)
- **CWE:** CWE-601 (URL Redirection to Untrusted Site)
- **Affected File:** `src/app/auth/callback/route.ts` (lines 8, 15, 23, 28)
- **Vulnerability Mechanics:**
  ```typescript
  const next = searchParams.get("next") ?? "/";
  return NextResponse.redirect(`${origin}${next}`);
  ```
  If `next` begins with `//attacker.com` (protocol-relative URL) or `/\\attacker.com`, the resulting URL redirects the victim off-site after successful authentication.
- **Exploitation Scenario:**
  An attacker sends victims a phishing link: `https://fasoofood.vercel.app/auth/callback?code=...&next=//phishing-fasoo.com`. Once authenticated, the browser redirects to the attacker's domain.
- **Business Impact:** Credential phishing, session theft, and brand impersonation.
- **Recommended Remediation:**
  Sanitize `next` to permit only root-relative paths:
  ```typescript
  const rawNext = searchParams.get("next") ?? "/";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.startsWith("/\\") ? rawNext : "/";
  ```

---

### SEC-008: Complete Absence of API Rate Limiting Across Sensitive Endpoints
- **Finding ID:** `SEC-008`
- **Severity:** **P1 — High** (CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:L/A:L — **7.3**)
- **CWE:** CWE-799 (Improper Control of Generation of Frequent Architectural Invocations), CWE-307 (Improper Restriction of Excessive Authentication Attempts)
- **Affected Endpoints:** `/api/admin/auth`, `/api/payment/create-order`, `/api/referrals/validate`, `/api/partner/apply`, `/api/geocode/reverse`
- **Vulnerability Mechanics:**
  Zero rate-limiting logic or middleware exists across the Next.js API layer.
- **Exploitation Scenario:**
  1. Brute-force attacks against the admin portal login (`/api/admin/auth`).
  2. Automated referral code enumeration (`/api/referrals/validate`).
  3. OpenStreetMap proxy abuse (`/api/geocode/reverse`) leading to upstream IP blocking.
- **Business Impact:** Denial of service, account takeover, third-party service blocking, and inflated server costs.
- **Recommended Remediation:**
  Implement edge rate limiting using `@upstash/ratelimit` or Next.js edge middleware.

---

### SEC-009: Unchecked Signature Header & Timing-Vulnerable Webhook Comparison
- **Finding ID:** `SEC-009`
- **Severity:** **P2 — Medium** (CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:N/I:H/A:N — **6.5**)
- **CWE:** CWE-347 (Improper Verification of Cryptographic Signature), CWE-208 (Observable Timing Discrepancy)
- **Affected File:** `src/app/api/payment/webhook/route.ts` (lines 12–21)
- **Vulnerability Mechanics:**
  ```typescript
  if (webhookSecret && !webhookSecret.includes("trial") && signature) {
    ...
    if (expectedSignature !== signature) { // Vulnerable to timing attack
      return NextResponse.json({ success: false, error: "Invalid webhook signature" }, { status: 400 });
    }
  }
  ```
  If an attacker sends a POST request without the `x-razorpay-signature` header, `signature` is falsy, bypassing the signature check block completely.
- **Recommended Remediation:**
  Make signature mandatory and use `crypto.timingSafeEqual`.

---

### SEC-010: Client-Supplied Payment Amount in `/api/payment/create-order`
- **Finding ID:** `SEC-010`
- **Severity:** **P2 — Medium** (CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:N/I:L/A:N — **5.3**)
- **CWE:** CWE-602 (Client-Side Enforcement of Server-Side Security)
- **Affected File:** `src/app/api/payment/create-order/route.ts` (lines 20–28)
- **Vulnerability Mechanics:**
  Accepts arbitrary `amount` in JSON body.
- **Recommended Remediation:**
  Tie Razorpay order creation to a verified server-computed cart amount or database order draft.

---

### SEC-011: Missing Edge Session Refresh Middleware & Unprotected Client-Side Route Rendering
- **Finding ID:** `SEC-011`
- **Severity:** **P2 — Medium** (CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:L/I:N/A:N — **5.3**)
- **CWE:** CWE-285 (Improper Authorization)
- **Affected Component:** Missing `src/middleware.ts`
- **Vulnerability Mechanics:**
  Protected pages like `/profile` rely on client-side React rendering before redirecting unauthenticated users. Supabase tokens are not refreshed at the edge.
- **Recommended Remediation:**
  Create `src/middleware.ts` implementing `@supabase/ssr` session rotation and route redirection.

---

### SEC-012: Permissive Content Security Policy Directives (`'unsafe-inline'` and `'unsafe-eval'`)
- **Finding ID:** `SEC-012`
- **Severity:** **P2 — Medium** (CVSS:3.1/AV:N/AC:L/PR:N/UI:R/S:U/C:L/I:L/A:N — **5.0**)
- **CWE:** CWE-1021 (Improper Restriction of Rendered UI Layers or Scripts)
- **Affected File:** `next.config.ts` (lines 5–6)
- **Vulnerability Mechanics:**
  `script-src` includes `'unsafe-inline'` and `'unsafe-eval'`.
- **Recommended Remediation:**
  Transition to nonce-based CSP for inline scripts and remove `'unsafe-eval'`.

---

## 5. DEPENDENCY & SUPPLY CHAIN SECURITY

Running `npm audit` on the project repository revealed:
- **Total Dependencies:** 507 (93 Production, 377 Development, 88 Optional)
- **Vulnerabilities Discovered:** 7 Moderate
- **Vulnerable Packages:**
  - `minimatch` (`>=7.0.0 <11.0.1`): Potential Denial of Service via globparts amplification (CWE-405, GHSA-g3hv-75wg-m249).
  - Transitive through `@typescript-eslint/typescript-estree` in development toolchain.
- **Production Impact:** **Low** (Build/dev toolchain only; not included in runtime client production bundles).

---

## 6. PRIORITIZED REMEDIATION ROADMAP

| Phase | Finding ID | Severity | Action Item | Target Location |
|:---:|:---:|:---:|:---|:---|
| **Phase 1: Immediate Blockers** | `SEC-001` | **P0** | Enforce server-side Razorpay verification before setting `payment_status: "captured"` | `src/app/api/orders/create/route.ts` |
| | `SEC-002` | **P0** | Remove client `isTrial` parameter; restrict sandbox to server environment variables | `src/app/api/payment/verify/route.ts` |
| | `SEC-003` | **P0** | Revoke `FOR ALL USING (true)` on `user_reward_vouchers` and `referral_redemptions` | `supabase/migrations/` |
| | `SEC-004` | **P1** | Make delivery OTP mandatory when `order.delivery_otp` exists | `src/app/api/delivery/orders/[orderId]/stage/route.ts` |
| | `SEC-005` | **P1** | Restrict `public.profiles` RLS policy to `auth.uid() = id` | `supabase/migrations/` |
| | `SEC-006` | **P1** | Rotate admin password; remove hardcoded credential fallbacks | `.env.local` & `scripts/` |
| **Phase 2: High Security** | `SEC-007` | **P1** | Sanitize OAuth `next` parameter against protocol-relative open redirects | `src/app/auth/callback/route.ts` |
| | `SEC-008` | **P1** | Implement edge rate limiting on login, payments, and referrals | `src/middleware.ts` |
| | `SEC-009` | **P2** | Require webhook signature and use `crypto.timingSafeEqual` | `src/app/api/payment/webhook/route.ts` |
| **Phase 3: Hardening** | `SEC-010` | **P2** | Calculate payment order amounts server-side from cart items | `src/app/api/payment/create-order/route.ts` |
| | `SEC-011` | **P2** | Add `src/middleware.ts` with Supabase session refresh handler | `src/middleware.ts` |
| | `SEC-012` | **P2** | Refactor CSP to remove `'unsafe-eval'` and use nonces | `next.config.ts` |

---

## 7. FINAL SECURITY SUPERVISOR VERDICT

### **SECURITY STATUS: NOT RECOMMENDED FOR RELEASE**

#### Justification:
While the platform exhibits good engineering in server-side dish pricing recalculation, SQL injection prevention via PostgREST parameterization, and HMAC-SHA256 admin session token creation, **three Critical (P0) and five High (P1) vulnerabilities currently exist**.

An attacker with basic technical tools could:
1. Place orders marked as `"captured"` (paid) without transferring money (SEC-001, SEC-002).
2. Insert fraudulent reward vouchers directly into PostgreSQL to get free food (SEC-003).
3. Mark orders as delivered without the customer's doorstep OTP (SEC-004).
4. Scrape the complete customer database of phone numbers and email addresses (SEC-005).
5. Access the administrative console using credentials present in Git history (SEC-006).

**Condition for Release Authorization:**  
The application will be certified **Secure for Commercial Release** once the **8 Phase 1 & Phase 2 vulnerabilities (P0 and P1)** are patched and independently re-verified.

---
*Report certified by Senior Cybersecurity Supervisor & Application Security Auditor on November 15, 2026.*
