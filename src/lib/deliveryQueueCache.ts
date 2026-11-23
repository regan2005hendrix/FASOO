/**
 * Delivery Queue In-Memory Time Cache & FIFO Urgency Prioritization
 *
 * Implements:
 * 1. 5-second short-lived in-memory TTL cache to protect database from rider polling spikes.
 * 2. Instant cache invalidation & eviction upon order claim.
 * 3. Strict FIFO (First-In, First-Out) sorting with multi-tier SLA urgency calculation.
 */

export type UrgencyTier = "CRITICAL" | "HIGH" | "NORMAL";

export interface QueueEnrichedOrder {
  id: string;
  order_number: string;
  user_id: string;
  order_type: string;
  status: string;
  delivery_stage?: string | null;
  delivery_address_snapshot?: Record<string, unknown> | null;
  grand_total: number;
  item_total: number;
  payment_status?: string;
  payment_gateway?: string;
  cooking_instructions?: string | null;
  created_at: string;
  customerName: string;
  addressText: string;
  items: Array<{ item_name: string; quantity: number; subtotal: number }>;
  // Computed FIFO & Telemetry metrics
  waitTimeMinutes: number;
  urgencyTier: UrgencyTier;
  queuePosition?: number;
}

interface CacheStore {
  data: QueueEnrichedOrder[] | null;
  timestamp: number;
}

// 5-second in-memory TTL
const CACHE_TTL_MS = 5000;

// Global singleton cache in Node.js process memory
const globalQueueCache: CacheStore = {
  data: null,
  timestamp: 0,
};

/**
 * Computes elapsed wait time in full minutes
 */
export function calculateWaitTimeMinutes(createdAt: string): number {
  const createdTime = new Date(createdAt).getTime();
  if (isNaN(createdTime)) return 0;
  const elapsedMs = Math.max(0, Date.now() - createdTime);
  return Math.floor(elapsedMs / 60000);
}

/**
 * Classifies an order into SLA urgency tiers:
 * - CRITICAL: Waiting 12+ minutes without rider (prevents customer starvation).
 * - HIGH: Waiting 6-12 minutes OR kitchen has marked hot food ready for pickup.
 * - NORMAL: Fresh incoming order under 6 minutes.
 */
export function determineUrgencyTier(waitTimeMinutes: number, status: string): UrgencyTier {
  if (waitTimeMinutes >= 12) return "CRITICAL";
  if (waitTimeMinutes >= 6 || status === "ready_for_pickup") return "HIGH";
  return "NORMAL";
}

/**
 * Strict FIFO Priority Sorting:
 * 1. Critical wait-time orders (>12m) rise to the absolute top.
 * 2. Orders marked 'ready_for_pickup' by the kitchen come next so hot food does not get cold.
 * 3. Within equal priority, strictly FIFO: oldest created_at first (ascending timestamp).
 */
export function sortOrdersFIFO<T extends { created_at: string; status: string; waitTimeMinutes?: number }>(
  orders: T[]
): T[] {
  return [...orders].sort((a, b) => {
    const timeA = new Date(a.created_at).getTime() || 0;
    const timeB = new Date(b.created_at).getTime() || 0;

    const waitA = a.waitTimeMinutes ?? calculateWaitTimeMinutes(a.created_at);
    const waitB = b.waitTimeMinutes ?? calculateWaitTimeMinutes(b.created_at);

    const isCriticalA = waitA >= 12;
    const isCriticalB = waitB >= 12;

    // Critical orders (>12 mins) go to the front
    if (isCriticalA && !isCriticalB) return -1;
    if (!isCriticalA && isCriticalB) return 1;

    // Ready for pickup food comes ahead of un-prepped food
    const isReadyA = a.status === "ready_for_pickup";
    const isReadyB = b.status === "ready_for_pickup";
    if (isReadyA && !isReadyB) return -1;
    if (!isReadyA && isReadyB) return 1;

    // Strict FIFO: Oldest order first (smaller timestamp comes first)
    return timeA - timeB;
  });
}

/**
 * Retrieve cached available orders if still within TTL
 */
export function getCachedAvailableOrders(): QueueEnrichedOrder[] | null {
  if (!globalQueueCache.data) return null;
  const isFresh = Date.now() - globalQueueCache.timestamp < CACHE_TTL_MS;
  if (!isFresh) {
    globalQueueCache.data = null;
    return null;
  }
  // Recalculate dynamic wait time and queue positions even when reading from cache
  const updated = globalQueueCache.data.map((ord) => {
    const waitTimeMinutes = calculateWaitTimeMinutes(ord.created_at);
    return {
      ...ord,
      waitTimeMinutes,
      urgencyTier: determineUrgencyTier(waitTimeMinutes, ord.status),
    };
  });
  return sortOrdersFIFO(updated).map((ord, idx) => ({
    ...ord,
    queuePosition: idx + 1,
  }));
}

/**
 * Store enriched available orders in time cache
 */
export function setCachedAvailableOrders(orders: QueueEnrichedOrder[]): void {
  globalQueueCache.data = orders;
  globalQueueCache.timestamp = Date.now();
}

/**
 * Invalidate cache completely (e.g. on new order arrival or batch assignment)
 */
export function invalidateDeliveryQueueCache(): void {
  globalQueueCache.data = null;
  globalQueueCache.timestamp = 0;
}

/**
 * Immediately evicts a single claimed order from memory so concurrent polls don't see it
 */
export function evictOrderFromQueueCache(orderId: string): void {
  if (globalQueueCache.data) {
    globalQueueCache.data = globalQueueCache.data.filter((o) => o.id !== orderId);
  }
}
