import { enforceRateLimit, escapeHtml, rejectCrossOrigin, requestIp } from "@/lib/security";
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/adminAuth";
import { insertDeliveryAuditLog } from "@/lib/deliveryAuth";

export async function POST(req: Request) {
  try {
    const originError = rejectCrossOrigin(req);
    if (originError) return originError;
    const limited = await enforceRateLimit("partner-application", requestIp(req), 10, 900);
    if (limited) return limited;
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ success: false, error: "Invalid request payload." }, { status: 400 });
    }

    const partnerType = body.partnerType === "kitchen" ? "kitchen" : body.partnerType === "delivery" ? "delivery" : "";
    const fullName = typeof body.fullName === "string" ? body.fullName.trim().slice(0, 120) : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 180) : "";
    const phone = typeof body.phone === "string" ? body.phone.trim().slice(0, 24) : "";
    const city = typeof body.city === "string" && body.city.trim() ? body.city.trim().slice(0, 60) : "Mumbai";
    const kitchenName = typeof body.kitchenName === "string" ? body.kitchenName.trim().slice(0, 120) : "";
    const fssaiNumber = typeof body.fssaiNumber === "string" ? body.fssaiNumber.trim().slice(0, 32) : "";
    const vehicleType = typeof body.vehicleType === "string" ? body.vehicleType.trim().slice(0, 60) : "";
    const vehicleRegistration =
      typeof body.vehicleRegistration === "string"
        ? body.vehicleRegistration.trim().toUpperCase().slice(0, 32)
        : "";
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 400) : "";

    if (!partnerType) {
      return NextResponse.json(
        { success: false, error: "Select Gourmet Kitchen Partner or Delivery Partner." },
        { status: 400 }
      );
    }
    if (fullName.length < 2 || !/^\S+@[^\s@]+\.[^\s@]+$/.test(email) || phone.length < 8) {
      return NextResponse.json(
        { success: false, error: "Valid full name, email address, and mobile number are required." },
        { status: 400 }
      );
    }
    if (partnerType === "kitchen" && kitchenName.length < 2) {
      return NextResponse.json(
        { success: false, error: "Kitchen / Brand name is required for Gourmet Kitchen applications." },
        { status: 400 }
      );
    }

    const plateRequired =
      partnerType === "delivery" &&
      vehicleType !== "Bicycle" &&
      vehicleType !== "Electric Bicycle";
    if (plateRequired && !/^[A-Z]{2}-\d{2}-[A-Z]{1,2}-\d{4}$/.test(vehicleRegistration)) {
      return NextResponse.json(
        {
          success: false,
          error:
            "Enter a valid vehicle registration number in XX-00-XX-0000 format (e.g. MH-02-AB-1234).",
        },
        { status: 400 }
      );
    }

    const emailLimit = await enforceRateLimit("partner-email", email, 3, 3600);
    if (emailLimit) return emailLimit;
    const adminClient = createSupabaseAdminClient();
    const roleLabel = partnerType === "kitchen" ? "Gourmet Kitchen Partner" : "Delivery Partner";

    // Prevent duplicate submissions from the same email or mobile number for the same program track
    const normDigits = phone.replace(/\D/g, "").slice(-10);
    const { data: priorApps } = await adminClient
      .from("delivery_audit_logs")
      .select("entity_id, metadata")
      .eq("entity_type", "partner_application")
      .limit(500);

    const existingDup = (priorApps || []).find((row) => {
      const m = (row.metadata || {}) as Record<string, unknown>;
      if (m.partnerType !== partnerType) return false;
      const prevEmail = typeof m.email === "string" ? m.email.trim().toLowerCase() : "";
      const prevDigits = typeof m.phone === "string" ? m.phone.replace(/\D/g, "").slice(-10) : "";
      const emailMatch = prevEmail === email;
      const phoneMatch = normDigits.length >= 8 && prevDigits === normDigits;
      return emailMatch || phoneMatch;
    });

    if (existingDup) {
      const m = (existingDup.metadata || {}) as Record<string, unknown>;
      const existingRef =
        typeof m.referenceCode === "string"
          ? m.referenceCode
          : `FASOO-APP-${String(existingDup.entity_id).slice(0, 6).toUpperCase()}`;
      return NextResponse.json(
        {
          success: false,
          alreadySubmitted: true,
          referenceCode: existingRef,
          roleLabel,
          error: "You have already submitted an application for this program. We will reach out to you shortly.",
        },
        { status: 409 }
      );
    }

    const applicationId = randomUUID();
    const referenceCode = `FASOO-APP-${applicationId.slice(0, 6).toUpperCase()}`;

    await insertDeliveryAuditLog(adminClient, {
      entityType: "partner_application",
      entityId: applicationId,
      action: partnerType === "kitchen" ? "gourmet_kitchen_application" : "delivery_partner_application",
      actorId: null,
      actorRole: "applicant",
      metadata: {
        referenceCode,
        partnerType,
        roleLabel,
        status: "pending",
        fullName,
        email,
        phone,
        city,
        ...(partnerType === "kitchen"
          ? { kitchenName, fssaiNumber }
          : { vehicleType: vehicleType || "Electric Scooter", vehicleRegistration }),
        notes,
        submittedAt: new Date().toISOString(),
      },
    });

    // Send real confirmation email if RESEND_API_KEY is configured in environment
    let emailSent = false;
    let emailProviderError = "";
    const resendKey = process.env.RESEND_API_KEY?.trim();
    if (resendKey) {
      try {
        const fromAddress = process.env.RESEND_FROM_EMAIL?.trim() || "FASOO Partner Desk <onboarding@resend.dev>";
        const htmlBody = `
          <div style="font-family:system-ui,sans-serif;color:#0A1068;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px;">
            <h2 style="margin:0 0 8px;">FASOO Partner Application Confirmed</h2>
            <p style="margin:0 0 16px;color:#475569;">Reference Code: <strong>${referenceCode}</strong></p>
            <p>Hi ${escapeHtml(fullName)},</p>
            <p>We received your application to join FASOO as a <strong>${roleLabel}</strong> in <strong>${escapeHtml(city)}</strong>.</p>
            <ul style="line-height:1.6;">
              <li><strong>Applicant:</strong> ${escapeHtml(fullName)} (${escapeHtml(email)} · ${escapeHtml(phone)})</li>
              ${
                partnerType === "kitchen"
                  ? `<li><strong>Kitchen:</strong> ${escapeHtml(kitchenName)}${fssaiNumber ? ` · FSSAI: ${escapeHtml(fssaiNumber)}` : ""}</li>`
                  : `<li><strong>Vehicle:</strong> ${escapeHtml(vehicleType || "Two-Wheeler")}${vehicleRegistration ? ` (${escapeHtml(vehicleRegistration)})` : ""}</li>`
              }
            </ul>
            <p>Our onboarding desk will review your details and reach out with activation steps.</p>
          </div>
        `;

        const mailRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromAddress,
            to: [email],
            cc: ["regan2005hendrix@gmail.com"],
            subject: `[${referenceCode}] FASOO ${roleLabel} Application Confirmation`,
            html: htmlBody,
          }),
        });
        emailSent = mailRes.ok;
        if (!mailRes.ok) {
          emailProviderError = `Email service returned HTTP ${mailRes.status}`;
        }
      } catch (mailErr: unknown) {
        emailProviderError = mailErr instanceof Error ? mailErr.message : "Email dispatch failed";
      }
    }

    const mailSubject = encodeURIComponent(`[${referenceCode}] FASOO ${roleLabel} Application - ${fullName}`);
    const mailBody = encodeURIComponent(
      `Reference: ${referenceCode}\nProgram: ${roleLabel}\nName: ${fullName}\nEmail: ${email}\nPhone: ${phone}\nCity: ${city}\n` +
        (partnerType === "kitchen"
          ? `Kitchen Name: ${kitchenName}\nFSSAI Number: ${fssaiNumber || "Pending"}\n`
          : `Vehicle: ${vehicleType || "Two-Wheeler"} ${vehicleRegistration}\n`) +
        (notes ? `Notes: ${notes}\n` : "")
    );
    const mailtoUrl = `mailto:regan2005hendrix@gmail.com?subject=${mailSubject}&body=${mailBody}`;

    return NextResponse.json(
      {
        success: true,
        referenceCode,
        roleLabel,
        emailSent,
        emailProviderError: emailSent ? undefined : emailProviderError || "SMTP/Resend key not configured",
        mailtoUrl,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to submit partner application";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
