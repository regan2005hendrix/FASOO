import "server-only";
import crypto from "crypto";
import { cookies } from "next/headers";
import { createClient, SupabaseClient } from "@supabase/supabase-js";

export const ADMIN_COOKIE_NAME = "fasoo_admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface AdminSessionPayload {
  u: string;
  exp: number;
}

function constantTimeMatch(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a, "utf8").digest();
  const hashB = crypto.createHash("sha256").update(b, "utf8").digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function getAdminEnv() {
  const username = process.env.ADMIN_PORTAL_USERNAME?.trim();
  const password = process.env.ADMIN_PORTAL_PASSWORD?.trim();
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  return { username, password, secret };
}

/**
 * Validates private admin username and password against server-only env vars.
 */
export function verifyAdminCredentials(username: string, password: string): boolean {
  const env = getAdminEnv();
  if (!env.username || !env.password || !env.secret) {
    return false;
  }
  const userMatch = constantTimeMatch(username.trim(), env.username);
  const passMatch = constantTimeMatch(password, env.password);
  return userMatch && passMatch;
}

/**
 * Mints an HMAC-SHA256 signed session token for the authenticated admin.
 */
export function createAdminSessionToken(username: string): string {
  const { secret } = getAdminEnv();
  if (!secret) {
    throw new Error("ADMIN_SESSION_SECRET is not configured on the server.");
  }
  const payload: AdminSessionPayload = {
    u: username,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const signature = crypto.createHmac("sha256", secret).update(encodedPayload).digest("base64url");
  return `${encodedPayload}.${signature}`;
}

/**
 * Verifies integrity and expiration of an admin session cookie token.
 */
export function verifyAdminSessionToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const env = getAdminEnv();
  if (!env.username || !env.secret) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) return false;

  const expectedSig = crypto
    .createHmac("sha256", env.secret)
    .update(encodedPayload)
    .digest("base64url");

  if (!constantTimeMatch(signature, expectedSig)) {
    return false;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8")
    ) as AdminSessionPayload;
    if (!parsed || typeof parsed.exp !== "number" || typeof parsed.u !== "string") {
      return false;
    }
    if (parsed.exp <= Date.now()) {
      return false;
    }
    return constantTimeMatch(parsed.u, env.username);
  } catch {
    return false;
  }
}

/**
 * Checks whether the current incoming request carries a valid admin HTTP-only session cookie.
 */
export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

/**
 * Creates a server-only Supabase admin client using SUPABASE_SERVICE_ROLE_KEY to read store analytics cleanly.
 */
export function createSupabaseAdminClient(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Server Supabase admin credentials (SUPABASE_SERVICE_ROLE_KEY) are missing.");
  }
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
