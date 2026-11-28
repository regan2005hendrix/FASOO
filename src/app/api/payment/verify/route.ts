import { NextResponse } from "next/server";
import crypto from "crypto";
import { createClient } from "@/lib/supabase/server";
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
        { success: false, error: "Please sign in to verify payment." },
        { status: 401 }
      );
    }

    const limited = await enforceRateLimit("payment-verify", user.id, 20, 300);
    if (limited) return limited;

    const body = await req.json();
    const {
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    } = body;

    // Cryptographic verification via HMAC-SHA256 (SEC-002)
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        { success: false, error: "Missing required payment verification parameters." },
        { status: 400 }
      );
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json(
        { success: false, error: "Server payment configuration error: secret missing." },
        { status: 500 }
      );
    }

    const hmac = crypto.createHmac("sha256", keySecret);
    hmac.update(`${razorpayOrderId}|${razorpayPaymentId}`);
    const generatedSignature = hmac.digest("hex");

    const isAuthentic =
      generatedSignature.length === razorpaySignature.length &&
      crypto.timingSafeEqual(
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
