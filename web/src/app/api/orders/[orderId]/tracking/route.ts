import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/adminAuth";
import { isValidUuid } from "@/lib/deliveryAuth";
import {
  buildCustomerTimeline,
  sanitizePartnerForCustomer,
} from "@/lib/deliveryWorkflow";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await context.params;
    if (!isValidUuid(orderId)) {
      return NextResponse.json({ success: false, error: "Invalid order ID." }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ success: false, error: "Sign in required." }, { status: 401 });
    }

    const adminClient = createSupabaseAdminClient();
    const { data: order, error: orderErr } = await adminClient
      .from("orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (orderErr) {
      return NextResponse.json({ success: false, error: orderErr.message }, { status: 500 });
    }
    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }
    if (order.user_id !== user.id) {
      return NextResponse.json({ success: false, error: "Access denied to this order." }, { status: 403 });
    }

    const [itemsRes, eventsRes, ratingRes, codRes, unreadRes] = await Promise.all([
      adminClient
        .from("order_items")
        .select("id, item_name, unit_price, quantity, subtotal, selected_options")
        .eq("order_id", order.id),
      adminClient
        .from("order_tracking_events")
        .select("id, delivery_stage, title, description, actor_role, created_at")
        .eq("order_id", order.id)
        .order("created_at", { ascending: true }),
      adminClient
        .from("delivery_ratings")
        .select("id, rating, rating_label, review_text, created_at")
        .eq("order_id", order.id)
        .maybeSingle(),
      adminClient
        .from("cod_collections")
        .select("status, expected_amount, collected_amount, collected_at")
        .eq("order_id", order.id)
        .maybeSingle(),
      adminClient
        .from("order_messages")
        .select("id", { count: "exact", head: true })
        .eq("order_id", order.id)
        .eq("sender_role", "delivery_partner")
        .eq("is_read", false),
    ]);

    let partnerPublic = null;
    if (order.delivery_partner_id) {
      const { data: partnerRow } = await adminClient
        .from("delivery_partners")
        .select(
          "id, partner_code, full_name, avatar_url, avg_rating, total_reviews, completed_deliveries, vehicle_type, vehicle_registration, phone_number"
        )
        .eq("id", order.delivery_partner_id)
        .maybeSingle();

      if (partnerRow) {
        partnerPublic = sanitizePartnerForCustomer(partnerRow, order.status);
      }
    }

    const timeline = buildCustomerTimeline(
      order.status,
      order.delivery_stage,
      Boolean(partnerPublic)
    );

    const existingRating = ratingRes.data || null;
    const canRate =
      order.status === "delivered" &&
      Boolean(order.delivery_partner_id) &&
      !existingRating;

    return NextResponse.json(
      {
        success: true,
        status: order.status,
        orderStatus: order.status,
        deliveryStage: order.delivery_stage,
        delivery_stage: order.delivery_stage,
        orderNumber: order.order_number,
        order_number: order.order_number,
        deliveryOtp: order.delivery_otp,
        delivery_otp: order.delivery_otp,
        grandTotal: order.grand_total,
        grand_total: order.grand_total,
        order,
        items: itemsRes.data || [],
        timeline,
        events: eventsRes.data || [],
        deliveryPartner: partnerPublic,
        codCollection: codRes.data || null,
        rating: existingRating,
        canRate,
        unreadMessagesCount: unreadRes.count || 0,
        data: {
          order,
          status: order.status,
          orderStatus: order.status,
          deliveryStage: order.delivery_stage,
          delivery_stage: order.delivery_stage,
          orderNumber: order.order_number,
          order_number: order.order_number,
          deliveryOtp: order.delivery_otp,
          delivery_otp: order.delivery_otp,
          grandTotal: order.grand_total,
          grand_total: order.grand_total,
          items: itemsRes.data || [],
          timeline,
          events: eventsRes.data || [],
          deliveryPartner: partnerPublic,
          codCollection: codRes.data || null,
          rating: existingRating,
          canRate,
          unreadMessagesCount: unreadRes.count || 0,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load tracking details";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
