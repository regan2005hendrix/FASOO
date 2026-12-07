import { NextResponse } from "next/server";
import { start } from "workflow/api";
import { handleOrderFollowup } from "@/workflows/order-followup";
import { enforceRateLimit, rejectCrossOrigin, requestIp } from "@/lib/security";

export async function POST(request: Request) {
  const crossOriginError = rejectCrossOrigin(request);
  if (crossOriginError) return crossOriginError;

  const rateLimitError = await enforceRateLimit("workflow-demo", requestIp(request), 10, 60);
  if (rateLimitError) return rateLimitError;

  const body = await request.json().catch(() => null);
  const orderRef =
    body && typeof body === "object" && typeof (body as { orderRef?: unknown }).orderRef === "string"
      ? (body as { orderRef: string }).orderRef.trim()
      : "FASOO-DEMO-001";

  const run = await start(handleOrderFollowup, [orderRef]);

  return NextResponse.json({
    success: true,
    runId: run.runId,
    orderRef,
    message: "Order follow-up workflow started",
  });
}
