import { NextResponse } from "next/server";
import { isAdminAuthenticated, createSupabaseAdminClient } from "@/lib/adminAuth";
import { insertDeliveryAuditLog, isValidUuid } from "@/lib/deliveryAuth";
import { rejectCrossOrigin } from "@/lib/security";

export async function POST(req: Request) {
  try {
    const crossOriginError = rejectCrossOrigin(req);
    if (crossOriginError) return crossOriginError;

    const authenticated = await isAdminAuthenticated();
    if (!authenticated) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const fullName = typeof body?.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const phoneNumber = typeof body?.phoneNumber === "string" ? body.phoneNumber.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const city = typeof body?.city === "string" && body.city.trim() ? body.city.trim() : "Mumbai";
    const pincode = typeof body?.pincode === "string" && body.pincode.trim() ? body.pincode.trim() : "400050";
    const residentialAddress =
      typeof body?.residentialAddress === "string" ? body.residentialAddress.trim() : "";
    const vehicleType =
      typeof body?.vehicleType === "string" && body.vehicleType.trim()
        ? body.vehicleType.trim()
        : "Electric Scooter";
    const vehicleRegistration =
      typeof body?.vehicleRegistration === "string"
        ? body.vehicleRegistration.trim().toUpperCase()
        : "";

    if (!fullName || !email || !phoneNumber) {
      return NextResponse.json(
        { success: false, error: "Full name, email, and mobile number are required." },
        { status: 400 }
      );
    }

    const adminClient = createSupabaseAdminClient();

    // Find existing Auth user by email or create a new verified Auth user
    const { data: usersList } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
    let targetUser = usersList?.users?.find((u) => u.email?.toLowerCase() === email);

    if (!targetUser) {
      if (!password || password.length < 6) {
        return NextResponse.json(
          {
            success: false,
            error: "New partner account requires a password of at least 6 characters.",
          },
          { status: 400 }
        );
      }

      const { data: createdAuth, error: createErr } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          phone: phoneNumber,
          role: "delivery_partner",
        },
      });

      if (createErr || !createdAuth?.user) {
        return NextResponse.json(
          { success: false, error: createErr?.message || "Failed to create partner auth user." },
          { status: 400 }
        );
      }
      targetUser = createdAuth.user;
    }

    // Ensure profile row exists with delivery_partner role
    await adminClient.from("profiles").upsert({
      id: targetUser.id,
      full_name: fullName,
      email,
      phone_number: phoneNumber,
      role: "delivery_partner",
      updated_at: new Date().toISOString(),
    });

    const { data: existingPartner } = await adminClient
      .from("delivery_partners")
      .select("id")
      .eq("user_id", targetUser.id)
      .maybeSingle();

    if (existingPartner) {
      return NextResponse.json(
        { success: false, error: "This user is already registered as a delivery partner." },
        { status: 409 }
      );
    }

    const partnerCode = `FAS-DP-${Math.floor(1000 + Math.random() * 9000)}`;
    const { data: createdPartner, error: dpErr } = await adminClient
      .from("delivery_partners")
      .insert({
        user_id: targetUser.id,
        partner_code: partnerCode,
        full_name: fullName,
        phone_number: phoneNumber,
        email,
        residential_address: residentialAddress,
        city,
        pincode,
        vehicle_type: vehicleType,
        vehicle_registration: vehicleRegistration,
        account_status: "active",
        is_verified: true,
        is_online: true,
      })
      .select()
      .single();

    if (dpErr) {
      return NextResponse.json({ success: false, error: dpErr.message }, { status: 500 });
    }

    await insertDeliveryAuditLog(adminClient, {
      entityType: "delivery_partner",
      entityId: createdPartner.id,
      action: "partner_onboarded_by_admin",
      actorId: null,
      actorRole: "admin",
      metadata: { partnerCode, email },
    });

    return NextResponse.json({ success: true, partner: createdPartner }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create delivery partner";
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
    const partnerId = typeof body?.partnerId === "string" ? body.partnerId : "";
    if (!isValidUuid(partnerId)) {
      return NextResponse.json({ success: false, error: "Invalid partner ID." }, { status: 400 });
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (
      body.accountStatus === "active" ||
      body.accountStatus === "inactive" ||
      body.accountStatus === "suspended"
    ) {
      updates.account_status = body.accountStatus;
    }
    if (typeof body.isVerified === "boolean") {
      updates.is_verified = body.isVerified;
    }

    const adminClient = createSupabaseAdminClient();
    const { data: updated, error } = await adminClient
      .from("delivery_partners")
      .update(updates)
      .eq("id", partnerId)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    await insertDeliveryAuditLog(adminClient, {
      entityType: "delivery_partner",
      entityId: partnerId,
      action: "partner_status_updated_by_admin",
      actorId: null,
      actorRole: "admin",
      metadata: updates,
    });

    return NextResponse.json({ success: true, partner: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update partner";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
