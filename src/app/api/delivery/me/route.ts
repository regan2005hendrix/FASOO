import { NextResponse } from "next/server";
import {
  getAuthenticatedPartnerContext,
  insertDeliveryAuditLog,
} from "@/lib/deliveryAuth";
import { enforceRateLimit, rejectCrossOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function getIstParts(dateInput: Date | string) {
  const ms =
    (typeof dateInput === "string" ? new Date(dateInput).getTime() : dateInput.getTime()) +
    IST_OFFSET_MS;
  const d = new Date(ms);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth();
  const day = d.getUTCDate();
  const dayOfWeek = d.getUTCDay();
  const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { year, month, day, dayOfWeek, dateKey };
}

export async function GET() {
  const ctx = await getAuthenticatedPartnerContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;

  if (!ctx.partner) {
    return NextResponse.json(
      {
        success: true,
        isRegisteredPartner: false,
        userEmail: ctx.user.email || "",
        partner: null,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const { adminClient, partner } = ctx;
  const [ordersRes, ratingsRes, codRes] = await Promise.all([
    adminClient
      .from("orders")
      .select(
        "id, order_number, status, delivery_stage, grand_total, payment_gateway, payment_status, assigned_at, accepted_at, delivered_at, created_at"
      )
      .eq("delivery_partner_id", partner.id)
      .order("created_at", { ascending: false }),
    adminClient
      .from("delivery_ratings")
      .select("id, order_id, rating, rating_label, review_text, is_flagged, created_at")
      .eq("delivery_partner_id", partner.id)
      .order("created_at", { ascending: false }),
    adminClient
      .from("cod_collections")
      .select("id, order_id, expected_amount, collected_amount, status, collected_at, created_at")
      .eq("delivery_partner_id", partner.id)
      .order("created_at", { ascending: false }),
  ]);

  const orders = ordersRes.data || [];
  const ratings = ratingsRes.data || [];
  const codRows = codRes.data || [];

  const now = new Date();
  const todayIst = getIstParts(now);

  const dailySlots: Array<{ dateKey: string; label: string; completed: number; codCollected: number }> = [];
  const weekKeySet = new Set<string>();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const dt = new Date(now.getTime() - offset * 24 * 60 * 60 * 1000);
    const p = getIstParts(dt);
    weekKeySet.add(p.dateKey);
    dailySlots.push({
      dateKey: p.dateKey,
      label: `${DAY_NAMES[p.dayOfWeek]} ${String(p.day).padStart(2, "0")}`,
      completed: 0,
      codCollected: 0,
    });
  }
  const dailyMap = new Map(dailySlots.map((s) => [s.dateKey, s]));

  const monthlyTrend = MONTH_NAMES.map((label) => ({ label, completed: 0, codCollected: 0 }));

  const totalAssignedOrders = orders.length;
  let totalAcceptedOrders = 0;
  let awaitingPickupOrders = 0;
  let activeDeliveries = 0;
  let completedDeliveries = 0;
  let cancelledDeliveries = 0;
  let completedToday = 0;
  let completedThisWeek = 0;
  let completedThisMonth = 0;
  let totalDurationMins = 0;
  let durationSampleCount = 0;

  for (const ord of orders) {
    const stage = (ord.delivery_stage || ord.status || "placed").toLowerCase();
    const isCancelled = ["cancelled", "refunded", "payment_failed"].includes(ord.status);
    const isDelivered = ord.status === "delivered" || stage === "delivered";

    if (ord.accepted_at || ["accepted", "reached_restaurant", "picked_up", "out_for_delivery", "reached_customer", "delivered"].includes(stage)) {
      totalAcceptedOrders += 1;
    }

    if (isCancelled) {
      cancelledDeliveries += 1;
      continue;
    }

    if (isDelivered) {
      completedDeliveries += 1;
      const doneAt = ord.delivered_at || ord.created_at;
      const parts = getIstParts(doneAt);
      if (parts.dateKey === todayIst.dateKey) completedToday += 1;
      if (weekKeySet.has(parts.dateKey)) {
        completedThisWeek += 1;
        const slot = dailyMap.get(parts.dateKey);
        if (slot) slot.completed += 1;
      }
      if (parts.year === todayIst.year && parts.month === todayIst.month) {
        completedThisMonth += 1;
      }
      if (parts.year === todayIst.year) {
        monthlyTrend[parts.month].completed += 1;
      }

      const startIso = ord.accepted_at || ord.assigned_at;
      if (startIso && ord.delivered_at) {
        const diffMins = (new Date(ord.delivered_at).getTime() - new Date(startIso).getTime()) / 60000;
        if (diffMins > 0 && diffMins < 240) {
          totalDurationMins += diffMins;
          durationSampleCount += 1;
        }
      }
      continue;
    }

    activeDeliveries += 1;
    if (["assigned", "accepted", "reached_restaurant"].includes(stage)) {
      awaitingPickupOrders += 1;
    }
  }

  // COD aggregates
  let pendingCodCount = 0;
  let pendingCodAmount = 0;
  let collectedCodCount = 0;
  let collectedCodAmount = 0;

  for (const cod of codRows) {
    if (cod.status === "collected" || cod.status === "reconciled") {
      collectedCodCount += 1;
      const amt = Number(cod.collected_amount) || 0;
      collectedCodAmount += amt;
      if (cod.collected_at) {
        const p = getIstParts(cod.collected_at);
        const slot = dailyMap.get(p.dateKey);
        if (slot) slot.codCollected += amt;
        if (p.year === todayIst.year) {
          monthlyTrend[p.month].codCollected += amt;
        }
      }
    } else {
      pendingCodCount += 1;
      pendingCodAmount += Number(cod.expected_amount) || 0;
    }
  }

  // Also include assigned COD orders without a cod_collections row yet
  const codOrderIds = new Set(codRows.map((c) => c.order_id));
  for (const ord of orders) {
    if (
      ord.payment_gateway === "cash_on_delivery" &&
      !codOrderIds.has(ord.id) &&
      !["cancelled", "refunded", "payment_failed"].includes(ord.status)
    ) {
      if (ord.payment_status === "captured") {
        collectedCodCount += 1;
        collectedCodAmount += Number(ord.grand_total) || 0;
      } else {
        pendingCodCount += 1;
        pendingCodAmount += Number(ord.grand_total) || 0;
      }
    }
  }

  // Rating breakdown calculated strictly from submitted delivery_ratings rows
  const ratingCounts: Record<1 | 2 | 3 | 4 | 5, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let ratingSum = 0;
  for (const r of ratings) {
    const star = Number(r.rating) as 1 | 2 | 3 | 4 | 5;
    if (star >= 1 && star <= 5) {
      ratingCounts[star] += 1;
      ratingSum += star;
    }
  }
  const totalReviews = ratings.length;
  const averageRating = totalReviews > 0 ? Number((ratingSum / totalReviews).toFixed(2)) : 0;
  const avgDeliveryMinutes =
    durationSampleCount > 0 ? Math.round(totalDurationMins / durationSampleCount) : null;

  return NextResponse.json(
    {
      success: true,
      isRegisteredPartner: true,
      partner,
      stats: {
        totalAssignedOrders,
        totalAcceptedOrders,
        awaitingPickupOrders,
        activeDeliveries,
        completedDeliveries,
        cancelledDeliveries,
        completedToday,
        completedThisWeek,
        completedThisMonth,
        averageRating,
        totalReviews,
        ratingBreakdown: ratingCounts,
        pendingCodCount,
        pendingCodAmount,
        collectedCodCount,
        collectedCodAmount,
        avgDeliveryMinutes,
      },
      charts: {
        dailyLast7: dailySlots.map(({ label, completed, codCollected }) => ({
          label,
          completed,
          codCollected,
        })),
        monthlyTrend,
      },
      reviews: ratings,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function PATCH(req: Request) {
  const crossOriginError = rejectCrossOrigin(req);
  if (crossOriginError) return crossOriginError;

  const ctx = await getAuthenticatedPartnerContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;
  if (!ctx.partner) {
    return NextResponse.json(
      { success: false, error: "Your account is not registered as a delivery partner." },
      { status: 403 }
    );
  }

  const rateLimitError = await enforceRateLimit("delivery-profile-update", ctx.partner.id, 20, 60);
  if (rateLimitError) return rateLimitError;

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ success: false, error: "Invalid request body." }, { status: 400 });
  }

  // Strictly reject attempts to self-modify protected fields
  if ("role" in body || "account_status" in body || "is_verified" in body || "avg_rating" in body) {
    return NextResponse.json(
      { success: false, error: "Partners cannot modify role, account status, or ratings." },
      { status: 403 }
    );
  }

  const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (typeof body.fullName === "string" && body.fullName.trim().length >= 2) {
    updates.full_name = body.fullName.trim().slice(0, 120);
  }
  if (typeof body.phoneNumber === "string" && body.phoneNumber.trim().length >= 8) {
    updates.phone_number = body.phoneNumber.trim().slice(0, 24);
  }
  if (typeof body.residentialAddress === "string") {
    updates.residential_address = body.residentialAddress.trim().slice(0, 300);
  }
  if (typeof body.city === "string" && body.city.trim()) {
    updates.city = body.city.trim().slice(0, 60);
  }
  if (typeof body.pincode === "string" && body.pincode.trim()) {
    updates.pincode = body.pincode.trim().slice(0, 12);
  }
  if (typeof body.vehicleType === "string" && body.vehicleType.trim()) {
    updates.vehicle_type = body.vehicleType.trim().slice(0, 40);
  }
  if (typeof body.vehicleRegistration === "string") {
    updates.vehicle_registration = body.vehicleRegistration.trim().toUpperCase().slice(0, 32);
  }
  if (typeof body.isOnline === "boolean") {
    updates.is_online = body.isOnline;
  }

  const { data: updated, error } = await ctx.adminClient
    .from("delivery_partners")
    .update(updates)
    .eq("id", ctx.partner.id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }

  // Sync display name / phone to profiles
  const profileSync: Record<string, string> = {};
  if (typeof updates.full_name === "string") profileSync.full_name = updates.full_name;
  if (typeof updates.phone_number === "string") profileSync.phone_number = updates.phone_number;
  if (Object.keys(profileSync).length > 0) {
    await ctx.adminClient.from("profiles").update(profileSync).eq("id", ctx.user.id);
  }

  await insertDeliveryAuditLog(ctx.adminClient, {
    entityType: "delivery_partner",
    entityId: ctx.partner.id,
    action: "partner_profile_updated",
    actorId: ctx.user.id,
    actorRole: "delivery_partner",
    metadata: { updatedKeys: Object.keys(updates) },
  });

  return NextResponse.json({ success: true, partner: updated });
}
