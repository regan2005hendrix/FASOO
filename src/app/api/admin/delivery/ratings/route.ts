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
    const ratingId = typeof body?.ratingId === "string" ? body.ratingId : "";
    const isFlagged = typeof body?.isFlagged === "boolean" ? body.isFlagged : false;
    const adminNotes = typeof body?.adminNotes === "string" ? body.adminNotes.trim().slice(0, 500) : "";

    if (!isValidUuid(ratingId)) {
      return NextResponse.json({ success: false, error: "Invalid rating ID." }, { status: 400 });
    }

    const adminClient = createSupabaseAdminClient();
    const { data: updated, error } = await adminClient
      .from("delivery_ratings")
      .update({
        is_flagged: isFlagged,
        admin_notes: adminNotes,
      })
      .eq("id", ratingId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    await insertDeliveryAuditLog(adminClient, {
      entityType: "delivery_rating",
      entityId: ratingId,
      action: isFlagged ? "rating_flagged_for_review" : "rating_cleared_by_admin",
      actorId: null,
      actorRole: "admin",
      metadata: { isFlagged, adminNotes },
    });

    return NextResponse.json({ success: true, rating: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update rating flag";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
