import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(_req: Request) {
  try {
    const supabase = await createClient();
    const adminSupabase = createAdminClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: "Please sign in to view your referral rewards." },
        { status: 401 }
      );
    }

    if (!adminSupabase) {
      return NextResponse.json({ success: false, error: "Referral rewards are temporarily unavailable." }, { status: 503 });
    }
    const db = adminSupabase;

    // Deterministic user referral code (e.g. FASOO-1B4BFC)
    const codeSuffix = user.id.replace(/-/g, "").substring(0, 6).toUpperCase();
    const defaultReferralCode = `FASOO-${codeSuffix}`;

    // 1. Check or fetch user_referrals table if available
    let referralCode = defaultReferralCode;
    try {
      const { data: refProfile } = await db
        .from("user_referrals")
        .select("referral_code, total_invited, total_earned")
        .eq("user_id", user.id)
        .maybeSingle();

      if (refProfile?.referral_code) {
        referralCode = refProfile.referral_code;
      } else {
        // Try to insert/persist code
        try {
          await db.from("user_referrals").upsert({
            user_id: user.id,
            referral_code: defaultReferralCode,
            total_invited: 0,
            total_earned: 0,
          });
        } catch { }
      }
    } catch {
      // Table may not exist yet, fallback to defaultReferralCode
    }

    // 2. Ensure referral coupon exists in public.coupons table for smooth checkout
    try {
      await db.from("coupons").upsert({
        code: referralCode,
        title: "Friend Referral: ₹150 OFF",
        description: "Flat ₹150 OFF on first order above ₹450",
        discount_type: "flat",
        discount_value: 150,
        min_order_amount: 450,
        max_discount_amount: 150,
        usage_per_user: 1,
        is_active: true,
      }, { onConflict: "code" });
    } catch {
      // Ignore if coupons table constrained
    }

    // 3. Query PostgreSQL orders table directly for live referral tracking
    // Using admin db ensures cross-user visibility of friend orders regardless of RLS!
    let totalInvited = 0;
    let pendingFriends = 0;
    let totalEarned = 0;
    let vouchers: Array<{ id: string; code: string; discount_amount: number; min_order: number; is_used: boolean; created_at: string }> = [];
    let recentRedemptions: any[] = [];

    try {
      const { data: referredOrders } = await db
        .from("orders")
        .select("id, order_number, user_id, status, grand_total, created_at, delivery_stage")
        .ilike("applied_coupon_code", referralCode)
        .order("created_at", { ascending: false });

      if (referredOrders && referredOrders.length > 0) {
        // Only count genuine friend orders (not self-orders) and non-cancelled orders
        const validFriendOrders = referredOrders.filter(
          (o) => o.user_id !== user.id && o.status !== "cancelled"
        );

        totalInvited = validFriendOrders.length;
        // Pending: friend has ordered, but order is not yet delivered!
        const pendingOrders = validFriendOrders.filter((o) => o.status !== "delivered");
        // Delivered: order is completely delivered. ONLY delivered friend orders activate vouchers!
        const deliveredOrders = validFriendOrders.filter((o) => o.status === "delivered");

        pendingFriends = pendingOrders.length;
        totalEarned = deliveredOrders.length * 150;

        recentRedemptions = validFriendOrders.map((o) => ({
          id: o.id,
          order_number: o.order_number,
          status: o.status === "delivered" ? "rewarded" : "pending",
          created_at: o.created_at,
          reward_amount: 150,
        }));

        // Generate earned reward vouchers ONLY for delivered friend orders
        // Check if user has already redeemed any of them on their own orders
        const { data: userOwnOrders } = await db
          .from("orders")
          .select("applied_coupon_code")
          .eq("user_id", user.id);

        const usedCouponCodes = new Set(
          (userOwnOrders || [])
            .map((o) => o.applied_coupon_code?.toUpperCase())
            .filter(Boolean)
        );

        deliveredOrders.forEach((o) => {
          const cleanOrderNum = (o.order_number || o.id).replace(/[^a-zA-Z0-9]/g, "");
          const voucherCode = `REWARD-150-${cleanOrderNum.slice(-6)}`;
          const isUsed = usedCouponCodes.has(voucherCode.toUpperCase());

          // Only list unredeemed vouchers in active vouchers list
          if (!isUsed) {
            vouchers.push({
              id: o.id,
              code: voucherCode,
              discount_amount: 150,
              min_order: 450,
              is_used: false,
              created_at: o.created_at,
            });
          }
        });
      }
    } catch (orderQueryErr) {
      console.error("Orders referral lookup fallback:", orderQueryErr);
    }

    // 4. Also check user_reward_vouchers table if it exists
    try {
      const { data: dbVouchers } = await db
        .from("user_reward_vouchers")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_used", false)
        .order("created_at", { ascending: false });

      if (dbVouchers && dbVouchers.length > 0) {
        const existingCodes = new Set(vouchers.map((v) => v.code));
        dbVouchers.forEach((dbV) => {
          if (!existingCodes.has(dbV.code)) {
            vouchers.unshift(dbV);
          }
        });
      }
    } catch {
      // Table may not exist yet
    }

    const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
    let baseOrigin = "https://fasoofood.vercel.app";
    if (configuredSiteUrl) {
      try {
        const parsed = new URL(configuredSiteUrl);
        if (parsed.protocol === "https:") {
          baseOrigin = parsed.origin;
        }
      } catch {
        // Fall back to canonical production origin if env URL is malformed.
      }
    }
    const referralLink = `${baseOrigin}/?ref=${referralCode}`;

    return NextResponse.json({
      success: true,
      referralCode,
      referralLink,
      totalInvited,
      totalEarned,
      pendingFriends,
      vouchers,
      recentRedemptions,
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load referral data." },
      { status: 500 }
    );
  }
}
