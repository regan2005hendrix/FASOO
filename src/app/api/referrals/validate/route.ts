import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { enforceRateLimit, rejectCrossOrigin, requestIp } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const crossOriginError = rejectCrossOrigin(req);
    if (crossOriginError) return crossOriginError;

    const rateLimitError = await enforceRateLimit("referral-validate", requestIp(req), 20, 300);
    if (rateLimitError) return rateLimitError;

    const supabase = await createClient();
    const adminSupabase = createAdminClient();
    const db = adminSupabase || supabase;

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

    // 1. Check if it's an earned personal reward voucher (REWARD-150-*)
    if (cleanCode.startsWith("REWARD-150-")) {
      if (!user) {
        return NextResponse.json(
          { success: false, valid: false, error: "Please sign in to redeem your earned referral reward voucher." },
          { status: 401 }
        );
      }

      // Check if user has already redeemed this voucher on an existing order
      const { data: previousUsage } = await db
        .from("orders")
        .select("id, order_number")
        .eq("user_id", user.id)
        .ilike("applied_coupon_code", cleanCode)
        .limit(1);

      if (previousUsage && previousUsage.length > 0) {
        return NextResponse.json(
          { success: false, valid: false, error: `Reward voucher "${cleanCode}" has already been redeemed.` },
          { status: 400 }
        );
      }

      // Verify voucher belongs to this user
      let isVoucherValid = false;
      try {
        const { data: dbVoucher } = await db
          .from("user_reward_vouchers")
          .select("id, is_used")
          .eq("code", cleanCode)
          .eq("user_id", user.id)
          .maybeSingle();

        if (dbVoucher) {
          if (dbVoucher.is_used) {
            return NextResponse.json(
              { success: false, valid: false, error: `Reward voucher "${cleanCode}" has already been redeemed.` },
              { status: 400 }
            );
          }
          isVoucherValid = true;
        }
      } catch { }

      if (!isVoucherValid) {
        let userReferralCode = `FASOO-${user.id.replace(/-/g, "").substring(0, 6).toUpperCase()}`;
        try {
          const { data: refRow } = await db
            .from("user_referrals")
            .select("referral_code")
            .eq("user_id", user.id)
            .maybeSingle();
          if (refRow?.referral_code) {
            userReferralCode = refRow.referral_code;
          }
        } catch { }

        // Look for DELIVERED friend orders that used this user's referral code
        const { data: referredOrders } = await db
          .from("orders")
          .select("id, order_number, user_id, status")
          .ilike("applied_coupon_code", userReferralCode)
          .eq("status", "delivered");

        const validFriendOrders = (referredOrders || []).filter(
          (o) => o.user_id !== user.id
        );

        const snippet = cleanCode.replace("REWARD-150-", "");
        const matchingOrder = validFriendOrders.find((o) => {
          const cleanNum = (o.order_number || o.id).replace(/[^a-zA-Z0-9]/g, "");
          return cleanNum.toUpperCase().endsWith(snippet.toUpperCase()) || cleanNum.toUpperCase().includes(snippet.toUpperCase());
        });

        if (matchingOrder) {
          isVoucherValid = true;
        }
      }

      if (!isVoucherValid) {
        return NextResponse.json(
          { success: false, valid: false, error: `Reward voucher "${cleanCode}" is only activated after a referred friend completes their order and it is delivered.` },
          { status: 400 }
        );
      }

      if (itemTotal < 450) {
        return NextResponse.json(
          {
            success: false,
            valid: false,
            error: `Reward voucher "${cleanCode}" requires a minimum order of ₹450. Add ₹${450 - itemTotal} more to apply!`,
          },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        valid: true,
        code: cleanCode,
        discount: 150,
        discountAmount: 150,
        discount_amount: 150,
        minOrder: 450,
        min_order: 450,
        type: "reward_voucher",
        message: `Reward voucher applied! ₹150 discount unlocked.`,
      });
    }

    // 2. Validate friend referral code (e.g. FASOO-1B4BFC, etc.)
    // Strict regex format validation: Must match standard referral pattern (reject SQLi / arbitrary strings)
    const isStrictReferralPattern =
      /^FASOO-[A-Z0-9]{4,10}$/.test(cleanCode) ||
      /^REF-[A-Z0-9]{4,10}$/.test(cleanCode) ||
      /^FASOO[A-Z0-9]{4,10}$/.test(cleanCode);

    if (!isStrictReferralPattern) {
      return NextResponse.json(
        { success: false, valid: false, error: `Referral code "${cleanCode}" is invalid or malformed.` },
        { status: 400 }
      );
    }

    // Database Verification: Verify every submitted code against an issued database record in user_referrals or coupons
    let referrerUserId: string | null = null;
    try {
      const { data: refRecord } = await db
        .from("user_referrals")
        .select("user_id, referral_code")
        .ilike("referral_code", cleanCode)
        .maybeSingle();

      if (refRecord?.user_id) {
        referrerUserId = refRecord.user_id;
      }
    } catch { }

    if (!referrerUserId) {
      try {
        const { data: couponRecord } = await db
          .from("coupons")
          .select("code")
          .ilike("code", cleanCode)
          .maybeSingle();
        if (couponRecord?.code) {
          referrerUserId = "system_coupon";
        }
      } catch { }
    }

    if (!referrerUserId && user) {
      try {
        const codeSuffix = cleanCode.replace(/^FASOO-?/, "").toUpperCase();
        if (/^[0-9A-F]{4,8}$/i.test(codeSuffix)) {
          const { data: profiles } = await db
            .from("profiles")
            .select("id")
            .limit(500);
          const matching = profiles?.find((p: any) =>
            p.id.replace(/-/g, "").substring(0, 6).toUpperCase() === codeSuffix
          );
          if (matching) {
            referrerUserId = matching.id;
          }
        }
      } catch { }
    }

    // If code does NOT exist in user_referrals or database records, cleanly reject
    if (!referrerUserId) {
      return NextResponse.json(
        {
          success: false,
          valid: false,
          error: `Referral code "${cleanCode}" is invalid or does not exist.`,
        },
        { status: 400 }
      );
    }

    // Prevent self-referral: Check if referee's own user ID matches the referral code suffix
    if (user) {
      const userSuffix = user.id.replace(/-/g, "").substring(0, 6).toUpperCase();
      const codeSuffix = cleanCode.replace(/^FASOO-?/, "").toUpperCase();

      if (
        referrerUserId === user.id ||
        userSuffix === codeSuffix ||
        cleanCode.includes(userSuffix)
      ) {
        return NextResponse.json(
          {
            success: false,
            valid: false,
            error: "You cannot use your own referral code. Share it with friends to earn ₹150 vouchers!",
          },
          { status: 400 }
        );
      }

      // Check if referee is a NEW user (first order only)
      // Check Postgres orders table for any prior non-cancelled orders
      const { count: priorOrderCount } = await db
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .neq("status", "cancelled");

      if (priorOrderCount && priorOrderCount > 0) {
        return NextResponse.json(
          {
            success: false,
            valid: false,
            error: "Referral discount is only valid for new users on their first order with FASOO.",
          },
          { status: 400 }
        );
      }
    }

    // Check minimum order requirement (₹450 threshold)
    if (itemTotal < 450) {
      return NextResponse.json(
        {
          success: false,
          valid: false,
          error: `Referral code "${cleanCode}" requires a minimum order of ₹450. Add ₹${450 - itemTotal} more to apply!`,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      valid: true,
      code: cleanCode,
      discount: 150,
      discountAmount: 150,
      discount_amount: 150,
      minOrder: 450,
      min_order: 450,
      type: "referral_code",
      message: `Referral code applied! ₹150 OFF your first order.`,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, valid: false, error: err?.message || "Failed to validate referral code." },
      { status: 500 }
    );
  }
}
