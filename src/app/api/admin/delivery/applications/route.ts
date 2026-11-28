import { NextResponse } from "next/server";
import { isAdminAuthenticated, createSupabaseAdminClient } from "@/lib/adminAuth";
import { isValidUuid } from "@/lib/deliveryAuth";
import { rejectCrossOrigin } from "@/lib/security";

export const dynamic = "force-dynamic";

export interface AdminPartnerApplicationItem {
  id: string;
  entityId: string;
  referenceCode: string;
  partnerType: "kitchen" | "delivery";
  roleLabel: string;
  status: "pending" | "approved" | "rejected";
  fullName: string;
  email: string;
  phone: string;
  city: string;
  kitchenName: string;
  fssaiNumber: string;
  vehicleType: string;
  vehicleRegistration: string;
  notes: string;
  submittedAt: string;
  reviewedAt: string | null;
}

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated();
    if (!authenticated) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const adminClient = createSupabaseAdminClient();
    const { data, error } = await adminClient
      .from("delivery_audit_logs")
      .select("id, entity_id, action, metadata, created_at")
      .eq("entity_type", "partner_application")
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const applications: AdminPartnerApplicationItem[] = (data || []).map((row) => {
      const m = (row.metadata || {}) as Record<string, unknown>;
      const partnerType =
        m.partnerType === "kitchen" || row.action === "gourmet_kitchen_application"
          ? "kitchen"
          : "delivery";
      const rawStatus = typeof m.status === "string" ? m.status : "pending";
      const status: "pending" | "approved" | "rejected" =
        rawStatus === "approved" || rawStatus === "rejected" ? rawStatus : "pending";

      return {
        id: row.id,
        entityId: row.entity_id,
        referenceCode:
          typeof m.referenceCode === "string"
            ? m.referenceCode
            : `FASOO-APP-${String(row.entity_id).slice(0, 6).toUpperCase()}`,
        partnerType,
        roleLabel:
          typeof m.roleLabel === "string"
            ? m.roleLabel
            : partnerType === "kitchen"
            ? "Gourmet Kitchen Partner"
            : "Delivery Partner",
        status,
        fullName: typeof m.fullName === "string" ? m.fullName : "Applicant",
        email: typeof m.email === "string" ? m.email : "—",
        phone: typeof m.phone === "string" ? m.phone : "—",
        city: typeof m.city === "string" ? m.city : "Mumbai",
        kitchenName: typeof m.kitchenName === "string" ? m.kitchenName : "",
        fssaiNumber: typeof m.fssaiNumber === "string" ? m.fssaiNumber : "",
        vehicleType: typeof m.vehicleType === "string" ? m.vehicleType : "",
        vehicleRegistration: typeof m.vehicleRegistration === "string" ? m.vehicleRegistration : "",
        notes: typeof m.notes === "string" ? m.notes : "",
        submittedAt: typeof m.submittedAt === "string" ? m.submittedAt : row.created_at,
        reviewedAt: typeof m.reviewedAt === "string" ? m.reviewedAt : null,
      };
    });

    return NextResponse.json(
      { success: true, applications },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load partner applications";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const crossOriginError = rejectCrossOrigin(req);
    if (crossOriginError) return crossOriginError;

    const authenticated = await isAdminAuthenticated();
    if (!authenticated) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const id = typeof body?.id === "string" ? body.id : "";
    const status = body?.status;

    if (!isValidUuid(id) || !["pending", "approved", "rejected"].includes(status)) {
      return NextResponse.json(
        { success: false, error: "Valid application ID and status are required." },
        { status: 400 }
      );
    }

    const adminClient = createSupabaseAdminClient();
    const { data: existing, error: fetchErr } = await adminClient
      .from("delivery_audit_logs")
      .select("id, metadata")
      .eq("id", id)
      .eq("entity_type", "partner_application")
      .maybeSingle();

    if (fetchErr) {
      return NextResponse.json({ success: false, error: fetchErr.message }, { status: 500 });
    }
    if (!existing) {
      return NextResponse.json({ success: false, error: "Application not found." }, { status: 404 });
    }

    const currentMeta = (existing.metadata as Record<string, unknown>) || {};
    const currentStatus = typeof currentMeta.status === "string" ? currentMeta.status : "pending";
    if (currentStatus !== "pending") {
      return NextResponse.json(
        {
          success: false,
          error: `This application was already marked "${currentStatus}" and moved out of Pending Requests.`,
        },
        { status: 409 }
      );
    }

    const updatedMeta = {
      ...currentMeta,
      status,
      reviewedAt: new Date().toISOString(),
      reviewedBy: "regan_admin_hq",
    };

    const { error: updErr } = await adminClient
      .from("delivery_audit_logs")
      .update({ metadata: updatedMeta })
      .eq("id", id);

    if (updErr) {
      return NextResponse.json({ success: false, error: updErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, status });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update application status";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
