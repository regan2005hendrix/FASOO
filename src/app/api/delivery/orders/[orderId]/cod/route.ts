import { NextResponse } from "next/server";
import {
  getAuthenticatedPartnerContext,
  insertDeliveryAuditLog,
  insertOrderTrackingEvent,
  isValidUuid,
} from "@/lib/deliveryAuth";
import { OUT_OF_DUTY_MESSAGE } from "@/lib/deliveryWorkflow";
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
        { success: false, error: "Account is not registered as a delivery partner." },
        { status: 403 }
      );
    }

    const rateLimitError = await enforceRateLimit("delivery-cod", ctx.partner.id, 20, 60);
    if (rateLimitError) return rateLimitError;
    if (ctx.partner.account_status !== "active") {
      return NextResponse.json(
        { success: false, error: "Inactive partner accounts cannot collect payments." },
        { status: 403 }
      );
    }
    if (!ctx.partner.is_online) {
      return NextResponse.json(
        { success: false, error: OUT_OF_DUTY_MESSAGE },
        { status: 403 }
      );
    }

    const body = await req.json().catch(() => null);
    const collectedAmount = Number(body?.collectedAmount);
    const notes = typeof body?.notes === "string" ? body.notes.trim().slice(0, 300) : "";

    if (!Number.isFinite(collectedAmount) || collectedAmount < 0) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid non-negative cash amount received." },
        { status: 400 }
      );
    }

    const { data: order, error: orderErr } = await ctx.adminClient
      .from("orders")
      .select("id, order_number, delivery_partner_id, payment_gateway, payment_status, grand_total, status")
      .eq("id", orderId)
      .maybeSingle();

    if (orderErr) {
      return NextResponse.json({ success: false, error: orderErr.message }, { status: 500 });
    }
    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }
    if (order.delivery_partner_id !== ctx.partner.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Order is not assigned to you." },
        { status: 403 }
      );
    }
    if (order.payment_gateway !== "cash_on_delivery") {
      return NextResponse.json(
        { success: false, error: "This order is already prepaid online via Razorpay." },
        { status: 400 }
      );
    }
    if (["cancelled", "refunded", "payment_failed"].includes(order.status)) {
      return NextResponse.json(
        { success: false, error: "Cannot collect COD payment on cancelled/failed orders." },
        { status: 400 }
      );
    }

    const { data: existingCod } = await ctx.adminClient
      .from("cod_collections")
      .select("*")
      .eq("order_id", order.id)
      .maybeSingle();

    if (
      order.payment_status === "captured" ||
      existingCod?.status === "collected" ||
      existingCod?.status === "reconciled"
    ) {
      return NextResponse.json(
        { success: false, error: "Duplicate COD collection rejected — payment already recorded." },
        { status: 409 }
      );
    }

    const expectedAmount = Number(order.grand_total) || 0;
    const isExactMatch = Math.abs(collectedAmount - expectedAmount) <= 0.01;
    const nowIso = new Date().toISOString();

    if (!isExactMatch) {
      await ctx.adminClient.from("cod_collections").upsert(
        {
          order_id: order.id,
          delivery_partner_id: ctx.partner.id,
          expected_amount: expectedAmount,
          collected_amount: collectedAmount,
          status: "partial_review",
          notes:
            notes ||
            `Mismatch flagged: collected ₹${collectedAmount.toFixed(2)} vs expected ₹${expectedAmount.toFixed(2)}`,
          collected_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: "order_id" }
      );

      await insertDeliveryAuditLog(ctx.adminClient, {
        entityType: "cod_collection",
        entityId: order.id,
        action: "cod_partial_or_mismatch_flagged",
        actorId: ctx.user.id,
        actorRole: "delivery_partner",
        metadata: {
          orderNumber: order.order_number,
          expectedAmount,
          collectedAmount,
          partnerId: ctx.partner.id,
        },
      });

      return NextResponse.json(
        {
          success: false,
          partialFlagged: true,
          error: `Amount ₹${collectedAmount.toFixed(2)} does not match expected ₹${expectedAmount.toFixed(2)}. Flagged for admin review without marking paid.`,
        },
        { status: 422 }
      );
    }

    const { data: codRecord, error: codErr } = await ctx.adminClient
      .from("cod_collections")
      .upsert(
        {
          order_id: order.id,
          delivery_partner_id: ctx.partner.id,
          expected_amount: expectedAmount,
          collected_amount: collectedAmount,
          status: "collected",
          notes: notes || "Full COD cash received at doorstep",
          collected_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: "order_id" }
      )
      .select()
      .single();

    if (codErr) {
      return NextResponse.json({ success: false, error: codErr.message }, { status: 500 });
    }

    const { error: orderUpdateErr } = await ctx.adminClient
      .from("orders")
      .update({
        payment_status: "captured",
        cod_collected_amount: collectedAmount,
        cod_collected_at: nowIso,
        updated_at: nowIso,
      })
      .eq("id", order.id);

    if (orderUpdateErr) {
      return NextResponse.json({ success: false, error: orderUpdateErr.message }, { status: 500 });
    }

    await insertOrderTrackingEvent(ctx.adminClient, {
      orderId: order.id,
      deliveryStage: "cod_collected",
      title: "COD Payment Received",
      description: `Cash payment of ₹${collectedAmount.toLocaleString("en-IN")} collected by delivery partner`,
      actorId: ctx.user.id,
      actorRole: "delivery_partner",
    });

    await insertDeliveryAuditLog(ctx.adminClient, {
      entityType: "cod_collection",
      entityId: codRecord.id,
      action: "cod_payment_collected",
      actorId: ctx.user.id,
      actorRole: "delivery_partner",
      metadata: {
        orderId: order.id,
        orderNumber: order.order_number,
        amount: collectedAmount,
        partnerId: ctx.partner.id,
      },
    });

    return NextResponse.json({ success: true, codCollection: codRecord });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "COD collection failed";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
