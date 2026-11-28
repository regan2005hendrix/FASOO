import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveAndCalculateServerBill } from "@/lib/serverPricing";
import { enforceRateLimit, rejectCrossOrigin } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const crossOriginErr = rejectCrossOrigin(req);
    if (crossOriginErr) return crossOriginErr;

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Please sign in to initiate payment." },
        { status: 401 }
      );
    }

    const limited = await enforceRateLimit("payment-create-order", user.id, 15, 300);
    if (limited) return limited;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, error: "Invalid payment request." }, { status: 400 });
    }

    const { currency = "INR", receipt = `order_${Date.now()}` } = body;
    const db = createAdminClient() || supabase;

    // Authoritative Server-Side Catalog & Bill Calculation (SEC-010)
    const serverBill = await resolveAndCalculateServerBill(db, {
      items: body.items,
      couponCode: typeof body.couponCode === "string" ? body.couponCode : null,
      orderType: typeof body.orderType === "string" ? body.orderType : "Delivery",
      tipAmount: body.tipAmount || 0,
    });

    if (!serverBill.ok) {
      return NextResponse.json(
        { success: false, error: serverBill.error },
        { status: serverBill.status }
      );
    }

    const validatedAmount = serverBill.pricing.grandTotal;
    const amountInPaise = Math.round(validatedAmount * 100);
    if (!amountInPaise || amountInPaise <= 0) {
      return NextResponse.json(
        { success: false, error: "Invalid payment amount." },
        { status: 400 }
      );
    }

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
    const keySecret = process.env.RAZORPAY_KEY_SECRET || "";

    const isPlaceholder =
      !keyId ||
      !keySecret ||
      keyId.includes("sandbox") ||
      keyId.includes("placeholder") ||
      keySecret.includes("sandbox") ||
      keySecret.includes("placeholder");

    if (!isPlaceholder) {
      try {
        const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
        const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Basic ${authHeader}`,
          },
          body: JSON.stringify({
            amount: amountInPaise,
            currency,
            receipt,
            notes: {
              userId: user.id,
              userEmail: user.email || "",
            },
          }),
        });

        if (rzpRes.ok) {
          const rzpData = await rzpRes.json();
          return NextResponse.json({
            success: true,
            orderId: rzpData.id,
            amount: rzpData.amount,
            currency: rzpData.currency,
            keyId,
            isTrialSandbox: false,
          });
        }
      } catch (err) {
        console.warn("Razorpay API request failed:", err);
      }
    }

    if (process.env.VERCEL_ENV === "production") {
      return NextResponse.json(
        { success: false, error: "Online payment gateway is temporarily unavailable. Please use Cash on Delivery." },
        { status: 503 }
      );
    }

    // Local/Preview Dev Sandbox fallback only when Razorpay credentials are unset outside production
    const trialOrderId = `order_trial_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    return NextResponse.json({
      success: true,
      orderId: trialOrderId,
      amount: amountInPaise,
      currency: "INR",
      keyId: keyId || "rzp_test_sandbox",
      isTrialSandbox: true,
      message: "Trial sandbox payment order initialized.",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create payment order";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
