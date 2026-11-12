import { NextResponse } from "next/server";
import { isAdminAuthenticated, createSupabaseAdminClient } from "@/lib/adminAuth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated();
    if (!authenticated) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const adminClient = createSupabaseAdminClient();
    const { data: partners, error: pErr } = await adminClient
      .from("delivery_partners")
      .select("*")
      .order("created_at", { ascending: false });

    if (pErr) {
      const missingSchema =
        pErr.message.includes("schema cache") || pErr.message.includes("does not exist");
      return NextResponse.json(
        {
          success: false,
          schemaMissing: missingSchema,
          error: missingSchema
            ? "Run supabase/migrations/20261112_delivery_partner_system.sql in Supabase SQL Editor to activate Delivery Management."
            : pErr.message,
        },
        { status: missingSchema ? 503 : 500 }
      );
    }

    const [ordersRes, codRes, ratingsRes, profilesRes] = await Promise.all([
      adminClient
        .from("orders")
        .select(
          "id, order_number, user_id, delivery_partner_id, order_type, status, delivery_stage, delivery_address_snapshot, grand_total, payment_status, payment_gateway, assigned_at, accepted_at, picked_up_at, out_for_delivery_at, delivered_at, cod_collected_amount, cod_collected_at, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(100),
      adminClient
        .from("cod_collections")
        .select("*")
        .order("created_at", { ascending: false }),
      adminClient
        .from("delivery_ratings")
        .select("*")
        .order("created_at", { ascending: false }),
      adminClient.from("profiles").select("id, full_name, email, phone_number"),
    ]);

    const partnerList = partners || [];
    const orders = ordersRes.data || [];
    const codRows = codRes.data || [];
    const ratings = ratingsRes.data || [];
    const profileMap = new Map((profilesRes.data || []).map((p) => [p.id, p]));
    const partnerMap = new Map(partnerList.map((dp) => [dp.id, dp]));
    const orderMap = new Map(orders.map((o) => [o.id, o]));

    const hydratedOrders = orders.map((ord) => {
      const cust = profileMap.get(ord.user_id);
      const dp = ord.delivery_partner_id ? partnerMap.get(ord.delivery_partner_id) : null;
      const snap = (ord.delivery_address_snapshot || {}) as Record<string, unknown>;
      const loc =
        (typeof snap.formatted_address === "string" && snap.formatted_address) ||
        [snap.area_street, snap.city].filter((x) => typeof x === "string" && x).join(", ") ||
        "Mumbai";
      return {
        ...ord,
        customerName: cust?.full_name || "Customer",
        customerEmail: cust?.email || "—",
        location: loc,
        partnerName: dp?.full_name || null,
        partnerCode: dp?.partner_code || null,
      };
    });

    // Build complete COD ledger including COD orders awaiting assignment or initial collection row
    const codByOrderId = new Map(codRows.map((c) => [c.order_id, c]));
    const codLedger = orders
      .filter((o) => o.payment_gateway === "cash_on_delivery" && !["cancelled", "refunded", "payment_failed"].includes(o.status))
      .map((ord) => {
        const ledger = codByOrderId.get(ord.id);
        const dpId = ledger?.delivery_partner_id || ord.delivery_partner_id;
        const dp = dpId ? partnerMap.get(dpId) : null;
        return {
          id: ledger?.id || ord.id,
          orderId: ord.id,
          orderNumber: ord.order_number,
          orderStatus: ord.status,
          deliveryPartnerId: dpId || null,
          partnerName: dp?.full_name || "Unassigned",
          partnerCode: dp?.partner_code || "—",
          expectedAmount: Number(ledger?.expected_amount ?? ord.grand_total) || 0,
          collectedAmount:
            ledger?.collected_amount !== undefined
              ? Number(ledger.collected_amount)
              : ord.payment_status === "captured"
              ? Number(ord.grand_total)
              : 0,
          status:
            ledger?.status ||
            (ord.payment_status === "captured" ? "collected" : "pending"),
          notes: ledger?.notes || "",
          collectedAt: ledger?.collected_at || ord.cod_collected_at || null,
          reconciledAt: ledger?.reconciled_at || null,
          createdAt: ord.created_at,
        };
      });

    const hydratedRatings = ratings.map((r) => {
      const cust = profileMap.get(r.customer_id);
      const dp = partnerMap.get(r.delivery_partner_id);
      const ord = orderMap.get(r.order_id);
      return {
        ...r,
        customerName: cust?.full_name || "Customer",
        customerEmail: cust?.email || "—",
        partnerName: dp?.full_name || "Delivery Partner",
        partnerCode: dp?.partner_code || "—",
        orderNumber: ord?.order_number || "Order",
      };
    });

    const pendingCodTotal = codLedger
      .filter((c) => c.status === "pending" || c.status === "partial_review")
      .reduce((acc, c) => acc + c.expectedAmount, 0);
    const collectedCodTotal = codLedger
      .filter((c) => c.status === "collected" || c.status === "reconciled")
      .reduce((acc, c) => acc + c.collectedAmount, 0);

    return NextResponse.json(
      {
        success: true,
        data: {
          partners: partnerList,
          orders: hydratedOrders,
          codLedger,
          ratings: hydratedRatings,
          codSummary: {
            pendingTotal: pendingCodTotal,
            collectedTotal: collectedCodTotal,
            unreconciledCount: codLedger.filter((c) => c.status === "collected" || c.status === "partial_review").length,
          },
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load delivery management data";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
