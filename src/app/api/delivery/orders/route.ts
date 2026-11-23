import { NextResponse } from "next/server";
import { getAuthenticatedPartnerContext } from "@/lib/deliveryAuth";
import {
  getCachedAvailableOrders,
  setCachedAvailableOrders,
  calculateWaitTimeMinutes,
  determineUrgencyTier,
  sortOrdersFIFO,
  type QueueEnrichedOrder,
} from "@/lib/deliveryQueueCache";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getAuthenticatedPartnerContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;

  if (!ctx.partner) {
    return NextResponse.json(
      { success: false, error: "Forbidden: Not registered as a delivery partner." },
      { status: 403 }
    );
  }

  const { adminClient, partner } = ctx;
  const { data: orders, error: ordersErr } = await adminClient
    .from("orders")
    .select(
      "id, order_number, user_id, order_type, status, delivery_stage, delivery_address_snapshot, grand_total, item_total, payment_status, payment_gateway, delivery_otp, assigned_at, accepted_at, reached_restaurant_at, picked_up_at, out_for_delivery_at, reached_customer_at, delivered_at, cod_collected_amount, cod_collected_at, cooking_instructions, created_at"
    )
    .eq("delivery_partner_id", partner.id)
    .order("created_at", { ascending: false });

  if (ordersErr) {
    return NextResponse.json({ success: false, error: ordersErr.message }, { status: 500 });
  }

  const orderList = orders || [];
  const orderIds = orderList.map((o) => o.id);
  const customerIds = Array.from(new Set(orderList.map((o) => o.user_id)));

  const [itemsRes, codRes, ratingsRes, profilesRes, unreadRes] = await Promise.all([
    orderIds.length
      ? adminClient
          .from("order_items")
          .select("order_id, item_name, quantity, subtotal")
          .in("order_id", orderIds)
      : Promise.resolve({ data: [] }),
    orderIds.length
      ? adminClient
          .from("cod_collections")
          .select("order_id, expected_amount, collected_amount, status, collected_at, notes")
          .in("order_id", orderIds)
      : Promise.resolve({ data: [] }),
    orderIds.length
      ? adminClient
          .from("delivery_ratings")
          .select("order_id, rating, rating_label, review_text, created_at")
          .in("order_id", orderIds)
      : Promise.resolve({ data: [] }),
    customerIds.length
      ? adminClient.from("profiles").select("id, full_name, phone_number").in("id", customerIds)
      : Promise.resolve({ data: [] }),
    orderIds.length
      ? adminClient
          .from("order_messages")
          .select("order_id")
          .in("order_id", orderIds)
          .eq("sender_role", "customer")
          .eq("is_read", false)
      : Promise.resolve({ data: [] }),
  ]);

  const itemsByOrder = new Map<string, Array<{ item_name: string; quantity: number; subtotal: number }>>();
  for (const it of itemsRes.data || []) {
    const arr = itemsByOrder.get(it.order_id) || [];
    arr.push(it);
    itemsByOrder.set(it.order_id, arr);
  }

  const codByOrder = new Map((codRes.data || []).map((c) => [c.order_id, c]));
  const ratingByOrder = new Map((ratingsRes.data || []).map((r) => [r.order_id, r]));
  const profileById = new Map((profilesRes.data || []).map((p) => [p.id, p]));

  const unreadByOrder = new Map<string, number>();
  for (const m of unreadRes.data || []) {
    unreadByOrder.set(m.order_id, (unreadByOrder.get(m.order_id) || 0) + 1);
  }

  const enriched = orderList.map((ord) => {
    const snap = (ord.delivery_address_snapshot || {}) as Record<string, unknown>;
    const prof = profileById.get(ord.user_id);
    const isClosed = ["delivered", "cancelled", "refunded", "payment_failed"].includes(ord.status);

    const addressText =
      (typeof snap.formatted_address === "string" && snap.formatted_address) ||
      [snap.flat_building, snap.area_street, snap.city, snap.pincode]
        .filter((v) => typeof v === "string" && v)
        .join(", ") ||
      (typeof snap.address === "string" && snap.address) ||
      "Mumbai";

    return {
      ...ord,
      customerName:
        prof?.full_name ||
        (typeof snap.name === "string" && snap.name) ||
        "FASOO Customer",
      customerPhone: isClosed ? null : prof?.phone_number || null,
      addressText,
      items: itemsByOrder.get(ord.id) || [],
      codCollection: codByOrder.get(ord.id) || null,
      rating: ratingByOrder.get(ord.id) || null,
      unreadMessagesCount: unreadByOrder.get(ord.id) || 0,
    };
  });

  // Also load open unassigned food orders so active online riders can self-select / claim orders
  // Using 5-second in-memory time cache and strict FIFO queue priority
  let availableOrders: QueueEnrichedOrder[] = [];
  if (partner.account_status === "active") {
    const cached = getCachedAvailableOrders();
    if (cached) {
      availableOrders = cached;
    } else {
      // Query database with strict FIFO ordering (ascending: true -> oldest orders first)
      const { data: openOrders } = await adminClient
        .from("orders")
        .select(
          "id, order_number, user_id, order_type, status, delivery_stage, delivery_address_snapshot, grand_total, item_total, payment_status, payment_gateway, cooking_instructions, created_at"
        )
        .is("delivery_partner_id", null)
        .in("status", ["placed", "preparing", "ready_for_pickup"])
        .order("created_at", { ascending: true })
        .limit(50);

      const openList = openOrders || [];
      if (openList.length > 0) {
        const openIds = openList.map((o) => o.id);
        const openCustIds = Array.from(new Set(openList.map((o) => o.user_id)));
        const [openItemsRes, openProfilesRes] = await Promise.all([
          adminClient
            .from("order_items")
            .select("order_id, item_name, quantity, subtotal")
            .in("order_id", openIds),
          openCustIds.length
            ? adminClient.from("profiles").select("id, full_name").in("id", openCustIds)
            : Promise.resolve({ data: [] }),
        ]);

        const openItemsMap = new Map<string, Array<{ item_name: string; quantity: number; subtotal: number }>>();
        for (const it of openItemsRes.data || []) {
          const arr = openItemsMap.get(it.order_id) || [];
          arr.push(it);
          openItemsMap.set(it.order_id, arr);
        }
        const openProfMap = new Map((openProfilesRes.data || []).map((p) => [p.id, p]));

        const processed: QueueEnrichedOrder[] = openList.map((ord) => {
          const snap = (ord.delivery_address_snapshot || {}) as Record<string, unknown>;
          const prof = openProfMap.get(ord.user_id);
          const addressText =
            (typeof snap.formatted_address === "string" && snap.formatted_address) ||
            [snap.area_street, snap.city, snap.pincode]
              .filter((v) => typeof v === "string" && v)
              .join(", ") ||
            "Mumbai";

          const waitTimeMinutes = calculateWaitTimeMinutes(ord.created_at);
          const urgencyTier = determineUrgencyTier(waitTimeMinutes, ord.status);

          return {
            ...ord,
            customerName:
              prof?.full_name ||
              (typeof snap.name === "string" && snap.name) ||
              "FASOO Customer",
            addressText,
            items: openItemsMap.get(ord.id) || [],
            waitTimeMinutes,
            urgencyTier,
          };
        });

        // Sort by FIFO priority queue (critical wait times > ready_for_pickup > oldest created_at)
        const sorted = sortOrdersFIFO(processed);
        const sortedWithPositions = sorted.map((ord, idx) => ({
          ...ord,
          queuePosition: idx + 1,
        }));

        setCachedAvailableOrders(sortedWithPositions);
        availableOrders = sortedWithPositions;
      }
    }
  }

  return NextResponse.json(
    { success: true, orders: enriched, availableOrders },
    { headers: { "Cache-Control": "no-store" } }
  );
}
