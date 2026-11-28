import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { detectImageFromBuffer } from "@/lib/imageValidation";
import { enforceRateLimit, rejectCrossOrigin } from "@/lib/security";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  const crossOriginErr = rejectCrossOrigin(req);
  if (crossOriginErr) return crossOriginErr;

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ success: false, error: "Please sign in to upload a profile picture." }, { status: 401 });
  }

  const limited = await enforceRateLimit("customer-avatar", user.id, 10, 900);
  if (limited) return limited;

  const adminClient = createAdminClient();
  if (!adminClient) {
    return NextResponse.json({ success: false, error: "Avatar upload is temporarily unavailable." }, { status: 503 });
  }

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("avatar");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ success: false, error: "Please attach an image file." }, { status: 400 });
  }

  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json({ success: false, error: "Image must be under 5 MB in size." }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = detectImageFromBuffer(buffer);
  if (!detected) {
    return NextResponse.json(
      { success: false, error: "Unsupported or invalid image file. Upload valid JPG, PNG, or WebP images only." },
      { status: 400 }
    );
  }

  const filePath = `${user.id}/${Date.now()}.${detected.ext}`;
  const { error: uploadErr } = await adminClient.storage
    .from("avatars")
    .upload(filePath, buffer, {
      contentType: detected.mime,
      upsert: true,
    });

  if (uploadErr) {
    return NextResponse.json({ success: false, error: `Upload failed: ${uploadErr.message}` }, { status: 500 });
  }

  const {
    data: { publicUrl },
  } = adminClient.storage.from("avatars").getPublicUrl(filePath);

  const { error: profileErr } = await adminClient
    .from("profiles")
    .update({ avatar_url: publicUrl, updated_at: new Date().toISOString() })
    .eq("id", user.id);

  if (profileErr) {
    return NextResponse.json({ success: false, error: profileErr.message }, { status: 500 });
  }

  return NextResponse.json({ success: true, avatarUrl: publicUrl });
}
