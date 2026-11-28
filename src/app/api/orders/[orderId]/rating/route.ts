import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/adminAuth";
import { insertDeliveryAuditLog, isValidUuid } from "@/lib/deliveryAuth";
import { RATING_LABELS } from "@/lib/deliveryWorkflow";
import { enforceRateLimit, rejectCrossOrigin } from "@/lib/security";

export async function POST(
  req: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const crossOriginError = rejectCrossOrigin(req);
    if (crossOriginError) return crossOriginError;

    const { orderId } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Please sign in to rate your delivery." }, { status: 401 });
    }
    if (!isValidUuid(orderId)) {
      return NextResponse.json({ success: false, error: "Invalid order ID." }, { status: 400 });
    }

    const rateLimitError = await enforceRateLimit("order-rating", `${user.id}:${orderId}`, 10, 300);
    if (rateLimitError) return rateLimitError;

    const body = await req.json().catch(() => null);
    const ratingVal = Number(body?.rating);
    const reviewText = typeof body?.reviewText === "string" ? body.reviewText.trim().slice(0, 1000) : "";

    if (!Number.isInteger(ratingVal) || ratingVal < 1 || ratingVal > 5) {
      return NextResponse.json(
        { success: false, error: "Please choose a valid star rating from 1 to 5." },
        { status: 400 }
      );
    }

    const adminClient = createSupabaseAdminClient();
    const { data: order, error: orderErr } = await adminClient
      .from("orders")
      .select("id, order_number, user_id, status, delivery_partner_id")
      .eq("id", orderId)
      .maybeSingle();

    if (orderErr) {
      return NextResponse.json({ success: false, error: orderErr.message }, { status: 500 });
    }
    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }
    if (order.user_id !== user.id) {
      return NextResponse.json(
        { success: false, error: "You can only rate orders placed from your account." },
        { status: 403 }
      );
    }
    if (order.status !== "delivered") {
      return NextResponse.json(
        { success: false, error: "Ratings can only be submitted after delivery is completed." },
        { status: 400 }
      );
    }
    if (!order.delivery_partner_id) {
      return NextResponse.json(
        { success: false, error: "No delivery partner is assigned to this order." },
        { status: 400 }
      );
    }

    const { data: existing } = await adminClient
      .from("delivery_ratings")
      .select("id")
      .eq("order_id", order.id)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { success: false, error: "You have already rated this delivery." },
        { status: 409 }
      );
    }

    const ratingLabel = RATING_LABELS[ratingVal] || "Rated";
    const { data: createdRating, error: insertErr } = await adminClient
      .from("delivery_ratings")
      .insert({
        order_id: order.id,
        customer_id: user.id,
        delivery_partner_id: order.delivery_partner_id,
        rating: ratingVal,
        rating_label: ratingLabel,
        review_text: reviewText,
      })
      .select()
      .single();

    if (insertErr) {
      const isDuplicate = insertErr.code === "23505";
      return NextResponse.json(
        {
          success: false,
          error: isDuplicate ? "You have already rated this delivery." : insertErr.message,
        },
        { status: isDuplicate ? 409 : 500 }
      );
    }

    await insertDeliveryAuditLog(adminClient, {
      entityType: "delivery_rating",
      entityId: createdRating.id,
      action: "rating_submitted",
      actorId: user.id,
      actorRole: "customer",
      metadata: {
        orderId: order.id,
        orderNumber: order.order_number,
        deliveryPartnerId: order.delivery_partner_id,
        rating: ratingVal,
      },
    });

    return NextResponse.json({ success: true, rating: createdRating }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to submit rating";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
