import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const startTime = Date.now();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  try {
    const supabase = await createClient();

    // Verify live auth session / connection
    const { data: authData, error: authError } = await supabase.auth.getSession();
    const latencyMs = Date.now() - startTime;

    if (authError) {
      return NextResponse.json(
        {
          status: "degraded",
          timestamp: new Date().toISOString(),
          supabase: {
            connected: false,
            url: supabaseUrl,
            error: authError.message,
            latencyMs,
          },
        },
        { status: 502 }
      );
    }

    return NextResponse.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      supabase: {
        connected: true,
        url: supabaseUrl,
        latencyMs,
        authStatus: "active",
        sessionActive: !!authData.session,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      {
        status: "unhealthy",
        timestamp: new Date().toISOString(),
        supabase: {
          connected: false,
          url: supabaseUrl,
          error: message,
        },
      },
      { status: 500 }
    );
  }
}
