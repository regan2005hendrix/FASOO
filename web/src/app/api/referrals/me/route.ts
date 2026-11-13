import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  try {
    const supabase = await createClient();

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

    // 1. Fetch or create referral profile
    let { data: referralProfile, error: profileError } = await supabase
      .from("user_referrals")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (!referralProfile) {
      // Generate clean unique code e.g. FASOO-A89F or user name snippet
      const namePart = (user.user_metadata?.full_name || "FASOO")
        .replace(/[^a-zA-Z]/g, "")
        .toUpperCase()
        .substring(0, 5) || "FASOO";
      const randomSuffix = Math.floor(1000 + Math.random() * 9000).toString();
      const newCode = `${namePart}${randomSuffix}`;

      const { data: created, error: insertError } = await supabase
        .from("user_referrals")
        .insert({
          user_id: user.id,
          referral_code: newCode,
          total_invited: 0,
          total_earned: 0,
        })
        .select()
        .single();

      if (!insertError && created) {
        referralProfile = created;
      } else {
        // Fallback default
        referralProfile = {
          user_id: user.id,
          referral_code: `FASOO-${user.id.substring(0, 6).toUpperCase()}`,
          total_invited: 0,
          total_earned: 0,
        };
      }
    }

    // 2. Fetch Active Reward Vouchers
    const { data: vouchers } = await supabase
      .from("user_reward_vouchers")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_used", false)
      .order("created_at", { ascending: false });

    // 3. Fetch Recent Redemptions
    const { data: redemptions } = await supabase
      .from("referral_redemptions")
      .select("*")
      .eq("referrer_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "fasoofood-git-testing-loan-readiness.vercel.app";
    const proto = req.headers.get("x-forwarded-proto") || "https";
    const referralLink = `${proto}://${host}/?ref=${referralProfile.referral_code}`;

    return NextResponse.json({
      success: true,
      referralCode: referralProfile.referral_code,
      referralLink,
      totalInvited: referralProfile.total_invited || (redemptions?.filter(r => r.status === "rewarded").length || 0),
      totalEarned: referralProfile.total_earned || ((referralProfile.total_invited || 0) * 150),
      pendingFriends: redemptions?.filter(r => r.status === "pending").length || 0,
      vouchers: vouchers || [],
      recentRedemptions: redemptions || [],
    });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || "Failed to load referral data." },
      { status: 500 }
    );
  }
}
