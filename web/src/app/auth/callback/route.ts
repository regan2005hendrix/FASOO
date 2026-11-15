import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const errorDescription = searchParams.get("error_description");
  const rawNext = searchParams.get("next") ?? "/";
  // Strict path sanitization to prevent open redirect attacks (SEC-007)
  const next =
    rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.startsWith("/\\")
      ? rawNext
      : "/";

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${origin}${next}`);
      }
    } catch {
      // ignore and redirect to home with error flag
    }
  }

  if (errorDescription) {
    return NextResponse.redirect(
      `${origin}${next}?error_description=${encodeURIComponent(errorDescription)}`
    );
  }

  return NextResponse.redirect(`${origin}${next}?auth_error=oauth_failed`);
}

