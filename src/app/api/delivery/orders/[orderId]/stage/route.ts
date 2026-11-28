import { NextResponse } from "next/server";
import { enforceRateLimit, rejectCrossOrigin } from "@/lib/security";
import {
  getAuthenticatedPartnerContext,
  insertDeliveryAuditLog,
  insertOrderTrackingEvent,
  isValidUuid,
} from "@/lib/deliveryAuth";
import {
  canTransitionPartnerStage,
  DELIVERY_WORKFLOW_STEPS,
  DeliveryStage,
  mapStageToOrderStatus,
  OUT_OF_DUTY_MESSAGE,
} from "@/lib/deliveryWorkflow";

const STAGE_TIMESTAMP_COL: Record<string, string> = {
  accepted: "accepted_at",
  reached_restaurant: "reached_restaurant_at",
  picked_up: "picked_up_at",
  out_for_delivery: "out_for_delivery_at",
  reached_customer: "reached_customer_at",
  delivered: "delivered_at",
};

export async function POST(
  req: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const crossOriginErr = rejectCrossOrigin(req);
    if (crossOriginErr) return crossOriginErr;

    const { orderId } = await context.params;
    if (!isValidUuid(orderId)) {
      return NextResponse.json({ success: false, error: "Invalid order ID." }, { status: 400 });
    }

    const ctx = await getAuthenticatedPartnerContext();
    if ("errorResponse" in ctx) return ctx.errorResponse;
    if (!ctx.partner) {
      return NextResponse.json(
        { success: false, error: "Account is not a registered delivery partner." },
        { status: 403 }
      );
    }
    if (ctx.partner.account_status !== "active") {
      return NextResponse.json(
        { success: false, error: "Your delivery partner account is currently inactive." },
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
    const targetStage = typeof body?.targetStage === "string" ? body.targetStage.trim() : "";
    const otpInput = typeof body?.otp === "string" ? body.otp.trim() : "";

    const { data: order, error: orderErr } = await ctx.adminClient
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
    if (order.delivery_partner_id !== ctx.partner.id) {
      return NextResponse.json(
        { success: false, error: "Unauthorized: Order is not assigned to your account." },
        { status: 403 }
      );
    }
    if (["cancelled", "refunded", "payment_failed"].includes(order.status)) {
      return NextResponse.json(
        { success: false, error: "Cancelled or failed orders cannot be progressed." },
        { status: 400 }
      );
    }

    const currentStage = order.delivery_stage || "assigned";
    if (!canTransitionPartnerStage(currentStage, targetStage)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid workflow transition from "${currentStage}" to "${targetStage}".`,
        },
        { status: 400 }
      );
    }

    if (targetStage === "delivered") {
      if (order.payment_gateway === "cash_on_delivery" && order.payment_status !== "captured") {
        return NextResponse.json(
          {
            success: false,
            requiresCodCollection: true,
            error: "Collect Cash on Delivery payment and click Mark as Paid before marking delivered.",
          },
          { status: 400 }
        );
      }

      if (order.delivery_otp) {
        const otpLimited = await enforceRateLimit("delivery-otp", `${ctx.partner.id}:${orderId}`, 5, 900);
        if (otpLimited) return otpLimited;

        if (!otpInput || String(otpInput).trim() !== String(order.delivery_otp).trim()) {
          return NextResponse.json(
            { success: false, error: "Doorstep 4-digit OTP is required and must match the customer's verification code." },
            { status: 400 }
          );
        }
      }
    }

    const nowIso = new Date().toISOString();
    const mappedStatus = mapStageToOrderStatus(targetStage as DeliveryStage);
    const updatePayload: Record<string, unknown> = {
      delivery_stage: targetStage,
      status: mappedStatus,
      updated_at: nowIso,
    };

    const tsCol = STAGE_TIMESTAMP_COL[targetStage];
    if (tsCol) {
      updatePayload[tsCol] = nowIso;
    }

    const { data: updatedOrder, error: updateErr } = await ctx.adminClient
      .from("orders")
      .update(updatePayload)
      .eq("id", order.id)
      .select()
      .single();

    if (updateErr) {
      return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
    }

    const stageMeta = DELIVERY_WORKFLOW_STEPS.find((s) => s.key === targetStage);
    await insertOrderTrackingEvent(ctx.adminClient, {
      orderId: order.id,
      deliveryStage: targetStage,
      title: stageMeta?.customerTitle || targetStage,
      description: stageMeta?.customerSubtitle || `Delivery stage updated to ${targetStage}`,
      actorId: ctx.user.id,
      actorRole: "delivery_partner",
    });

    if (targetStage === "delivered") {
      const { count } = await ctx.adminClient
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("delivery_partner_id", ctx.partner.id)
        .eq("status", "delivered");

      await ctx.adminClient
        .from("delivery_partners")
        .update({
          completed_deliveries: count ?? ctx.partner.completed_deliveries + 1,
          updated_at: nowIso,
        })
        .eq("id", ctx.partner.id);

      // Check for pending referral redemption and reward the referrer
      try {
        const { data: pendingRedemption } = await ctx.adminClient
          .from("referral_redemptions")
          .select("*")
          .eq("order_id", order.id)
          .eq("status", "pending")
          .maybeSingle();

        if (pendingRedemption) {
          const rewardVoucherCode = `REWARD-150-${Math.floor(100000 + Math.random() * 900000)}`;

          await ctx.adminClient
            .from("referral_redemptions")
            .update({
              status: "rewarded",
              reward_voucher_code: rewardVoucherCode,
              rewarded_at: nowIso,
            })
            .eq("id", pendingRedemption.id);

          await ctx.adminClient
            .from("user_reward_vouchers")
            .insert({
              user_id: pendingRedemption.referrer_id,
              code: rewardVoucherCode,
              discount_amount: 150,
              min_order: 450,
              is_used: false,
            });

          const { data: referrerProfile } = await ctx.adminClient
            .from("user_referrals")
            .select("total_invited, total_earned")
            .eq("user_id", pendingRedemption.referrer_id)
            .maybeSingle();

          if (referrerProfile) {
            await ctx.adminClient
              .from("user_referrals")
              .update({
                total_invited: (referrerProfile.total_invited || 0) + 1,
                total_earned: (referrerProfile.total_earned || 0) + 150,
              })
              .eq("user_id", pendingRedemption.referrer_id);
          }
        }
      } catch (refRewardErr) {
        console.error("Referral delivery reward hook warning:", refRewardErr);
      }
    }

    await insertDeliveryAuditLog(ctx.adminClient, {
      entityType: "order",
      entityId: order.id,
      action: `delivery_stage_${targetStage}`,
      actorId: ctx.user.id,
      actorRole: "delivery_partner",
      metadata: {
        fromStage: currentStage,
        toStage: targetStage,
        partnerId: ctx.partner.id,
      },
    });

    return NextResponse.json({ success: true, order: updatedOrder });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update delivery stage";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
