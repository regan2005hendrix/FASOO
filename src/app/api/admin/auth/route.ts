import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  isAdminAuthenticated,
  verifyAdminCredentials,
} from "@/lib/adminAuth";

import { enforceRateLimit, rejectCrossOrigin, requestIp } from "@/lib/security";

function isSecureRequest(req: Request): boolean {
  const proto = req.headers.get("x-forwarded-proto");
  if (proto) return proto.split(",")[0].trim() === "https";
  try {
    return new URL(req.url).protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

export async function GET() {
  const authenticated = await isAdminAuthenticated();
  return NextResponse.json({ authenticated }, { status: authenticated ? 200 : 401 });
}

export async function POST(req: Request) {
  try {
    const originError = rejectCrossOrigin(req);
    if (originError) return originError;
    const limited = await enforceRateLimit("admin-login", requestIp(req), 10, 900);
    if (limited) return limited;

    const body = await req.json().catch(() => null);
    const username = typeof body?.username === "string" ? body.username : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!verifyAdminCredentials(username, password)) {
      await new Promise((r) => setTimeout(r, 250));
      return NextResponse.json(
        { success: false, error: "Invalid private admin credentials." },
        { status: 401 }
      );
    }

    const token = createAdminSessionToken(username.trim());
    const response = NextResponse.json({ success: true });
    response.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: isSecureRequest(req),
      sameSite: "strict",
      path: "/",
      maxAge: 60 * 60 * 12,
    });
    return response;
  } catch (err: unknown) {
    console.error("Admin authentication failed", err instanceof Error ? err.name : "UnknownError");
    const message = "Authentication is temporarily unavailable.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const originError = rejectCrossOrigin(req);
  if (originError) return originError;
  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    secure: isSecureRequest(req),
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return response;
}
