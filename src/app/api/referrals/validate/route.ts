import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const body = await req.json();
    const { code, itemTotal = 0 } = body;

    if (!code || typeof code !== "string" || !code.trim()) {
      return NextResponse.json(
        { success: false, valid: false, error: "Please enter a referral code." },
        { status: 400 }
      );
    }

    const cleanCode = code.trim().toUpperCase();

    // 1. Check if it's a personalized reward voucher (REWARD-150-*)
    if (cleanCode.startsWith("REWARD-150-")) {
      if (!user) {
        return NextResponse.json(
          { success: false, valid: false, error: "Please sign in to redeem your earned referral reward voucher." },
          { status: 401 }
        );
      }

      const { data: voucher } = await supabase
        .from("user_reward_vouchers")
        .select("*")
        .eq("user_id", user.id)
        .eq("code", cleanCode)
        .maybeSingle();

      if (!voucher) {
        return NextResponse.json(
          { success: false, valid: false, error: `Reward voucher "${cleanCode}" is invalid or does not belong to your account.` },
          { status: 400 }
        );
      }

      if (voucher.is_used) {
        return NextResponse.json(
          { success: false, valid: false, error: `Reward voucher "${cleanCode}" has already been redeemed.` },
          { status: 400 }
        );
      }

      if (itemTotal < (voucher.min_order || 450)) {
        return NextResponse.json(
          {
            success: false,
            valid: false,
            error: `Reward voucher "${cleanCode}" requires a minimum order of ₹${voucher.min_order || 450}. Add ₹${(voucher.min_order || 450) - itemTotal} more to apply!`,
          },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        valid: true,
        code: cleanCode,
        discount: voucher.discount_amount || 150,
        minOrder: voucher.min_order || 450,
        type: "reward_voucher",
        message: `🎉 Reward voucher applied! ₹${voucher.discount_amount || 150} discount unlocked.`,
      });
    }

    // 2. Otherwise validate standard friend referral code
    const { data: referral } = await supabase
      .from("user_referrals")
      .select("id, user_id, referral_code")
      .ilike("referral_code", cleanCode)
      .maybeSingle();

    if (!referral) {
      return NextResponse.json(
        { success: false, valid: false, error: `Referral code "${cleanCode}" is not recognized.` },
        { status: 400 }
      );
    }

    // Prevent self-referral
    if (user && referral.user_id === user.id) {
      return NextResponse.json(
        { success: false, valid: false, error: "You cannot use your own referral code. Share it with friends to earn ₹150 vouchers!" },
        { status: 400 }
      );
    }

    // Check if referee user has already redeemed any referral code in the past
    if (user) {
      const { data: existingRedemptions } = await supabase
        .from("referral_redemptions")
        .select("id, status")
        .eq("referee_id", user.id)
        .limit(1);

      if (existingRedemptions && existingRedemptions.length > 0) {
        return NextResponse.json(
          { success: false, valid: false, error: "Referral coupons are only valid on your first order with FASOO." },
          { status: 400 }
        );
      }
    }

    // Check minimum order value (₹450)
    if (itemTotal < 450) {
      return NextResponse.json(
        {
          success: false,
          valid: false,
          error: `Referral coupon "${cleanCode}" requires a minimum order of ₹450. Add ₹${450 - itemTotal} more to unlock ₹150 OFF!`,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      valid: true,
      code: cleanCode,
      discount: 150,
      minOrder: 450,
      type: "referral_code",
      referrerId: referral.user_id,
      message: "🎉 Referral code applied! ₹150 discount unlocked on your first gourmet order.",
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, valid: false, error: err?.message || "Failed to validate referral code." },
      { status: 500 }
    );
  }
}
