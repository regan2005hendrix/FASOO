import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/adminAuth";
import { isValidUuid } from "@/lib/deliveryAuth";
import { enforceRateLimit, rejectCrossOrigin, requestIp } from "@/lib/security";

export const dynamic = "force-dynamic";

async function authorizeParticipant(orderId: string) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      errorResponse: NextResponse.json({ success: false, error: "Sign in required." }, { status: 401 }),
    };
  }
  if (!isValidUuid(orderId)) {
    return {
      errorResponse: NextResponse.json({ success: false, error: "Invalid order ID." }, { status: 400 }),
    };
  }

  const adminClient = createSupabaseAdminClient();
  const { data: order, error: orderErr } = await adminClient
    .from("orders")
    .select("id, user_id, delivery_partner_id, status")
    .eq("id", orderId)
    .maybeSingle();

  if (orderErr) {
    return {
      errorResponse: NextResponse.json({ success: false, error: orderErr.message }, { status: 500 }),
    };
  }
  if (!order) {
    return {
      errorResponse: NextResponse.json({ success: false, error: "Order not found." }, { status: 404 }),
    };
  }

  if (order.user_id === user.id) {
    return { user, order, role: "customer" as const, adminClient };
  }

  if (order.delivery_partner_id) {
    const { data: partner } = await adminClient
      .from("delivery_partners")
      .select("id, user_id")
      .eq("id", order.delivery_partner_id)
      .maybeSingle();

    if (partner && partner.user_id === user.id) {
      return { user, order, role: "delivery_partner" as const, adminClient };
    }
  }

  return {
    errorResponse: NextResponse.json(
      { success: false, error: "Only the customer and assigned delivery partner can access this chat." },
      { status: 403 }
    ),
  };
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await context.params;
    const auth = await authorizeParticipant(orderId);
    if ("errorResponse" in auth) return auth.errorResponse;

    const { data: messages, error } = await auth.adminClient
      .from("order_messages")
      .select("id, order_id, sender_id, sender_role, message_text, is_read, created_at")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { success: true, messages: messages || [], viewerRole: auth.role },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch chat messages";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const crossOriginError = rejectCrossOrigin(req);
    if (crossOriginError) return crossOriginError;

    const { orderId } = await context.params;
    const rateLimitError = await enforceRateLimit(
      "order-messages",
      `${requestIp(req)}:${orderId}`,
      30,
      60
    );
    if (rateLimitError) return rateLimitError;

    const auth = await authorizeParticipant(orderId);
    if ("errorResponse" in auth) return auth.errorResponse;

    if (!auth.order.delivery_partner_id) {
      return NextResponse.json(
        { success: false, error: "Chat is available after a delivery partner is assigned." },
        { status: 400 }
      );
    }

    if (["cancelled", "refunded", "payment_failed"].includes(auth.order.status)) {
      return NextResponse.json(
        { success: false, error: "Messaging is closed for cancelled or failed orders." },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => null);
    const messageText = typeof body?.messageText === "string" ? body.messageText.trim() : "";
    if (!messageText || messageText.length > 1000) {
      return NextResponse.json(
        { success: false, error: "Message must be between 1 and 1000 characters." },
        { status: 400 }
      );
    }

    const { data: inserted, error } = await auth.adminClient
      .from("order_messages")
      .insert({
        order_id: orderId,
        sender_id: auth.user.id,
        sender_role: auth.role,
        message_text: messageText,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: inserted }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to send message";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(
  _req: Request,
  context: { params: Promise<{ orderId: string }> }
) {
  try {
    const { orderId } = await context.params;
    const auth = await authorizeParticipant(orderId);
    if ("errorResponse" in auth) return auth.errorResponse;

    const oppositeRole = auth.role === "customer" ? "delivery_partner" : "customer";
    await auth.adminClient
      .from("order_messages")
      .update({ is_read: true })
      .eq("order_id", orderId)
      .eq("sender_role", oppositeRole)
      .eq("is_read", false);

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to mark messages read";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
