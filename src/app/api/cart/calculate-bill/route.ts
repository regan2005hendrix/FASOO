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

