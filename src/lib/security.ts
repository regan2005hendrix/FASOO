import "server-only";
import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/** Reject browser requests originating on another site before accepting mutations. */
export function rejectCrossOrigin(req: Request): NextResponse | null {
  const origin = req.headers.get("origin");
  if (req.headers.get("sec-fetch-site") === "cross-site" ||
      (origin !== null && origin !== new URL(req.url).origin)) {
    return NextResponse.json({ success: false, error: "Request origin is not allowed." }, { status: 403 });
  }
  return null;
}

export function requestIp(req: Request): string {
  // Vercel overwrites this header; never trust arbitrary client-provided identity headers.
  if (process.env.VERCEL) {
    return req.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim() || "unknown";
  }
  return "local";
}

/** Atomic, shared across serverless instances. Raw IPs/emails are never stored. */
export async function enforceRateLimit(
  scope: string, identifier: string, limit: number, windowSeconds: number,
): Promise<NextResponse | null> {
  const db = createAdminClient();
  if (!db) return unavailable();
  const key = createHash("sha256").update(`${scope}:${identifier}`).digest("hex");
  try {
    const { data, error } = await db.rpc("consume_security_rate_limit", {
      bucket_key: key, max_attempts: limit, window_seconds: windowSeconds,
    });
    const result = data?.[0];
    if (error || !result) return unavailable();
    if (!result.allowed) {
      const retryAfter = Math.max(1, Number(result.retry_after) || windowSeconds);
      return NextResponse.json(
        { success: false, error: "Too many attempts. Please try again shortly." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } },
      );
    }
    return null;
  } catch {
    return unavailable();
  }
}

function unavailable() {
  return NextResponse.json(
    { success: false, error: "This service is temporarily unavailable. Please try again shortly." },
    { status: 503 },
  );
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[character]!);
}
