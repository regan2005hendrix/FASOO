import { NextResponse } from "next/server";
import type { User, SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/adminAuth";

export interface DeliveryPartnerRecord {
  id: string;
  user_id: string;
  partner_code: string;
  full_name: string;
  avatar_url: string | null;
  phone_number: string;
  email: string;
  residential_address: string;
  city: string;
  pincode: string;
  vehicle_type: string;
  vehicle_registration: string;
  account_status: "active" | "inactive" | "suspended";
  is_online: boolean;
  is_verified: boolean;
  avg_rating: number;
  total_reviews: number;
  completed_deliveries: number;
  cancelled_deliveries: number;
  joined_at: string;
  created_at: string;
  updated_at: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value);
}

/**
 * Authenticates the logged-in user and resolves their delivery_partners profile server-side.
 */
export async function getAuthenticatedPartnerContext(): Promise<
  | { errorResponse: NextResponse }
  | { user: User; partner: DeliveryPartnerRecord | null; adminClient: SupabaseClient }
> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      errorResponse: NextResponse.json(
        { success: false, error: "Authentication required. Please sign in." },
        { status: 401 }
      ),
    };
  }

  const adminClient = createSupabaseAdminClient();
  const { data: partner, error: partnerErr } = await adminClient
    .from("delivery_partners")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();

  if (partnerErr) {
    const missingSchema = partnerErr.message.includes("schema cache") || partnerErr.message.includes("does not exist");
    return {
      errorResponse: NextResponse.json(
        {
          success: false,
          schemaMissing: missingSchema,
          error: missingSchema
            ? "Delivery partner database migration (20261112_delivery_partner_system.sql) is not applied yet."
            : partnerErr.message,
        },
        { status: 500 }
      ),
    };
  }

  return {
    user,
    partner: (partner as DeliveryPartnerRecord | null) ?? null,
    adminClient,
  };
}

/**
 * Appends a tracking event entry to order_tracking_events for customer and admin visibility.
 */
export async function insertOrderTrackingEvent(
  adminClient: SupabaseClient,
  params: {
    orderId: string;
    deliveryStage: string;
    title: string;
    description: string;
    actorId: string | null;
    actorRole: string;
  }
) {
  await adminClient.from("order_tracking_events").insert({
    order_id: params.orderId,
    delivery_stage: params.deliveryStage,
    title: params.title,
    description: params.description,
    actor_id: params.actorId,
    actor_role: params.actorRole,
  });
}

/**
 * Appends an immutable security audit record into delivery_audit_logs.
 */
export async function insertDeliveryAuditLog(
  adminClient: SupabaseClient,
  params: {
    entityType: string;
    entityId: string;
    action: string;
    actorId: string | null;
    actorRole: string;
    metadata?: Record<string, unknown>;
  }
) {
  await adminClient.from("delivery_audit_logs").insert({
    entity_type: params.entityType,
    entity_id: params.entityId,
    action: params.action,
    actor_id: params.actorId,
    actor_role: params.actorRole,
    metadata: params.metadata || {},
  });
}
