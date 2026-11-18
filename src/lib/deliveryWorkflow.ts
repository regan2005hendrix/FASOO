export type DeliveryStage =
  | "placed"
  | "preparing"
  | "assigned"
  | "accepted"
  | "reached_restaurant"
  | "picked_up"
  | "out_for_delivery"
  | "reached_customer"
  | "delivered"
  | "cancelled"
  | "refunded"
  | "payment_failed";

export const OUT_OF_DUTY_MESSAGE = "You are out of duty. Please switch Online to continue with this delivery.";

export interface DeliveryStageStep {
  key: DeliveryStage;
  partnerActionLabel: string;
  customerTitle: string;
  customerSubtitle: string;
  orderIndex: number;
}

/**
 * Canonical 7-stage delivery partner progression synced between rider, customer, and admin.
 */
export const DELIVERY_WORKFLOW_STEPS: DeliveryStageStep[] = [
  {
    key: "assigned",
    partnerActionLabel: "Order Assigned",
    customerTitle: "Delivery Partner Assigned",
    customerSubtitle: "Verified delivery partner assigned to pick up your food order",
    orderIndex: 1,
  },
  {
    key: "accepted",
    partnerActionLabel: "Confirm Order",
    customerTitle: "Order Confirmed",
    customerSubtitle: "Your food order is confirmed with the restaurant and delivery partner",
    orderIndex: 2,
  },
  {
    key: "reached_restaurant",
    partnerActionLabel: "Restaurant Picking",
    customerTitle: "Restaurant Picking",
    customerSubtitle: "Restaurant is packing your fresh food for delivery partner pickup",
    orderIndex: 3,
  },
  {
    key: "picked_up",
    partnerActionLabel: "Order Picked Up",
    customerTitle: "Order Picked Up",
    customerSubtitle: "Sealed safely inside a sanitized thermal food carrier bag",
    orderIndex: 4,
  },
  {
    key: "out_for_delivery",
    partnerActionLabel: "Start Delivery",
    customerTitle: "Out for Delivery",
    customerSubtitle: "Your hot meal is on the way toward your doorstep",
    orderIndex: 5,
  },
  {
    key: "reached_customer",
    partnerActionLabel: "Reached Customer Location",
    customerTitle: "Delivery Partner Reached Your Location",
    customerSubtitle: "Partner is at your doorstep — share the 4-digit OTP",
    orderIndex: 6,
  },
  {
    key: "delivered",
    partnerActionLabel: "Mark Delivered",
    customerTitle: "Order Delivered Successfully",
    customerSubtitle: "Delivered fresh and hot — enjoy your FASOO meal",
    orderIndex: 7,
  },
];

export const RATING_LABELS: Record<number, string> = {
  1: "Poor",
  2: "Below Average",
  3: "Average",
  4: "Good",
  5: "Excellent",
};

const PARTNER_TRANSITIONS: Record<string, DeliveryStage> = {
  assigned: "accepted",
  accepted: "reached_restaurant",
  reached_restaurant: "picked_up",
  picked_up: "out_for_delivery",
  out_for_delivery: "reached_customer",
  reached_customer: "delivered",
};

/**
 * Returns the single permitted next workflow stage for a delivery partner, or null if none.
 */
export function getNextPartnerStage(currentStage: string | null | undefined): DeliveryStage | null {
  const normalized = (currentStage || "placed").toLowerCase();
  return PARTNER_TRANSITIONS[normalized] ?? null;
}

/**
 * Validates whether a requested delivery partner status transition is strictly sequential and legal.
 */
export function canTransitionPartnerStage(
  currentStage: string | null | undefined,
  targetStage: string
): boolean {
  const next = getNextPartnerStage(currentStage);
  return next !== null && next === targetStage;
}

/**
 * Maps internal order status + delivery stage into the 7 customer tracking milestones.
 */
export function buildCustomerTimeline(
  orderStatus: string,
  deliveryStage: string | null | undefined,
  hasPartner: boolean
): Array<{
  id: string;
  title: string;
  subtitle: string;
  state: "completed" | "active" | "upcoming";
}> {
  const stage = (deliveryStage || orderStatus || "placed").toLowerCase();
  const stageRank: Record<string, number> = {
    created: 0,
    placed: 1,
    assigned: 2,
    accepted: 3,
    preparing: 3,
    ready_for_pickup: 3,
    reached_restaurant: 3,
    picked_up: 4,
    out_for_delivery: 5,
    reached_customer: 6,
    delivered: 7,
  };

  let currentRank = stageRank[stage] ?? 1;
  if (orderStatus === "delivered") currentRank = 7;
  if (hasPartner && currentRank < 2) currentRank = 2;

  const milestones = [
    {
      id: "assigned",
      rank: 1,
      title: "Delivery Partner Assigned",
      subtitle: hasPartner
        ? "Verified delivery partner assigned to collect your order"
        : "Finding a nearby delivery partner for your food order",
    },
    {
      id: "confirmed",
      rank: 2,
      title: "Order Confirmed",
      subtitle: "Your delivery partner and kitchen have confirmed your food order",
    },
    {
      id: "restaurant_picking",
      rank: 3,
      title: "Restaurant Picking",
      subtitle:
        stage === "reached_restaurant"
          ? "Delivery partner is at the restaurant picking up your hot food"
          : "Kitchen is freshly packing your dishes for pickup",
    },
    {
      id: "picked_up",
      rank: 4,
      title: "Order Picked Up",
      subtitle: "Order packed safely in a sanitized thermal food carrier",
    },
    {
      id: "out_for_delivery",
      rank: 5,
      title: "Out for Delivery",
      subtitle: "Your delivery partner is on the way with your food",
    },
    {
      id: "reached_customer",
      rank: 6,
      title: "Delivery Partner Reached Your Location",
      subtitle: "Partner arrived nearby — share your 4-digit OTP",
    },
    {
      id: "delivered",
      rank: 7,
      title: "Order Delivered Successfully",
      subtitle: "Delivered fresh — rate your delivery experience below",
    },
  ];

  return milestones.map((m) => {
    if (orderStatus === "delivered" || currentRank > m.rank) {
      return { ...m, state: "completed" as const };
    }
    if (currentRank === m.rank) {
      return { ...m, state: "active" as const };
    }
    return { ...m, state: "upcoming" as const };
  });
}

export interface SanitizedPublicPartner {
  id: string;
  partnerCode: string;
  fullName: string;
  avatarUrl: string | null;
  rating: number;
  totalReviews: number;
  completedDeliveries: number;
  vehicleType: string;
  vehicleRegistration: string;
  contactPhone: string | null;
}

/**
 * Strips private partner fields (residential address, email) and hides phone after order completion/cancellation.
 */
export function sanitizePartnerForCustomer(
  partner: {
    id: string;
    partner_code: string;
    full_name: string;
    avatar_url: string | null;
    avg_rating: number;
    total_reviews: number;
    completed_deliveries: number;
    vehicle_type: string;
    vehicle_registration: string;
    phone_number: string;
  },
  orderStatus: string
): SanitizedPublicPartner {
  const isClosedOrder = ["delivered", "cancelled", "refunded", "payment_failed"].includes(
    orderStatus.toLowerCase()
  );

  return {
    id: partner.id,
    partnerCode: partner.partner_code,
    fullName: partner.full_name,
    avatarUrl: partner.avatar_url,
    rating: Number(partner.avg_rating) || 0,
    totalReviews: Number(partner.total_reviews) || 0,
    completedDeliveries: Number(partner.completed_deliveries) || 0,
    vehicleType: partner.vehicle_type || "Two-Wheeler",
    vehicleRegistration: partner.vehicle_registration || "",
    contactPhone: isClosedOrder ? null : partner.phone_number || null,
  };
}

/**
 * Maps Supabase orders.status value for a given delivery partner progression stage.
 */
export function mapStageToOrderStatus(stage: DeliveryStage): string {
  switch (stage) {
    case "assigned":
    case "accepted":
    case "reached_restaurant":
    case "picked_up":
      return "ready_for_pickup";
    case "out_for_delivery":
    case "reached_customer":
      return "out_for_delivery";
    case "delivered":
      return "delivered";
    default:
      return stage;
  }
}

/**
 * Formats a numeric or string INR amount cleanly with Indian grouping.
 */
export function formatInr(amount: number | string | null | undefined): string {
  const num = Number(amount) || 0;
  return `₹${num.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

/**
 * Formats an ISO timestamp string cleanly in Asia/Kolkata IST.
 */
export function formatIstDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return String(iso);
  }
}
