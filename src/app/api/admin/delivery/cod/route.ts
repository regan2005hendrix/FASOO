import { NextResponse } from "next/server";
import { isAdminAuthenticated, createSupabaseAdminClient } from "@/lib/adminAuth";
import { insertDeliveryAuditLog, isValidUuid } from "@/lib/deliveryAuth";
import { rejectCrossOrigin } from "@/lib/security";

export async function PATCH(req: Request) {
  try {
    const crossOriginError = rejectCrossOrigin(req);
    if (crossOriginError) return crossOriginError;

    const authenticated = await isAdminAuthenticated();
    if (!authenticated) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const orderId = typeof body?.orderId === "string" ? body.orderId : "";
    const action = typeof body?.action === "string" ? body.action : "";
    const notes = typeof body?.notes === "string" ? body.notes.trim().slice(0, 300) : "";

    if (!isValidUuid(orderId)) {
      return NextResponse.json({ success: false, error: "Invalid order ID." }, { status: 400 });
    }

    const adminClient = createSupabaseAdminClient();
    const { data: order } = await adminClient
      .from("orders")
      .select("id, order_number, delivery_partner_id, grand_total")
      .eq("id", orderId)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ success: false, error: "Order not found." }, { status: 404 });
    }

    const nowIso = new Date().toISOString();

    if (action === "reconcile") {
      const resolvedAmount =
        typeof body?.collectedAmount === "number" && body.collectedAmount >= 0
          ? body.collectedAmount
          : Number(order.grand_total) || 0;

      await adminClient.from("cod_collections").upsert(
        {
          order_id: order.id,
          delivery_partner_id: order.delivery_partner_id,
          expected_amount: Number(order.grand_total) || 0,
          collected_amount: resolvedAmount,
          status: "reconciled",
          notes: notes || "Reconciled & settled by admin",
          collected_at: nowIso,
          reconciled_by: "regan_admin_hq",
          reconciled_at: nowIso,
          updated_at: nowIso,
        },
        { onConflict: "order_id" }
      );

      await adminClient
        .from("orders")
        .update({
          payment_status: "captured",
          cod_collected_amount: resolvedAmount,
          cod_collected_at: nowIso,
          updated_at: nowIso,
        })
        .eq("id", order.id);

      await insertDeliveryAuditLog(adminClient, {
        entityType: "cod_collection",
        entityId: order.id,
        action: "cod_reconciled_by_admin",
        actorId: null,
        actorRole: "admin",
        metadata: { orderNumber: order.order_number, resolvedAmount, notes },
      });

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: "Invalid COD action." }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to reconcile COD";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
