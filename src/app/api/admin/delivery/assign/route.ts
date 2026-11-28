import { NextResponse } from "next/server";
import { isAdminAuthenticated, createSupabaseAdminClient } from "@/lib/adminAuth";
import {
  insertDeliveryAuditLog,
  insertOrderTrackingEvent,
  isValidUuid,
} from "@/lib/deliveryAuth";
import { evictOrderFromQueueCache } from "@/lib/deliveryQueueCache";
import { rejectCrossOrigin } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const crossOriginError = rejectCrossOrigin(req);
    if (crossOriginError) return crossOriginError;

    const authenticated = await isAdminAuthenticated();
    if (!authenticated) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const orderId = typeof body?.orderId === "string" ? body.orderId : "";
    const deliveryPartnerId = typeof body?.deliveryPartnerId === "string" ? body.deliveryPartnerId : "";

    if (!isValidUuid(orderId) || !isValidUuid(deliveryPartnerId)) {
      return NextResponse.json(
        { success: false, error: "Valid orderId and deliveryPartnerId are required." },
        { status: 400 }
      );
    }

    const adminClient = createSupabaseAdminClient();
    const [{ data: order }, { data: partner }] = await Promise.all([
      adminClient
        .from("orders")
        .select("id, order_number, status, delivery_partner_id, payment_gateway, grand_total")
        .eq("id", orderId)
        .maybeSingle(),
      adminClient
        .from("delivery_partners")
        .select("id, full_name, partner_code, account_status")
        .eq("id", deliveryPartnerId)
        .maybeSingle(),
    ]);

    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }
    if (!partner) {
      return NextResponse.json({ success: false, error: "Delivery partner not found." }, { status: 404 });
    }
    if (partner.account_status !== "active") {
      return NextResponse.json(
        { success: false, error: "Cannot assign orders to an inactive or suspended partner." },
        { status: 400 }
      );
    }
    if (["delivered", "cancelled", "refunded", "payment_failed"].includes(order.status)) {
      return NextResponse.json(
        { success: false, error: "Cannot assign completed or cancelled orders." },
        { status: 400 }
      );
    }

    const isReassign = Boolean(order.delivery_partner_id && order.delivery_partner_id !== partner.id);
    const nowIso = new Date().toISOString();

    const { data: updatedOrder, error: updateErr } = await adminClient
      .from("orders")
      .update({
        delivery_partner_id: partner.id,
        delivery_stage: "assigned",
        status: "assigned",
        assigned_at: nowIso,
        updated_at: nowIso,
      })
      .eq("id", order.id)
      .select()
      .single();

    if (updateErr) {
      return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
    }

    if (order.payment_gateway === "cash_on_delivery") {
      await adminClient.from("cod_collections").upsert(
        {
          order_id: order.id,
          delivery_partner_id: partner.id,
          expected_amount: Number(order.grand_total) || 0,
          updated_at: nowIso,
        },
        { onConflict: "order_id" }
      );
    }

    await insertOrderTrackingEvent(adminClient, {
      orderId: order.id,
      deliveryStage: "assigned",
      title: isReassign ? "Delivery Partner Reassigned" : "Delivery Partner Assigned",
      description: `${partner.full_name} (${partner.partner_code}) assigned to deliver your order`,
      actorId: null,
      actorRole: "admin",
    });

    await insertDeliveryAuditLog(adminClient, {
      entityType: "order",
      entityId: order.id,
      action: isReassign ? "order_reassigned" : "order_assigned",
      actorId: null,
      actorRole: "admin",
      metadata: {
        orderNumber: order.order_number,
        previousPartnerId: order.delivery_partner_id,
        newPartnerId: partner.id,
      },
    });

    // Evict assigned order from in-memory delivery queue cache
    evictOrderFromQueueCache(order.id);

    return NextResponse.json({ success: true, order: updatedOrder });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to assign order";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
