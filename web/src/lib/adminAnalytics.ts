import { createSupabaseAdminClient } from "./adminAuth";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export interface TimeframeBucket {
  label: string;
  revenue: number;
  orders: number;
  items: number;
}

export interface HourlyCompareBucket {
  label: string;
  todayRevenue: number;
  yesterdayRevenue: number;
  todayOrders: number;
  yesterdayOrders: number;
  todayItems: number;
  yesterdayItems: number;
}

export interface DishSalesSummary {
  name: string;
  todayUnits: number;
  weekUnits: number;
  yearUnits: number;
  revenue: number;
}

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  location: string;
  amount: number;
  paymentGateway: string;
  paymentStatus: string;
  status: string;
  itemsCount: number;
  createdAt: string;
}

export interface AdminCustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  location: string;
  city: string;
  ordersCount: number;
  totalSpent: number;
  lastSignInAt: string | null;
  createdAt: string;
}

export interface AdminAnalyticsPayload {
  generatedAt: string;
  todayDateLabel: string;
  yesterdayDateLabel: string;
  summary: {
    foodItemsSold: {
      today: number;
      yesterday: number;
      week: number;
      year: number;
      allTime: number;
    };
    orders: {
      today: number;
      yesterday: number;
      week: number;
      year: number;
      allTime: number;
    };
    revenue: {
      today: number;
      yesterday: number;
      week: number;
      year: number;
      allTime: number;
      vsYesterdayPercent: number;
      isYesterdayBaselineZero: boolean;
    };
    todayPayments: {
      totalCount: number;
      onlinePaid: { count: number; amount: number };
      cashOrders: {
        count: number;
        amount: number;
        collectedCount: number;
        collectedAmount: number;
        pendingCount: number;
        pendingAmount: number;
      };
      notDone: {
        count: number;
        amount: number;
        unpaidOnlineOrCancelledCount: number;
        pendingCashCount: number;
      };
    };
    allTimePayments: {
      onlinePaid: { count: number; amount: number };
      cashOrders: { count: number; amount: number };
      notDone: { count: number; amount: number };
    };
    totalCustomers: number;
  };
  charts: {
    hourlyComparison: HourlyCompareBucket[];
    weeklyTrend: TimeframeBucket[];
    yearlyTrend: TimeframeBucket[];
  };
  topDishes: DishSalesSummary[];
  recentOrders: AdminOrderRow[];
  customers: AdminCustomerRow[];
}

interface RawOrder {
  id: string;
  order_number: string;
  user_id: string;
  order_type: string;
  status: string;
  delivery_address_snapshot: Record<string, unknown> | null;
  grand_total: number;
  payment_status: string;
  payment_gateway: string;
  created_at: string;
}

interface RawOrderItem {
  id: string;
  order_id: string;
  item_name: string;
  quantity: number;
  subtotal: number;
  created_at: string;
}

interface RawProfile {
  id: string;
  full_name: string | null;
  email: string | null;
  phone_number: string | null;
  created_at: string;
}

interface RawAddress {
  user_id: string;
  flat_building: string | null;
  area_street: string | null;
  city: string | null;
  pincode: string | null;
  is_default: boolean;
}

function getIstParts(dateInput: Date | string) {
  const ms = (typeof dateInput === "string" ? new Date(dateInput).getTime() : dateInput.getTime()) + IST_OFFSET_MS;
  const d = new Date(ms);
  const year = d.getUTCFullYear();
  const month = d.getUTCMonth();
  const day = d.getUTCDate();
  const hour = d.getUTCHours();
  const dayOfWeek = d.getUTCDay();
  const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { ms, year, month, day, hour, dayOfWeek, dateKey };
}

function isOrderFailedOrCancelled(order: RawOrder): boolean {
  return (
    order.status === "cancelled" ||
    order.status === "refunded" ||
    order.status === "payment_failed" ||
    order.status === "payment_pending" ||
    order.payment_status === "failed"
  );
}

function formatSnapshotLocation(snapshot: Record<string, unknown> | null): { full: string; city: string } {
  if (!snapshot) return { full: "", city: "" };
  const formatted =
    (typeof snapshot.formatted_address === "string" && snapshot.formatted_address) ||
    (typeof snapshot.address === "string" && snapshot.address) ||
    "";
  const area = typeof snapshot.area_street === "string" ? snapshot.area_street : "";
  const city = typeof snapshot.city === "string" ? snapshot.city : "";
  const pin = typeof snapshot.pincode === "string" ? snapshot.pincode : "";
  if (formatted) return { full: formatted, city: city || formatted.split(",").pop()?.trim() || "" };
  const parts = [area, city, pin].filter(Boolean);
  return { full: parts.join(", "), city };
}

async function fetchAllAuthUsers(adminClient: ReturnType<typeof createSupabaseAdminClient>) {
  const allUsers: Array<{
    id: string;
    email?: string;
    phone?: string;
    user_metadata?: Record<string, unknown>;
    last_sign_in_at?: string;
    created_at: string;
  }> = [];
  for (let page = 1; page <= 5; page += 1) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage: 1000 });
    if (error || !data?.users?.length) break;
    allUsers.push(...data.users);
    if (data.users.length < 1000) break;
  }
  return allUsers;
}

function summarizePayments(ordersList: RawOrder[]) {
  const onlinePaid = { count: 0, amount: 0 };
  const cashOrders = {
    count: 0,
    amount: 0,
    collectedCount: 0,
    collectedAmount: 0,
    pendingCount: 0,
    pendingAmount: 0,
  };
  const notDone = {
    count: 0,
    amount: 0,
    unpaidOnlineOrCancelledCount: 0,
    pendingCashCount: 0,
  };

  for (const order of ordersList) {
    const total = Number(order.grand_total) || 0;
    const isFailedOrCancelled = isOrderFailedOrCancelled(order);
    const isOnlineCaptured =
      !isFailedOrCancelled &&
      order.payment_gateway === "razorpay" &&
      order.payment_status === "captured";

    if (isOnlineCaptured) {
      onlinePaid.count += 1;
      onlinePaid.amount += total;
      continue;
    }

    if (!isFailedOrCancelled && order.payment_gateway === "cash_on_delivery") {
      cashOrders.count += 1;
      cashOrders.amount += total;
      if (order.status === "delivered" || order.payment_status === "captured") {
        cashOrders.collectedCount += 1;
        cashOrders.collectedAmount += total;
      } else {
        cashOrders.pendingCount += 1;
        cashOrders.pendingAmount += total;
        notDone.count += 1;
        notDone.amount += total;
        notDone.pendingCashCount += 1;
      }
      continue;
    }

    // Online payment pending/failed, payment_pending, payment_failed, or cancelled
    notDone.count += 1;
    notDone.amount += total;
    notDone.unpaidOnlineOrCancelledCount += 1;
  }

  return { onlinePaid, cashOrders, notDone };
}

/**
 * Computes complete sales, food item, payment, and customer analytics from Supabase.
 */
export async function computeAdminAnalytics(): Promise<AdminAnalyticsPayload> {
  const adminClient = createSupabaseAdminClient();

  const [ordersRes, itemsRes, profilesRes, addressesRes, authUsers] = await Promise.all([
    adminClient.from("orders").select("id, order_number, user_id, order_type, status, delivery_address_snapshot, grand_total, payment_status, payment_gateway, created_at").order("created_at", { ascending: false }),
    adminClient.from("order_items").select("id, order_id, item_name, quantity, subtotal, created_at"),
    adminClient.from("profiles").select("id, full_name, email, phone_number, created_at"),
    adminClient.from("addresses").select("user_id, flat_building, area_street, city, pincode, is_default"),
    fetchAllAuthUsers(adminClient),
  ]);

  if (ordersRes.error) throw new Error(`Failed reading orders: ${ordersRes.error.message}`);
  if (itemsRes.error) throw new Error(`Failed reading order_items: ${itemsRes.error.message}`);

  const orders = (ordersRes.data || []) as RawOrder[];
  const items = (itemsRes.data || []) as RawOrderItem[];
  const profiles = (profilesRes.data || []) as RawProfile[];
  const addresses = (addressesRes.data || []) as RawAddress[];

  const now = new Date();
  const todayIst = getIstParts(now);
  const yesterdayDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayIst = getIstParts(yesterdayDate);

  // Rolling 7-day keys (oldest to today)
  const weeklySlots: Array<TimeframeBucket & { dateKey: string }> = [];
  const weekKeySet = new Set<string>();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const slotDate = new Date(now.getTime() - offset * 24 * 60 * 60 * 1000);
    const parts = getIstParts(slotDate);
    weekKeySet.add(parts.dateKey);
    weeklySlots.push({
      dateKey: parts.dateKey,
      label: `${DAY_NAMES[parts.dayOfWeek]} ${String(parts.day).padStart(2, "0")}`,
      revenue: 0,
      orders: 0,
      items: 0,
    });
  }
  const weekSlotMap = new Map(weeklySlots.map((slot) => [slot.dateKey, slot]));

  const hourlyComparison: HourlyCompareBucket[] = Array.from({ length: 24 }, (_, hour) => ({
    label: `${String(hour).padStart(2, "0")}:00`,
    todayRevenue: 0,
    yesterdayRevenue: 0,
    todayOrders: 0,
    yesterdayOrders: 0,
    todayItems: 0,
    yesterdayItems: 0,
  }));

  const yearlyTrend: TimeframeBucket[] = MONTH_NAMES.map((label) => ({
    label,
    revenue: 0,
    orders: 0,
    items: 0,
  }));

  // Map items to order_id so order timelines govern validity & timestamps consistently
  const itemsByOrderId = new Map<string, RawOrderItem[]>();
  for (const item of items) {
    const existing = itemsByOrderId.get(item.order_id);
    if (existing) existing.push(item);
    else itemsByOrderId.set(item.order_id, [item]);
  }

  const foodItemsSold = { today: 0, yesterday: 0, week: 0, year: 0, allTime: 0 };
  const orderCounts = { today: 0, yesterday: 0, week: 0, year: 0, allTime: 0 };
  const revenueTotals = { today: 0, yesterday: 0, week: 0, year: 0, allTime: 0 };
  const todayOrdersList: RawOrder[] = [];
  const dishMap = new Map<string, DishSalesSummary>();

  const userOrderStats = new Map<string, { count: number; spent: number; latestLoc: string; latestCity: string }>();

  for (const order of orders) {
    const parts = getIstParts(order.created_at);
    const isToday = parts.dateKey === todayIst.dateKey;
    const isYesterday = parts.dateKey === yesterdayIst.dateKey;
    const isWeek = weekKeySet.has(parts.dateKey);
    const isYear = parts.year === todayIst.year;

    if (isToday) todayOrdersList.push(order);

    const isInvalid = isOrderFailedOrCancelled(order);
    const orderTotal = Number(order.grand_total) || 0;
    const orderItems = itemsByOrderId.get(order.id) || [];
    const orderUnitSum = orderItems.reduce((acc, it) => acc + (Number(it.quantity) || 0), 0);

    // Track user order totals & snapshot address fallback
    const snapLoc = formatSnapshotLocation(order.delivery_address_snapshot);
    const prevUserStats = userOrderStats.get(order.user_id) || {
      count: 0,
      spent: 0,
      latestLoc: "",
      latestCity: "",
    };
    if (!isInvalid) {
      prevUserStats.count += 1;
      prevUserStats.spent += orderTotal;
    }
    if (!prevUserStats.latestLoc && snapLoc.full) {
      prevUserStats.latestLoc = snapLoc.full;
      prevUserStats.latestCity = snapLoc.city;
    }
    userOrderStats.set(order.user_id, prevUserStats);

    if (isInvalid) continue;

    orderCounts.allTime += 1;
    revenueTotals.allTime += orderTotal;
    foodItemsSold.allTime += orderUnitSum;

    if (isToday) {
      orderCounts.today += 1;
      revenueTotals.today += orderTotal;
      foodItemsSold.today += orderUnitSum;
      hourlyComparison[parts.hour].todayRevenue += orderTotal;
      hourlyComparison[parts.hour].todayOrders += 1;
      hourlyComparison[parts.hour].todayItems += orderUnitSum;
    }
    if (isYesterday) {
      orderCounts.yesterday += 1;
      revenueTotals.yesterday += orderTotal;
      foodItemsSold.yesterday += orderUnitSum;
      hourlyComparison[parts.hour].yesterdayRevenue += orderTotal;
      hourlyComparison[parts.hour].yesterdayOrders += 1;
      hourlyComparison[parts.hour].yesterdayItems += orderUnitSum;
    }
    if (isWeek) {
      orderCounts.week += 1;
      revenueTotals.week += orderTotal;
      foodItemsSold.week += orderUnitSum;
      const slot = weekSlotMap.get(parts.dateKey);
      if (slot) {
        slot.revenue += orderTotal;
        slot.orders += 1;
        slot.items += orderUnitSum;
      }
    }
    if (isYear) {
      orderCounts.year += 1;
      revenueTotals.year += orderTotal;
      foodItemsSold.year += orderUnitSum;
      yearlyTrend[parts.month].revenue += orderTotal;
      yearlyTrend[parts.month].orders += 1;
      yearlyTrend[parts.month].items += orderUnitSum;
    }

    for (const item of orderItems) {
      const qty = Number(item.quantity) || 0;
      const rev = Number(item.subtotal) || 0;
      const dish = dishMap.get(item.item_name) || {
        name: item.item_name,
        todayUnits: 0,
        weekUnits: 0,
        yearUnits: 0,
        revenue: 0,
      };
      if (isToday) dish.todayUnits += qty;
      if (isWeek) dish.weekUnits += qty;
      if (isYear) dish.yearUnits += qty;
      dish.revenue += rev;
      dishMap.set(item.item_name, dish);
    }
  }

  const todayPayBreakdown = summarizePayments(todayOrdersList);
  const allTimePayBreakdown = summarizePayments(orders);

  const isYesterdayBaselineZero = revenueTotals.yesterday === 0;
  const vsYesterdayPercent = isYesterdayBaselineZero
    ? revenueTotals.today > 0
      ? 100
      : 0
    : Math.round(((revenueTotals.today - revenueTotals.yesterday) / revenueTotals.yesterday) * 100);

  // Merge user profiles + auth users + addresses + latest order locations
  const profileMap = new Map(profiles.map((p) => [p.id, p]));
  const addressMap = new Map<string, RawAddress>();
  for (const addr of addresses) {
    const existing = addressMap.get(addr.user_id);
    if (!existing || addr.is_default) {
      addressMap.set(addr.user_id, addr);
    }
  }

  const seenUserIds = new Set<string>();
  const customers: AdminCustomerRow[] = [];

  for (const au of authUsers) {
    seenUserIds.add(au.id);
    const prof = profileMap.get(au.id);
    const addr = addressMap.get(au.id);
    const orderStat = userOrderStats.get(au.id);
    const meta = au.user_metadata || {};

    const name =
      prof?.full_name ||
      (typeof meta.full_name === "string" && meta.full_name) ||
      (typeof meta.name === "string" && meta.name) ||
      "FASOO Customer";
    const email = au.email || prof?.email || (typeof meta.email === "string" ? meta.email : "") || "—";
    const phone =
      prof?.phone_number ||
      au.phone ||
      (typeof meta.phone === "string" && meta.phone) ||
      (typeof meta.phone_number === "string" && meta.phone_number) ||
      "—";

    const liveSelectedLocation =
      typeof meta.selected_location === "string" ? meta.selected_location : "";
    const liveSelectedCity =
      typeof meta.selected_city === "string" ? meta.selected_city : "";

    const savedAddressStr = addr
      ? [addr.flat_building, addr.area_street, addr.city, addr.pincode].filter(Boolean).join(", ")
      : "";

    const location =
      liveSelectedLocation || savedAddressStr || orderStat?.latestLoc || "Not set yet";
    const city =
      liveSelectedCity || addr?.city || orderStat?.latestCity || "—";

    customers.push({
      id: au.id,
      name,
      email,
      phone,
      location,
      city,
      ordersCount: orderStat?.count || 0,
      totalSpent: orderStat?.spent || 0,
      lastSignInAt: au.last_sign_in_at || null,
      createdAt: au.created_at || prof?.created_at || now.toISOString(),
    });
  }

  for (const prof of profiles) {
    if (seenUserIds.has(prof.id)) continue;
    const addr = addressMap.get(prof.id);
    const orderStat = userOrderStats.get(prof.id);
    const savedAddressStr = addr
      ? [addr.flat_building, addr.area_street, addr.city, addr.pincode].filter(Boolean).join(", ")
      : "";
    customers.push({
      id: prof.id,
      name: prof.full_name || "FASOO Customer",
      email: prof.email || "—",
      phone: prof.phone_number || "—",
      location: savedAddressStr || orderStat?.latestLoc || "Not set yet",
      city: addr?.city || orderStat?.latestCity || "—",
      ordersCount: orderStat?.count || 0,
      totalSpent: orderStat?.spent || 0,
      lastSignInAt: null,
      createdAt: prof.created_at,
    });
  }

  customers.sort((a, b) => {
    const ta = new Date(a.lastSignInAt || a.createdAt).getTime();
    const tb = new Date(b.lastSignInAt || b.createdAt).getTime();
    return tb - ta;
  });

  const customerLookup = new Map(customers.map((c) => [c.id, c]));
  const recentOrders: AdminOrderRow[] = orders.slice(0, 25).map((order) => {
    const cust = customerLookup.get(order.user_id);
    const snapLoc = formatSnapshotLocation(order.delivery_address_snapshot);
    const orderItems = itemsByOrderId.get(order.id) || [];
    const itemsCount = orderItems.reduce((acc, it) => acc + (Number(it.quantity) || 0), 0);
    return {
      id: order.id,
      orderNumber: order.order_number,
      customerName: cust?.name || (typeof order.delivery_address_snapshot?.name === "string" ? order.delivery_address_snapshot.name : "Guest"),
      customerEmail: cust?.email || "—",
      location: snapLoc.full || cust?.location || "—",
      amount: Number(order.grand_total) || 0,
      paymentGateway: order.payment_gateway,
      paymentStatus: order.payment_status,
      status: order.status,
      itemsCount,
      createdAt: order.created_at,
    };
  });

  const topDishes = Array.from(dishMap.values()).sort(
    (a, b) => b.yearUnits - a.yearUnits || b.revenue - a.revenue
  );

  return {
    generatedAt: now.toISOString(),
    todayDateLabel: `${String(todayIst.day).padStart(2, "0")} ${MONTH_NAMES[todayIst.month]} ${todayIst.year}`,
    yesterdayDateLabel: `${String(yesterdayIst.day).padStart(2, "0")} ${MONTH_NAMES[yesterdayIst.month]} ${yesterdayIst.year}`,
    summary: {
      foodItemsSold,
      orders: orderCounts,
      revenue: {
        ...revenueTotals,
        vsYesterdayPercent,
        isYesterdayBaselineZero,
      },
      todayPayments: {
        totalCount: todayOrdersList.length,
        ...todayPayBreakdown,
      },
      allTimePayments: {
        onlinePaid: allTimePayBreakdown.onlinePaid,
        cashOrders: {
          count: allTimePayBreakdown.cashOrders.count,
          amount: allTimePayBreakdown.cashOrders.amount,
        },
        notDone: {
          count: allTimePayBreakdown.notDone.count,
          amount: allTimePayBreakdown.notDone.amount,
        },
      },
      totalCustomers: customers.length,
    },
    charts: {
      hourlyComparison,
      weeklyTrend: weeklySlots.map(({ label, revenue, orders: ordCount, items: itemCount }) => ({
        label,
        revenue,
        orders: ordCount,
        items: itemCount,
      })),
      yearlyTrend,
    },
    topDishes: topDishes.slice(0, 15),
    recentOrders,
    customers,
  };
}
