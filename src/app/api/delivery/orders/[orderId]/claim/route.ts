import { NextResponse } from "next/server";
import {
  getAuthenticatedPartnerContext,
  insertDeliveryAuditLog,
  insertOrderTrackingEvent,
  isValidUuid,
} from "@/lib/deliveryAuth";
import { OUT_OF_DUTY_MESSAGE } from "@/lib/deliveryWorkflow";
import { evictOrderFromQueueCache } from "@/lib/deliveryQueueCache";
import { enforceRateLimit, rejectCrossOrigin } from "@/lib/security";

export async function POST(
  req: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const crossOriginError = rejectCrossOrigin(req);
    if (crossOriginError) return crossOriginError;

    const { orderId } = await context.params;
    if (!isValidUuid(orderId)) {
      return NextResponse.json({ success: false, error: "Invalid order ID." }, { status: 400 });
    }

    const ctx = await getAuthenticatedPartnerContext();
    if ("errorResponse" in ctx) return ctx.errorResponse;

    if (!ctx.partner) {
      return NextResponse.json(
        { success: false, error: "Forbidden: Not registered as a delivery partner." },
        { status: 403 }
      );
    }

    const rateLimitError = await enforceRateLimit("delivery-claim", ctx.partner.id, 30, 60);
    if (rateLimitError) return rateLimitError;

    if (ctx.partner.account_status !== "active") {
      return NextResponse.json(
        {
          success: false,
          error: "Forbidden: Your delivery partner account is currently deactivated.",
        },
        { status: 403 }
      );
    }

    if (!ctx.partner.is_online) {
      return NextResponse.json(
        {
          success: false,
          error: OUT_OF_DUTY_MESSAGE,
        },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();

    // Atomic conditional UPDATE: only claims if delivery_partner_id IS NULL and order is active
    const { data: claimedOrder, error: claimErr } = await ctx.adminClient
      .from("orders")
      .update({
        delivery_partner_id: ctx.partner.id,
        delivery_stage: "accepted",
        status: "ready_for_pickup",
        assigned_at: nowIso,
        accepted_at: nowIso,
        updated_at: nowIso,
      })
      .eq("id", orderId)
      .is("delivery_partner_id", null)
      .in("status", ["placed", "preparing", "ready_for_pickup"])
      .select("*")
      .maybeSingle();

    if (claimErr) {
      return NextResponse.json({ success: false, error: claimErr.message }, { status: 500 });
    }

    if (!claimedOrder) {
      const { data: existing } = await ctx.adminClient
        .from("orders")
        .select("id, delivery_partner_id, status")
        .eq("id", orderId)
        .maybeSingle();

      if (!existing) {
        return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
      }
      if (existing.delivery_partner_id === ctx.partner.id) {
        return NextResponse.json(
          {
            success: false,
            alreadyMine: true,
            error: "This order is already assigned to you.",
          },
          { status: 409 }
        );
      }
      if (existing.delivery_partner_id) {
        return NextResponse.json(
          {
            success: false,
            alreadyClaimed: true,
            error: "Sorry, this order was already taken by another delivery partner.",
          },
          { status: 409 }
        );
      }
      return NextResponse.json(
        {
          success: false,
          alreadyClaimed: true,
          error: "This order is no longer open for claiming.",
        },
        { status: 409 }
      );
    }

    if (claimedOrder.payment_gateway === "cash_on_delivery") {
      await ctx.adminClient.from("cod_collections").upsert(
        {
          order_id: claimedOrder.id,
          delivery_partner_id: ctx.partner.id,
          expected_amount: Number(claimedOrder.grand_total) || 0,
          updated_at: nowIso,
        },
        { onConflict: "order_id" }
      );
    }

    await insertOrderTrackingEvent(ctx.adminClient, {
      orderId: claimedOrder.id,
      deliveryStage: "assigned",
      title: "Delivery Partner Assigned",
      description: `${ctx.partner.full_name} (${ctx.partner.partner_code}) selected this food order for delivery`,
      actorId: ctx.user.id,
      actorRole: "delivery_partner",
    });

    await insertOrderTrackingEvent(ctx.adminClient, {
      orderId: claimedOrder.id,
      deliveryStage: "accepted",
      title: "Order Confirmed",
      description: "Delivery partner confirmed the food order and is heading for restaurant picking",
      actorId: ctx.user.id,
      actorRole: "delivery_partner",
    });

    await insertDeliveryAuditLog(ctx.adminClient, {
      entityType: "order",
      entityId: claimedOrder.id,
      action: "order_claimed_by_partner",
      actorId: ctx.user.id,
      actorRole: "delivery_partner",
      metadata: {
        orderNumber: claimedOrder.order_number,
        partnerId: ctx.partner.id,
        partnerCode: ctx.partner.partner_code,
      },
    });

    // Immediately evict claimed order from the in-memory queue cache
    evictOrderFromQueueCache(claimedOrder.id);

    return NextResponse.json({ success: true, order: claimedOrder });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to claim delivery order";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
