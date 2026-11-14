import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { calculateBill, CartItemInput } from "@/lib/pricing";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const adminSupabase = createAdminClient();
    const db = adminSupabase || supabase;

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

    // 2. Parse request body
    const body = await req.json();
    const {
      items = [] as CartItemInput[],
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

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Your cart is empty. Please add gourmet dishes to place an order.",
        },
        { status: 400 }
      );
    }

    // 2b. Check Single-Use Coupon Redemption & Referral Validation
    const rawItemTotal = items.reduce(
      (acc: number, it: any) => acc + (Number(it.price) || 0) * Math.max(1, Number(it.quantity) || 1),
      0
    );
    let matchedReferral: { id: string; user_id: string; referral_code: string } | null = null;
    let matchedRewardVoucher: { id: string; user_id: string; code: string; is_used: boolean } | null = null;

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
            return cleanNum.toUpperCase().endsWith(snippet.toUpperCase()) || cleanNum.toUpperCase().includes(snippet.toUpperCase());
          });

          if (matchingOrder || validFriendOrders.length > 0) {
            isVoucherValid = true;
            voucherId = matchingOrder ? matchingOrder.id : cleanCoupon;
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
        };
      } else if (
        cleanCoupon.startsWith("FASOO-") ||
        cleanCoupon.startsWith("REF-") ||
        cleanCoupon.startsWith("FASOO")
      ) {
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
        } catch {
          // Table may not exist yet
        }

        matchedReferral = refRecord || {
          id: cleanCoupon,
          user_id: "referrer",
          referral_code: cleanCoupon,
        };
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

    // 3. Compute Authoritative Pricing Server-Side
    const pricing = calculateBill({
      items,
      couponCode,
      orderType,
      tipAmount,
    });

    // 4. Resolve Restaurant ID
    // Look up restaurant by item name or get primary kitchen from DB
    const { data: restaurants } = await supabase
      .from("restaurants")
      .select("id, slug, name")
      .limit(9);

    const defaultRestaurantId =
      restaurants && restaurants.length > 0
        ? restaurants[0].id
        : "dbb5a793-77b0-4d40-a666-c7bed6c201e5";

    // 5. Fetch available menu items to satisfy foreign key constraint on order_items
    const { data: dbMenuItems } = await supabase
      .from("menu_items")
      .select("id, name, slug, restaurant_id");

    const fallbackMenuItemId =
      dbMenuItems && dbMenuItems.length > 0
        ? dbMenuItems[0].id
        : "647c169f-43b0-4b09-8568-2532fa17d63b";

    // 6. Generate unique order number
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const orderNumber = `#FASOO-${randomSuffix}`;
    const deliveryOtp = Math.floor(1000 + Math.random() * 9000).toString();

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
      payment_status: paymentGateway === "cash_on_delivery" ? "pending" : (paymentStatus || "captured"),
      payment_gateway: paymentGateway === "cash_on_delivery" ? "cash_on_delivery" : "razorpay",
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      cooking_instructions: cookingInstructions,
      delivery_otp: deliveryOtp,
    };

    const { data: newOrder, error: orderInsertError } = await supabase
      .from("orders")
      .insert(orderPayload)
      .select()
      .single();

    if (orderInsertError || !newOrder) {
      return NextResponse.json(
        {
          success: false,
          error: `Failed to create order: ${orderInsertError?.message || "Database error"}`,
        },
        { status: 500 }
      );
    }

    // 8. Insert Order Items
    const orderItemRows = items.map((it: CartItemInput) => {
      // Find matching db menu item or use fallback to satisfy FK
      const matched = dbMenuItems?.find(
        (m) =>
          m.name.toLowerCase().includes(it.name.toLowerCase()) ||
          it.name.toLowerCase().includes(m.name.toLowerCase())
      );

      const qty = Math.min(10, Math.max(1, Number(it.quantity) || 1));
      const unitPrice = Math.max(0, Number(it.price) || 0);

      return {
        order_id: newOrder.id,
        menu_item_id: matched ? matched.id : fallbackMenuItemId,
        item_name: it.name,
        unit_price: unitPrice,
        quantity: qty,
        subtotal: unitPrice * qty,
        selected_options: it.selectedOptions || [],
      };
    });

    const { error: itemsInsertError } = await supabase
      .from("order_items")
      .insert(orderItemRows);

    if (itemsInsertError) {
      console.error("Order items insert warning:", itemsInsertError.message);
    }

    // 9. Seed initial tracking timeline and COD ledger entry when delivery tables exist
    try {
      await supabase.from("order_tracking_events").insert({
        order_id: newOrder.id,
        delivery_stage: "placed",
        title: "Order Confirmed",
        description: "Kitchen received your order and queued preparation",
        actor_id: user.id,
        actor_role: "customer",
      });
      if (paymentGateway === "cash_on_delivery") {
        await supabase.from("cod_collections").insert({
          order_id: newOrder.id,
          expected_amount: pricing.grandTotal,
          collected_amount: 0,
          status: "pending",
        });
      }
    } catch {
      // Safe fallback prior to delivery migration execution
    }

    // 10. Record referral redemption or mark personal reward voucher used
    try {
      if (matchedReferral) {
        await supabase.from("referral_redemptions").insert({
          referrer_id: matchedReferral.user_id,
          referee_id: user.id,
          order_id: newOrder.id,
          referral_code: matchedReferral.referral_code,
          status: "pending",
        });
      } else if (matchedRewardVoucher) {
        await supabase
          .from("user_reward_vouchers")
          .update({ is_used: true, used_at: new Date().toISOString() })
          .eq("id", matchedRewardVoucher.id);
      }
    } catch (refTrackErr) {
      console.error("Referral tracking warning:", refTrackErr);
    }

    return NextResponse.json({
      success: true,
      order: {
        id: newOrder.id,
        orderNumber: newOrder.order_number,
        status: newOrder.status,
        grandTotal: newOrder.grand_total,
        orderType: newOrder.order_type,
        deliveryOtp: newOrder.delivery_otp,
        createdAt: newOrder.created_at,
        pricing,
      },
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

