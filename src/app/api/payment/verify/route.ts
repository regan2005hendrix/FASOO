import { NextResponse } from "next/server";
import crypto from "crypto";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Please sign in to verify payment." },
        { status: 401 }
      );
    }

    const body = await req.json();
    const {
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      isTrial = false,
    } = body;

    const keySecret = process.env.RAZORPAY_KEY_SECRET || "rzp_secret_trial_sandbox";

    // 1. If trial mode / sandbox
    if (isTrial || razorpayOrderId?.startsWith("order_trial_")) {
      return NextResponse.json({
        success: true,
        verified: true,
        isTrialSandbox: true,
        paymentId: razorpayPaymentId || `pay_trial_${Date.now()}`,
        message: "Payment successfully verified in trial sandbox mode.",
      });
    }

    // 2. Real cryptographic verification via HMAC-SHA256
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        { success: false, error: "Missing required payment parameters." },
        { status: 400 }
      );
    }

    const hmac = crypto.createHmac("sha256", keySecret);
    hmac.update(`${razorpayOrderId}|${razorpayPaymentId}`);
    const generatedSignature = hmac.digest("hex");

    const isAuthentic = crypto.timingSafeEqual(
      Buffer.from(generatedSignature),
      Buffer.from(razorpaySignature)
    );

    if (!isAuthentic) {
      return NextResponse.json(
        { success: false, error: "Payment verification failed: invalid signature." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      verified: true,
      paymentId: razorpayPaymentId,
      orderId: razorpayOrderId,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Payment verification error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
