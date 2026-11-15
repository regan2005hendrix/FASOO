import { NextResponse } from "next/server";
import { calculateBill } from "@/lib/pricing";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { items = [], couponCode = null, orderType = "Delivery", tipAmount = 0 } = body;

    const result = calculateBill({
      items,
      couponCode,
      orderType,
      tipAmount,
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

