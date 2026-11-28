import { NextResponse } from "next/server";
import { calculateBill, type PricingCouponRule } from "@/lib/pricing";
import { fetchSanityCouponsWithExpiry } from "@/lib/coupons";
import { enforceRateLimit, requestIp } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const rateLimitError = await enforceRateLimit("calculate-bill", requestIp(req), 60, 60);
    if (rateLimitError) return rateLimitError;

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, error: "Invalid calculation request payload." },
        { status: 400 }
      );
    }

    const { items = [], couponCode = null, orderType = "Delivery", tipAmount = 0 } = body;
    if (!Array.isArray(items)) {
      return NextResponse.json(
        { success: false, error: "Items must be a valid array." },
        { status: 400 }
      );
    }

    for (const rawItem of items) {
      if (!rawItem || typeof rawItem !== "object") {
        return NextResponse.json(
          { success: false, error: "Each cart item must be an object." },
          { status: 400 }
        );
      }
      const qty = Number((rawItem as { quantity?: unknown }).quantity);
      if (!Number.isInteger(qty) || qty < 1 || qty > 10) {
        return NextResponse.json(
          { success: false, error: "Item quantity must be an integer between 1 and 10." },
          { status: 400 }
        );
      }
      const price = Number((rawItem as { price?: unknown }).price);
      if (!Number.isFinite(price) || price < 0) {
        return NextResponse.json(
          { success: false, error: "Item price must be a non-negative number." },
          { status: 400 }
        );
      }
    }

    const numericTip = Number(tipAmount ?? 0);
    if (!Number.isFinite(numericTip) || numericTip < 0) {
      return NextResponse.json(
        { success: false, error: "Tip amount must be a non-negative number." },
        { status: 400 }
      );
    }

    let availableCoupons: PricingCouponRule[] = [];
    if (couponCode) {
      try {
        availableCoupons = await fetchSanityCouponsWithExpiry();
      } catch (err) {
        console.warn("Could not query dynamic coupons for calculate-bill:", err);
      }
    }

    const result = calculateBill({
      items,
      couponCode,
      orderType,
      tipAmount,
      availableCoupons,
    });

    return NextResponse.json({
      success: true,
      pricing: result,
      itemTotal: result.itemTotal,
      item_total: result.itemTotal,
      discount: result.discount,
      discountAmount: result.discount,
      discount_amount: result.discount,
      appliedCoupon: result.appliedCoupon,
      applied_coupon: result.appliedCoupon,
      grandTotal: result.grandTotal,
      grand_total: result.grandTotal,
      deliveryFee: result.deliveryFee,
      delivery_fee: result.deliveryFee,
      taxes: result.taxes,
      platformFee: result.platformFee,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Invalid calculation request";
    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 400 }
    );
  }
}
