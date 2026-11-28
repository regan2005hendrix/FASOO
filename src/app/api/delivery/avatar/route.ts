import { NextResponse } from "next/server";
import { getAuthenticatedPartnerContext, insertDeliveryAuditLog } from "@/lib/deliveryAuth";
import { detectImageFromBuffer } from "@/lib/imageValidation";
import { enforceRateLimit, rejectCrossOrigin } from "@/lib/security";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  const crossOriginErr = rejectCrossOrigin(req);
  if (crossOriginErr) return crossOriginErr;

  const ctx = await getAuthenticatedPartnerContext();
  if ("errorResponse" in ctx) return ctx.errorResponse;
  if (!ctx.partner) {
    return NextResponse.json(
      { success: false, error: "Account is not registered as a delivery partner." },
      { status: 403 }
    );
  }

  const limited = await enforceRateLimit("delivery-avatar", ctx.user.id, 10, 900);
  if (limited) return limited;

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("avatar");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ success: false, error: "Please attach an image file." }, { status: 400 });
  }

  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { success: false, error: "Image must be under 5 MB in size." },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectImageFromBuffer(buffer);
  if (!detected) {
    return NextResponse.json(
      { success: false, error: "Unsupported or invalid image file. Upload valid JPG, PNG, or WebP images only." },
      { status: 400 }
    );
  }

  const filePath = `delivery/${ctx.user.id}/${Date.now()}.${detected.ext}`;

  const { error: uploadError } = await ctx.adminClient.storage
    .from("avatars")
    .upload(filePath, buffer, {
      contentType: detected.mime,
      upsert: true,
    });

  if (uploadError) {
    return NextResponse.json(
      { success: false, error: `Upload failed: ${uploadError.message}` },
      { status: 500 }
    );
  }

  const {
    data: { publicUrl },
  } = ctx.adminClient.storage.from("avatars").getPublicUrl(filePath);

  const { error: updateErr } = await ctx.adminClient
    .from("delivery_partners")
    .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
    .eq("id", ctx.partner.id);

  if (updateErr) {
    return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
  }

  await ctx.adminClient
    .from("profiles")
    .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
    .eq("id", ctx.user.id);

  await insertDeliveryAuditLog(ctx.adminClient, {
    entityType: "delivery_partner",
    entityId: ctx.partner.id,
    action: "avatar_uploaded",
    actorId: ctx.user.id,
    actorRole: "delivery_partner",
    metadata: { filePath, size: file.size, type: file.type },
  });

  return NextResponse.json({ success: true, avatarUrl: publicUrl });
}
