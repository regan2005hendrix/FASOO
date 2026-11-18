// Recent data is kept only in this browser tab while moving between delivery pages.
// Both pages still revalidate against the authenticated API after rendering it.
type CacheEntry = {
  userId: string;
  updatedAt: number;
  me: unknown;
  orders: unknown;
};

const MAX_AGE_MS = 45_000;
let entry: CacheEntry | null = null;

export function getDeliveryPageCache<TMe, TOrders>(userId: string): { me: TMe | null; orders: TOrders | null } | null {
  if (!entry || entry.userId !== userId || Date.now() - entry.updatedAt > MAX_AGE_MS) return null;
  return { me: entry.me as TMe | null, orders: entry.orders as TOrders | null };
}

export function cacheDeliveryMe(userId: string, me: unknown) {
  entry = {
    userId,
    updatedAt: Date.now(),
    me,
    orders: entry?.userId === userId ? entry.orders : null,
  };
}

export function cacheDeliveryOrders(userId: string, orders: unknown) {
  entry = {
    userId,
    updatedAt: Date.now(),
    me: entry?.userId === userId ? entry.me : null,
    orders,
  };
}
