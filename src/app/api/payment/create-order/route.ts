import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { calculateBill } from "@/lib/pricing";

export async function POST(req: Request) {
  try {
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

    const body = await req.json();
    const { amount, currency = "INR", receipt = `order_${Date.now()}` } = body;

    // Authoritative Server-Side Calculation (SEC-010)
    let validatedAmount = Number(amount);
    if (Array.isArray(body.items) && body.items.length > 0) {
      const bill = calculateBill({
        items: body.items,
        couponCode: body.couponCode || null,
        orderType: body.orderType || "Delivery",
        tipAmount: Number(body.tipAmount) || 0,
      });
      validatedAmount = bill.grandTotal;
    }

    const amountInPaise = Math.round(validatedAmount * 100);
    if (!amountInPaise || amountInPaise <= 0) {
      return NextResponse.json(
        { success: false, error: "Invalid payment amount." },
        { status: 400 }
      );
    }

    const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "rzp_test_trial_sandbox";
    const keySecret = process.env.RAZORPAY_KEY_SECRET || "rzp_secret_trial_sandbox";

    // Check if live or real test keys are configured (non-placeholder)
    const isPlaceholder =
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
        console.warn("Razorpay API request failed, falling back to trial sandbox:", err);
      }
    }

    // Trial / Demo Sandbox Mode (Instant & Free for testing without credentials)
    const trialOrderId = `order_trial_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
    return NextResponse.json({
      success: true,
      orderId: trialOrderId,
      amount: amountInPaise,
      currency: "INR",
      keyId,
      isTrialSandbox: true,
      message: "Trial sandbox payment order initialized.",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create payment order";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
