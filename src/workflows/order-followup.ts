import { FatalError, sleep } from "workflow";

export interface OrderFollowupInput {
  orderRef: string;
}

/**
 * Durable starter workflow demonstrating step execution and crash-safe sleep.
 */
export async function handleOrderFollowup(orderRef: string) {
  "use workflow";

  const verified = await validateOrderRef(orderRef);
  await logFollowupEvent(verified.orderRef, "scheduled");

  await sleep("5s");
  await logFollowupEvent(verified.orderRef, "completed");

  return { orderRef: verified.orderRef, status: "completed" };
}

async function validateOrderRef(orderRef: string) {
  "use step";

  const clean = typeof orderRef === "string" ? orderRef.trim() : "";
  if (!clean || clean.length > 64) {
    throw new FatalError("Invalid order reference");
  }

  return { orderRef: clean };
}

async function logFollowupEvent(orderRef: string, stage: "scheduled" | "completed") {
  "use step";

  console.log(`[workflow:order-followup] orderRef=${orderRef} stage=${stage}`);
  return { orderRef, stage, timestamp: new Date().toISOString() };
}
