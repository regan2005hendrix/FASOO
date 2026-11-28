import { NextResponse } from "next/server";
import crypto from "crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveAndCalculateServerBill } from "@/lib/serverPricing";
import { enforceRateLimit, rejectCrossOrigin } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const crossOriginErr = rejectCrossOrigin(req);
    if (crossOriginErr) return crossOriginErr;

    const supabase = await createClient();
    const adminSupabase = createAdminClient();

    // 1. Authenticate user
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        {
          success: false,
          error: "Please sign in to place your gourmet food order.",
        },
        { status: 401 }
      );
    }

    // Only the server can write priced orders and rewards; browser writes are revoked.
    if (!adminSupabase) {
      return NextResponse.json({ success: false, error: "Ordering is temporarily unavailable." }, { status: 503 });
    }
    const db = adminSupabase;

    const limited = await enforceRateLimit("order-create", user.id, 10, 60);
    if (limited) return limited;

    // 2. Parse request body
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, error: "Invalid order request payload." }, { status: 400 });
    }

    const {
      items = [],
      orderType = "Delivery",
      couponCode = null,
      tipAmount = 0,
      deliveryAddress = null,
      cookingInstructions = null,
      paymentGateway = "razorpay",
      paymentStatus = "captured",
      razorpayOrderId = null,
      razorpayPaymentId = null,
      razorpaySignature = null,
    } = body;

    // 2a. Resolve Authoritative Catalog Prices & Validate Quantities BEFORE voucher/coupon checks
    const serverBill = await resolveAndCalculateServerBill(db, {
      items,
      couponCode: typeof couponCode === "string" ? couponCode : null,
      orderType: typeof orderType === "string" ? orderType : "Delivery",
      tipAmount,
    });
    if (!serverBill.ok) {
      return NextResponse.json({ success: false, error: serverBill.error }, { status: serverBill.status });
    }

    const { verifiedOrderItems, pricing } = serverBill;
    const rawItemTotal = pricing.itemTotal;
    let matchedReferral: { id: string; user_id: string; referral_code: string } | null = null;
    let matchedRewardVoucher: { id: string; user_id: string; code: string; is_used: boolean; fromDbTable: boolean } | null = null;

    if (couponCode && typeof couponCode === "string" && couponCode.trim()) {
      const cleanCoupon = couponCode.trim().toUpperCase();

      // Check if it's an earned personal reward voucher (REWARD-150-*)
      if (cleanCoupon.startsWith("REWARD-150-")) {
        // 1. Check if user already used this reward voucher on a past order
        const { data: previousUsage } = await db
          .from("orders")
          .select("id, order_number")
          .eq("user_id", user.id)
          .ilike("applied_coupon_code", cleanCoupon)
          .limit(1);

        if (previousUsage && previousUsage.length > 0) {
          return NextResponse.json(
            { success: false, error: `Reward voucher "${cleanCoupon}" has already been redeemed.` },
            { status: 400 }
          );
        }

        // 2. Check user_reward_vouchers table if it exists
        let isVoucherValid = false;
        let voucherId = cleanCoupon;
        let voucherFromDbTable = false;
        try {
          const { data: voucher } = await db
            .from("user_reward_vouchers")
            .select("id, user_id, code, is_used")
            .eq("code", cleanCoupon)
            .eq("user_id", user.id)
            .maybeSingle();

          if (voucher) {
            if (voucher.is_used) {
              return NextResponse.json(
                { success: false, error: `Reward voucher "${cleanCoupon}" has already been redeemed.` },
                { status: 400 }
              );
            }
            isVoucherValid = true;
            voucherId = voucher.id;
            voucherFromDbTable = true;
          }
        } catch {
          // Table may not exist yet
        }

        // 3. Fallback: Verify via orders table where a friend used user's referral code and it was delivered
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

          // Look for delivered orders where applied_coupon_code matches user's referral code
          const { data: referredOrders } = await db
            .from("orders")
            .select("id, order_number, user_id, status")
            .ilike("applied_coupon_code", userReferralCode)
            .eq("status", "delivered");

          const validFriendOrders = (referredOrders || []).filter(
            (o) => o.user_id !== user.id
          );

          const snippet = cleanCoupon.replace("REWARD-150-", "");
          const matchingOrder = validFriendOrders.find((o) => {
            const cleanNum = (o.order_number || o.id).replace(/[^a-zA-Z0-9]/g, "");
            return cleanNum.toUpperCase().endsWith(snippet.toUpperCase());
          });

          if (matchingOrder) {
            isVoucherValid = true;
            voucherId = matchingOrder.id;
          }
        }

        if (!isVoucherValid) {
          return NextResponse.json(
            { success: false, error: `Reward voucher "${cleanCoupon}" is not recognized or does not belong to your account.` },
            { status: 400 }
          );
        }

        if (rawItemTotal < 450) {
          return NextResponse.json(
            { success: false, error: `Reward voucher "${cleanCoupon}" requires a minimum order of ₹450.` },
            { status: 400 }
          );
        }

        matchedRewardVoucher = {
          id: voucherId,
          user_id: user.id,
          code: cleanCoupon,
          is_used: false,
          fromDbTable: voucherFromDbTable,
        };
      } else if (
        cleanCoupon.startsWith("FASOO-") ||
        cleanCoupon.startsWith("REF-") ||
        cleanCoupon.startsWith("FASOO")
      ) {
        // Strict format check for referral codes
        const isStrictReferralPattern =
          /^FASOO-[A-Z0-9]{4,10}$/.test(cleanCoupon) ||
          /^REF-[A-Z0-9]{4,10}$/.test(cleanCoupon) ||
          /^FASOO[A-Z0-9]{4,10}$/.test(cleanCoupon);

        if (!isStrictReferralPattern) {
          return NextResponse.json(
            { success: false, error: `Referral code "${cleanCoupon}" is invalid or malformed.` },
            { status: 400 }
          );
        }

        // Friend referral code validation
        const userSuffix = user.id.replace(/-/g, "").substring(0, 6).toUpperCase();
        const codeSuffix = cleanCoupon.replace(/^FASOO-?/, "").toUpperCase();

        if (userSuffix === codeSuffix || cleanCoupon.includes(userSuffix)) {
          return NextResponse.json(
            { success: false, error: "You cannot redeem your own referral code. Share it with friends to earn ₹150 vouchers!" },
            { status: 400 }
          );
        }

        // Enforce: New users only (first order)
        const { count: priorOrderCount } = await db
          .from("orders")
          .select("id", { count: "exact", head: true })
          .eq("user_id", user.id)
          .neq("status", "cancelled");

        if (priorOrderCount && priorOrderCount > 0) {
          return NextResponse.json(
            { success: false, error: "Referral discount is only valid for new users on their first order with FASOO." },
            { status: 400 }
          );
        }

        let refRecord: any = null;
        try {
          const { data } = await db
            .from("user_referrals")
            .select("id, user_id, referral_code")
            .ilike("referral_code", cleanCoupon)
            .maybeSingle();
          refRecord = data;
        } catch { }

        if (!refRecord) {
          try {
            const { data: couponRecord } = await db
              .from("coupons")
              .select("code")
              .ilike("code", cleanCoupon)
              .maybeSingle();
            if (couponRecord?.code) {
              refRecord = { id: cleanCoupon, user_id: "system_coupon", referral_code: cleanCoupon };
            }
          } catch { }
        }

        if (!refRecord) {
          try {
            if (/^[0-9A-F]{4,8}$/i.test(codeSuffix)) {
              const { data: profiles } = await db
                .from("profiles")
                .select("id")
                .limit(500);
              const matching = profiles?.find((p: any) =>
                p.id.replace(/-/g, "").substring(0, 6).toUpperCase() === codeSuffix
              );
              if (matching) {
                refRecord = { id: cleanCoupon, user_id: matching.id, referral_code: cleanCoupon };
              }
            }
          } catch { }
        }

        if (!refRecord) {
          return NextResponse.json(
            { success: false, error: `Referral code "${cleanCoupon}" is not recognized or does not exist.` },
            { status: 400 }
          );
        }

        if (refRecord.user_id === user.id) {
          return NextResponse.json(
            { success: false, error: "You cannot redeem your own referral code. Share it with friends to earn ₹150 vouchers!" },
            { status: 400 }
          );
        }

        matchedReferral = refRecord;
      } else {
        // Standard coupon single-use check
        const { data: previousCouponOrders } = await db
          .from("orders")
          .select("id, order_number, applied_coupon_code")
          .eq("user_id", user.id)
          .ilike("applied_coupon_code", cleanCoupon)
          .limit(1);

        if (previousCouponOrders && previousCouponOrders.length > 0) {
          return NextResponse.json(
            {
              success: false,
              error: `Coupon "${cleanCoupon}" has already been used on order ${previousCouponOrders[0].order_number}. Each promo code can only be used once per account.`,
            },
            { status: 400 }
          );
        }
      }
    }

    const { dbMenuItems } = serverBill;
    const fallbackMenuItemId =
      dbMenuItems && dbMenuItems.length > 0
        ? dbMenuItems[0].id
        : "647c169f-43b0-4b09-8568-2532fa17d63b";

    // 4. Resolve Restaurant ID
    const { data: restaurants } = await supabase
      .from("restaurants")
      .select("id, slug, name")
      .limit(9);

    const defaultRestaurantId =
      verifiedOrderItems[0]?.matchedDbItem?.restaurant_id ||
      (restaurants && restaurants.length > 0
        ? restaurants[0].id
        : "dbb5a793-77b0-4d40-a666-c7bed6c201e5");

    // 5. Generate unique order number & CSPRNG doorstep OTP
    const randomSuffix = crypto.randomInt(100000, 1000000);
    const orderNumber = `#FASOO-${randomSuffix}`;
    const deliveryOtp = crypto.randomInt(1000, 10000).toString();

    // 7. Validate and Format Address Snapshot (Zero Orders Without Address for Delivery)
    const isPickup = Boolean(orderType && typeof orderType === "string" && orderType.toLowerCase() === "pickup");

    let formattedAddressSnapshot: Record<string, unknown>;

    if (isPickup) {
      formattedAddressSnapshot = {
        name: user.user_metadata?.full_name || "FASOO Foodie",
        order_type: "pickup",
        pickup_location: "FASOO Central Gourmet Kitchen",
        flat_building: "Plot 42, Waterfield Road",
        area_street: "Bandra West",
        city: "Mumbai",
        pincode: "400050",
        formatted_address: "FASOO Central Gourmet Kitchen, Plot 42, Waterfield Road, Bandra West, Mumbai 400050",
      };
    } else {
      if (!deliveryAddress || typeof deliveryAddress !== "object") {
        return NextResponse.json(
          {
            success: false,
            error: "A delivery address is required to place a food delivery order. Please select or add your delivery address.",
          },
          { status: 400 }
        );
      }

      const flat = typeof deliveryAddress.flat_building === "string" ? deliveryAddress.flat_building.trim() : "";
      const street = typeof deliveryAddress.area_street === "string" ? deliveryAddress.area_street.trim() : "";
      const city = typeof deliveryAddress.city === "string" ? deliveryAddress.city.trim() : "";
      const pincode = typeof deliveryAddress.pincode === "string" ? deliveryAddress.pincode.trim() : "";
      const formatted = typeof deliveryAddress.formatted_address === "string" ? deliveryAddress.formatted_address.trim() : "";
      const rawAddress = typeof deliveryAddress.address === "string" ? deliveryAddress.address.trim() : "";

      const hasBuildingOrFlat = flat.length > 0 || (rawAddress.length > 0 && rawAddress.length >= 3);
      const hasStreetOrArea = street.length > 0 || (formatted.length > 0 && formatted.length >= 3);
      const hasCity = city.length > 0;
      const hasPincode = pincode.length >= 4;

      if (!hasBuildingOrFlat || !hasStreetOrArea || !hasCity || !hasPincode) {
        return NextResponse.json(
          {
            success: false,
            error: "Please provide a complete delivery address with flat/house number, street/area, city, and pincode.",
          },
          { status: 400 }
        );
      }

      formattedAddressSnapshot = {
        name: deliveryAddress.name || user.user_metadata?.full_name || "FASOO Foodie",
        flat_building: flat || "Flat / Residence",
        area_street: street || "Street / Locality",
        landmark: typeof deliveryAddress.landmark === "string" ? deliveryAddress.landmark.trim() : "",
        city: city,
        pincode: pincode,
        formatted_address: formatted || `${flat ? flat + ", " : ""}${street}, ${city} - ${pincode}`,
        address: formatted || `${flat ? flat + ", " : ""}${street}, ${city} - ${pincode}`,
        latitude: !isNaN(Number(deliveryAddress.latitude)) && Number(deliveryAddress.latitude) !== 0 ? Number(deliveryAddress.latitude) : 19.0596,
        longitude: !isNaN(Number(deliveryAddress.longitude)) && Number(deliveryAddress.longitude) !== 0 ? Number(deliveryAddress.longitude) : 72.8295,
      };
    }

    // Enforce Payment Gateway Validation & Cryptographic Integrity (SEC-001)
    let finalPaymentStatus: "pending" | "captured" = "pending";
    let finalPaymentId: string | null = razorpayPaymentId || null;

    if (paymentGateway === "cash_on_delivery") {
      finalPaymentStatus = "pending";
      finalPaymentId = null;
    } else if (paymentGateway === "razorpay") {
      if (paymentStatus !== "captured") {
        return NextResponse.json(
          { success: false, error: "Online payment must be verified and captured before placing the order." },
          { status: 400 }
        );
      }

      const keyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
      const keySecret = process.env.RAZORPAY_KEY_SECRET || "";
      if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
        return NextResponse.json(
          { success: false, error: "Razorpay order ID, payment ID, and cryptographic signature are required." },
          { status: 400 }
        );
      }

      if (!keySecret) {
        return NextResponse.json({ success: false, error: "Payment verification is unavailable." }, { status: 503 });
      }

      const hmac = crypto.createHmac("sha256", keySecret);
      hmac.update(`${razorpayOrderId}|${razorpayPaymentId}`);
      const generatedSignature = hmac.digest("hex");
      const isValid =
        generatedSignature.length === razorpaySignature.length &&
        crypto.timingSafeEqual(Buffer.from(generatedSignature), Buffer.from(razorpaySignature));

      if (!isValid) {
        return NextResponse.json(
          { success: false, error: "Invalid Razorpay payment signature. Payment verification failed." },
          { status: 400 }
        );
      }

      // Reject Razorpay payment ID replay across multiple orders
      const { data: existingPaidOrder } = await db
        .from("orders")
        .select("id")
        .eq("razorpay_payment_id", razorpayPaymentId)
        .limit(1);

      if (existingPaidOrder && existingPaidOrder.length > 0) {
        return NextResponse.json(
          { success: false, error: "This Razorpay payment has already been applied to an order." },
          { status: 409 }
        );
      }

      // When live/test Razorpay credentials are configured, verify captured amount matches authoritative server grandTotal
      const isPlaceholderRzp =
        !keyId ||
        keyId.includes("sandbox") ||
        keyId.includes("placeholder") ||
        keySecret.includes("sandbox") ||
        keySecret.includes("placeholder");

      if (!isPlaceholderRzp) {
        try {
          const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString("base64");
          const rzpPayRes = await fetch(
            `https://api.razorpay.com/v1/payments/${encodeURIComponent(String(razorpayPaymentId))}`,
            {
              headers: { Authorization: `Basic ${authHeader}` },
              signal: AbortSignal.timeout(8000),
            }
          );
          if (rzpPayRes.ok) {
            const rzpPayment = (await rzpPayRes.json()) as {
              order_id?: string;
              status?: string;
              amount?: number;
            };
            const expectedPaise = Math.round(pricing.grandTotal * 100);
            if (
              rzpPayment.order_id !== razorpayOrderId ||
              rzpPayment.status !== "captured" ||
              Number(rzpPayment.amount) !== expectedPaise
            ) {
              return NextResponse.json(
                { success: false, error: "Razorpay payment amount or capture status does not match this order." },
                { status: 400 }
              );
            }
          }
        } catch {
          // If Razorpay REST API is unreachable, HMAC verification above already passed
        }
      }

      finalPaymentStatus = "captured";
    } else {
      return NextResponse.json(
        { success: false, error: `Unsupported payment gateway: "${paymentGateway}". Only "razorpay" and "cash_on_delivery" are supported.` },
        { status: 400 }
      );
    }

    // Atomically lock/claim reward voucher before creating order so concurrent requests cannot double-spend
    if (matchedRewardVoucher?.fromDbTable) {
      const { data: claimedVoucher } = await db
        .from("user_reward_vouchers")
        .update({ is_used: true, used_at: new Date().toISOString() })
        .eq("id", matchedRewardVoucher.id)
        .eq("user_id", user.id)
        .eq("is_used", false)
        .select("id")
        .maybeSingle();

      if (!claimedVoucher) {
        return NextResponse.json(
          { success: false, error: `Reward voucher "${matchedRewardVoucher.code}" has already been redeemed.` },
          { status: 409 }
        );
      }
    }

    const orderPayload = {
      order_number: orderNumber,
      user_id: user.id,
      restaurant_id: defaultRestaurantId,
      order_type: orderType.toLowerCase() === "pickup" ? "pickup" : "delivery",
      status: "placed",
      delivery_address_snapshot: formattedAddressSnapshot,
      item_total: pricing.itemTotal,
      discount_amount: pricing.discount,
      applied_coupon_code: pricing.appliedCoupon,
      delivery_fee: pricing.deliveryFee,
      platform_fee: pricing.platformFee,
      taxes_gst: pricing.taxes,
      tip_amount: pricing.tip,
      grand_total: pricing.grandTotal,
      payment_status: finalPaymentStatus,
      payment_gateway: paymentGateway === "cash_on_delivery" ? "cash_on_delivery" : "razorpay",
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: finalPaymentId,
      cooking_instructions: cookingInstructions,
      delivery_otp: deliveryOtp,
    };

    const { data: newOrder, error: orderInsertError } = await db
      .from("orders")
      .insert(orderPayload)
      .select()
      .single();

    if (orderInsertError || !newOrder) {
      if (matchedRewardVoucher?.fromDbTable) {
        await db
          .from("user_reward_vouchers")
          .update({ is_used: false, used_at: null })
          .eq("id", matchedRewardVoucher.id);
      }
      const isConflict = orderInsertError?.code === "23505";
      return NextResponse.json(
        {
          success: false,
          error: isConflict
            ? "This coupon, reward voucher, or payment reference has already been used."
            : `Failed to create order: ${orderInsertError?.message || "Database error"}`,
        },
        { status: isConflict ? 409 : 500 }
      );
    }

    // 8. Insert Order Items using Authoritative Verified Catalog Items
    const orderItemRows = verifiedOrderItems.map(({ item: it, matchedDbItem, unitPrice, qty }) => ({
      order_id: newOrder.id,
      menu_item_id: matchedDbItem.id || fallbackMenuItemId,
      item_name: matchedDbItem.dish_title || matchedDbItem.name || it.name,
      unit_price: unitPrice,
      quantity: qty,
      subtotal: unitPrice * qty,
      selected_options: it.selectedOptions || [],
    }));

    const { error: itemsInsertError } = await db
      .from("order_items")
      .insert(orderItemRows);

    if (itemsInsertError) {
      console.error("Order items insert warning:", itemsInsertError.message);
    }

    // 9. Seed initial tracking timeline and COD ledger entry when delivery tables exist
    try {
      await db.from("order_tracking_events").insert({
        order_id: newOrder.id,
        delivery_stage: "placed",
        title: "Order Confirmed",
        description: "Kitchen received your order and queued preparation",
        actor_id: user.id,
        actor_role: "customer",
      });
      if (paymentGateway === "cash_on_delivery") {
        await db.from("cod_collections").insert({
          order_id: newOrder.id,
          expected_amount: pricing.grandTotal,
          collected_amount: 0,
          status: "pending",
        });
      }
    } catch {
      // Safe fallback prior to delivery migration execution
    }

    // 10. Record referral redemption
    try {
      if (matchedReferral) {
        await db.from("referral_redemptions").insert({
          referrer_id: matchedReferral.user_id,
          referee_id: user.id,
          order_id: newOrder.id,
          referral_code: matchedReferral.referral_code,
          status: "pending",
        });
      }
    } catch (refTrackErr) {
      console.error("Referral tracking warning:", refTrackErr);
    }

    return NextResponse.json({
      success: true,
      order: {
        id: newOrder.id,
        orderNumber: newOrder.order_number,
        order_number: newOrder.order_number,
        status: newOrder.status,
        grandTotal: newOrder.grand_total,
        grand_total: newOrder.grand_total,
        itemTotal: newOrder.item_total,
        item_total: newOrder.item_total,
        discount: pricing.discount,
        discountAmount: pricing.discount,
        discount_amount: pricing.discount,
        appliedCoupon: pricing.appliedCoupon,
        applied_coupon_code: newOrder.applied_coupon_code,
        orderType: newOrder.order_type,
        order_type: newOrder.order_type,
        deliveryOtp: newOrder.delivery_otp,
        delivery_otp: newOrder.delivery_otp,
        createdAt: newOrder.created_at,
        created_at: newOrder.created_at,
        pricing,
      },
      orderNumber: newOrder.order_number,
      order_number: newOrder.order_number,
      grandTotal: newOrder.grand_total,
      grand_total: newOrder.grand_total,
      discount: pricing.discount,
      discountAmount: pricing.discount,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "An unexpected error occurred while placing order.";
    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 500 }
    );
  }
}

