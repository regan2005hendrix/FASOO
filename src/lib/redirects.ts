/**
 * Sanitizes an internal post-auth redirect target so protocol-relative (`//evil.com`),
 * backslash (`/\\evil.com`), or external URLs cannot trigger an open redirect.
 */
export function sanitizeInternalRedirect(rawNext?: string | null, fallback = "/"): string {
  if (!rawNext || typeof rawNext !== "string") return fallback;
  const trimmed = rawNext.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\\")
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, "http://fasoo.local");
    if (parsed.origin !== "http://fasoo.local") return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Extracts a human-readable Supabase auth error message from URL query or hash fragments.
 */
export function extractAuthRedirectError(search: string, hash: string): string | null {
  const queryParams = new URLSearchParams(search.startsWith("?") ? search : `?${search}`);
  const hashParams = new URLSearchParams(hash.replace(/^#/, ""));

  const errorCode = queryParams.get("error_code") || hashParams.get("error_code");
  const errorDesc = queryParams.get("error_description") || hashParams.get("error_description");
  const authErr = queryParams.get("auth_error");
  const err = queryParams.get("error") || hashParams.get("error");

  if (errorCode === "otp_expired") {
    return "Your verification or password reset link has expired or already been used. Please request a new one.";
  }
  if (errorDesc) {
    return errorDesc.trim();
  }
  if (authErr === "oauth_failed") {
    return "Authentication failed during Google OAuth sign in.";
  }
  if (err) {
    return err === "access_denied"
      ? "This authentication link is invalid or has expired. Please request a new one."
      : err.trim();
  }
  return null;
}
