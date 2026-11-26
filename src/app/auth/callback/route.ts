import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sanitizeInternalRedirect } from "@/lib/redirects";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

function buildRedirectUrl(origin: string, path: string, queryKey?: string, queryValue?: string): string {
  const url = new URL(path, origin);
  if (queryKey && queryValue) {
    url.searchParams.set(queryKey, queryValue);
  }
  return url.toString();
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const otpType = searchParams.get("type");
  const errorDescription = searchParams.get("error_description");
  const next = sanitizeInternalRedirect(searchParams.get("next"));

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(buildRedirectUrl(origin, next));
      }
      if (next.startsWith("/reset-password")) {
        return NextResponse.redirect(buildRedirectUrl(origin, "/reset-password", "error_description", error.message));
      }
    } catch {
      // Fall through to error redirect below.
    }
  }

  if (tokenHash && otpType && ALLOWED_OTP_TYPES.has(otpType as EmailOtpType)) {
    const targetPath = otpType === "recovery" && next === "/" ? "/reset-password" : next;
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: otpType as EmailOtpType,
      });
      if (!error) {
        return NextResponse.redirect(buildRedirectUrl(origin, targetPath));
      }
      return NextResponse.redirect(buildRedirectUrl(origin, targetPath, "error_description", error.message));
    } catch {
      return NextResponse.redirect(
        buildRedirectUrl(origin, targetPath, "error_description", "Unable to verify link. Please request a new one.")
      );
    }
  }

  if (errorDescription) {
    return NextResponse.redirect(buildRedirectUrl(origin, next, "error_description", errorDescription));
  }

  return NextResponse.redirect(buildRedirectUrl(origin, next, "auth_error", "oauth_failed"));
}

