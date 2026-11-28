"use client";

import { BrandLogo } from "@/components/BrandLogo";
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "@/context/AuthContext";
import { OrderChatDrawer } from "@/components/OrderChatDrawer";
import { DeliveryCharts } from "@/components/delivery/DeliveryCharts";
import { cacheDeliveryMe, cacheDeliveryOrders, getDeliveryPageCache } from "@/lib/deliveryPageCache";
import {
  DELIVERY_WORKFLOW_STEPS,
  RATING_LABELS,
  getNextPartnerStage,
  formatInr,
  formatIstDateTime,
  OUT_OF_DUTY_MESSAGE,
} from "@/lib/deliveryWorkflow";

type DashboardSection =
  | "overview"
  | "statistics"
  | "available"
  | "my_orders"
  | "active"
  | "completed"
  | "cod"
  | "performance"
  | "ratings"
  | "history";

interface AvailableOrder {
  id: string;
  order_number: string;
  status: string;
  delivery_stage: string | null;
  order_type: string;
  grand_total: number;
  item_total: number;
  payment_status: string;
  payment_gateway: string;
  cooking_instructions: string | null;
  created_at: string;
  customerName: string;
  addressText: string;
  items: Array<{ item_name: string; quantity: number; subtotal: number }>;
  waitTimeMinutes?: number;
  urgencyTier?: "CRITICAL" | "HIGH" | "NORMAL";
  queuePosition?: number;
}

interface PartnerRecord {
  id: string;
  user_id: string;
  partner_code: string;
  full_name: string;
  email: string | null;
  phone_number: string;
  avatar_url: string | null;
  city: string;
  pincode: string | null;
  vehicle_type: string;
  vehicle_registration: string | null;
  account_status: "active" | "inactive" | "suspended";
  is_online: boolean;
  is_verified: boolean;
  avg_rating: number;
  total_reviews: number;
  completed_deliveries: number;
}

interface PartnerStats {
  totalAssignedOrders: number;
  totalAcceptedOrders: number;
  awaitingPickupOrders: number;
  activeDeliveries: number;
  completedDeliveries: number;
  cancelledDeliveries: number;
  completedToday: number;
  completedThisWeek: number;
  completedThisMonth: number;
  averageRating: number;
  totalReviews: number;
  ratingBreakdown: Record<1 | 2 | 3 | 4 | 5, number>;
  pendingCodCount: number;
  pendingCodAmount: number;
  collectedCodCount: number;
  collectedCodAmount: number;
  avgDeliveryMinutes: number | null;
}

interface PartnerCharts {
  dailyLast7: Array<{ label: string; completed: number; codCollected: number }>;
  monthlyTrend: Array<{ label: string; completed: number; codCollected: number }>;
}

interface PartnerReview {
  id: string;
  order_id: string;
  rating: number;
  rating_label: string;
  review_text: string | null;
  is_flagged: boolean;
  created_at: string;
}

interface AssignedOrder {
  id: string;
  order_number: string;
  status: string;
  delivery_stage: string | null;
  order_type: string;
  grand_total: number;
  item_total: number;
  payment_status: string;
  payment_gateway: string;
  hasDeliveryOtp?: boolean;
  assigned_at: string | null;
  accepted_at: string | null;
  reached_restaurant_at: string | null;
  picked_up_at: string | null;
  out_for_delivery_at: string | null;
  reached_customer_at: string | null;
  delivered_at: string | null;
  cod_collected_amount: number | null;
  cod_collected_at: string | null;
  cooking_instructions: string | null;
  created_at: string;
  customerName: string;
  customerPhone: string | null;
  addressText: string;
  items: Array<{ item_name: string; quantity: number; subtotal: number }>;
  codCollection: {
    expected_amount: number;
    collected_amount: number;
    status: string;
    collected_at: string | null;
    notes: string | null;
  } | null;
  rating: {
    rating: number;
    rating_label: string;
    review_text: string | null;
    created_at: string;
  } | null;
  unreadMessagesCount: number;
}

type DashboardMePayload = {
  isRegisteredPartner: boolean;
  partner: PartnerRecord | null;
  stats: PartnerStats | null;
  charts: PartnerCharts | null;
  reviews: PartnerReview[];
};
type DashboardOrdersPayload = { orders: AssignedOrder[]; availableOrders: AvailableOrder[] };

const SECTION_TABS: Array<{ id: DashboardSection; label: string }> = [
  { id: "overview", label: "Orders Home" },
  { id: "available", label: "Available Orders" },
  { id: "active", label: "Active" },
  { id: "my_orders", label: "My Orders" },
  { id: "cod", label: "COD Ledger" },
  { id: "completed", label: "Completed" },
  { id: "performance", label: "Performance" },
  { id: "ratings", label: "Ratings" },
  { id: "history", label: "History" },
  { id: "statistics", label: "Statistics" },
];

const MOBILE_ORDER_SECTIONS: DashboardSection[] = [
  "available", "active", "my_orders", "completed", "history",
];
const MOBILE_ORDER_LABELS: Record<DashboardSection, string> = {
  overview: "Orders Home",
  statistics: "Statistics",
  available: "Available Orders",
  active: "Active Orders",
  my_orders: "My Orders",
  completed: "Completed Orders",
  history: "Order History",
  cod: "COD Ledger",
  performance: "Performance",
  ratings: "Ratings",
};

const CLOSED_STATUSES = new Set(["delivered", "cancelled", "refunded", "payment_failed"]);

function stageLabel(stage: string | null | undefined): string {
  const found = DELIVERY_WORKFLOW_STEPS.find((s) => s.key === stage);
  if (found) return found.customerTitle;
  return (stage || "assigned").replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Mobile-first Delivery Partner Command Portal (/delivery) with live Realtime order sync,
 * 7-stage sequential actions, COD verification, performance analytics, and customer chat.
 */
export function DeliveryDashboardClient() {
  const { user, isLoading: authLoading, openAuthModal } = useAuth();
  const [section, setSection] = useState<DashboardSection>("overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileOrdersOpen, setMobileOrdersOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [authRequired, setAuthRequired] = useState(false);
  const [isRegisteredPartner, setIsRegisteredPartner] = useState(false);
  const [userEmail, setUserEmail] = useState("");
  const [partner, setPartner] = useState<PartnerRecord | null>(null);
  const [stats, setStats] = useState<PartnerStats | null>(null);
  const [charts, setCharts] = useState<PartnerCharts | null>(null);
  const [reviews, setReviews] = useState<PartnerReview[]>([]);
  const [orders, setOrders] = useState<AssignedOrder[]>([]);
  const [availableOrders, setAvailableOrders] = useState<AvailableOrder[]>([]);
  const [bannerError, setBannerError] = useState("");
  const [bannerSuccess, setBannerSuccess] = useState("");
  const [dutyNotice, setDutyNotice] = useState("");
  const [actionOrderId, setActionOrderId] = useState<string | null>(null);
  const [claimingOrderId, setClaimingOrderId] = useState<string | null>(null);
  const [togglingDuty, setTogglingDuty] = useState(false);
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [codOrderModal, setCodOrderModal] = useState<AssignedOrder | null>(null);
  const [codAmountInput, setCodAmountInput] = useState("");
  const [codNotesInput, setCodNotesInput] = useState("");
  const [codSubmitting, setCodSubmitting] = useState(false);
  const [chatOrder, setChatOrder] = useState<AssignedOrder | null>(null);
  const [historyQuery, setHistoryQuery] = useState("");
  const [availableFilter, setAvailableFilter] = useState<"all" | "critical" | "ready" | "cod">("all");
  const [nowTimestamp, setNowTimestamp] = useState<number>(() => Date.now());

  // Background timer to tick elapsed wait-times every 10s without network overhead
  useEffect(() => {
    const timer = setInterval(() => {
      setNowTimestamp(Date.now());
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const filteredAvailableOrders = useMemo(() => {
    return availableOrders.filter((ord) => {
      if (availableFilter === "critical") {
        const wait = ord.waitTimeMinutes ?? Math.floor((nowTimestamp - new Date(ord.created_at).getTime()) / 60000);
        return wait >= 12 || ord.urgencyTier === "CRITICAL";
      }
      if (availableFilter === "ready") {
        return ord.status === "ready_for_pickup";
      }
      if (availableFilter === "cod") {
        return ord.payment_gateway === "cash_on_delivery";
      }
      return true;
    });
  }, [availableOrders, availableFilter, nowTimestamp]);

  const criticalAvailableCount = useMemo(() => {
    return availableOrders.filter((ord) => {
      const wait = ord.waitTimeMinutes ?? Math.floor((nowTimestamp - new Date(ord.created_at).getTime()) / 60000);
      return wait >= 12 || ord.urgencyTier === "CRITICAL";
    }).length;
  }, [availableOrders, nowTimestamp]);

  const readyAvailableCount = useMemo(() => {
    return availableOrders.filter((ord) => ord.status === "ready_for_pickup").length;
  }, [availableOrders]);

  useEffect(() => {
    if (!dutyNotice) return;
    const timer = window.setTimeout(() => setDutyNotice(""), 5000);
    return () => window.clearTimeout(timer);
  }, [dutyNotice]);

  const showOutOfDuty = () => setDutyNotice(OUT_OF_DUTY_MESSAGE);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!mobileMenuRef.current?.contains(event.target as Node)) setMobileMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileMenuOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileMenuOpen]);

  const selectMobileSection = (nextSection: DashboardSection) => {
    setSection(nextSection);
    setMobileMenuOpen(false);
  };

  const fetchDashboardData = useCallback(async () => {
    try {
      const [meRes, ordRes] = await Promise.all([
        fetch("/api/delivery/me", { cache: "no-store" }),
        fetch("/api/delivery/orders", { cache: "no-store" }),
      ]);
      if (meRes.status === 401) {
        setAuthRequired(true);
        setLoading(false);
        return;
      }
      const meJson = (await meRes.json()) as DashboardMePayload & { userEmail?: string };
      setAuthRequired(false);

      if (!meJson.isRegisteredPartner) {
        setIsRegisteredPartner(false);
        setUserEmail(meJson.userEmail || "");
        setPartner(null);
        setLoading(false);
        return;
      }

      setIsRegisteredPartner(true);
      setPartner(meJson.partner);
      setStats(meJson.stats);
      setCharts(meJson.charts);
      setReviews(meJson.reviews || []);
      if (user?.id) cacheDeliveryMe(user.id, meJson);

      if (ordRes.ok) {
        const ordJson = (await ordRes.json()) as DashboardOrdersPayload;
        setOrders(ordJson.orders || []);
        setAvailableOrders(ordJson.availableOrders || []);
        if (user?.id) cacheDeliveryOrders(user.id, ordJson);
      }
    } catch {
      setBannerError("Could not sync delivery workspace. Pull or click Refresh.");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    if (authLoading) return;
    if (!user?.id) {
      setAuthRequired(true);
      setIsRegisteredPartner(false);
      setLoading(false);
      return;
    }
    const cached = getDeliveryPageCache<DashboardMePayload, DashboardOrdersPayload>(user.id);
    if (cached?.me?.isRegisteredPartner && cached.me.partner && cached.me.stats && cached.me.charts && cached.orders) {
      setIsRegisteredPartner(true);
      setPartner(cached.me.partner);
      setStats(cached.me.stats);
      setCharts(cached.me.charts);
      setReviews(cached.me.reviews || []);
      setOrders(cached.orders.orders || []);
      setAvailableOrders(cached.orders.availableOrders || []);
      setLoading(false);
    }
    void fetchDashboardData();
  }, [authLoading, fetchDashboardData, user?.id]);

  // Real-time Supabase subscriptions for immediate order, COD, rating, and message updates
  useEffect(() => {
    if (!partner?.id) return;
    const supabase = createClient();

    const channel = supabase
      .channel(`delivery-partner-live-${partner.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "orders",
        },
        () => {
          void fetchDashboardData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "cod_collections",
          filter: `delivery_partner_id=eq.${partner.id}`,
        },
        () => {
          void fetchDashboardData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "delivery_ratings",
          filter: `delivery_partner_id=eq.${partner.id}`,
        },
        () => {
          void fetchDashboardData();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "order_messages",
        },
        () => {
          void fetchDashboardData();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [partner?.id, fetchDashboardData]);

  const activeOrders = useMemo(
    () => orders.filter((o) => !CLOSED_STATUSES.has(o.status)),
    [orders]
  );

  const completedOrders = useMemo(
    () => orders.filter((o) => o.status === "delivered"),
    [orders]
  );

  const codOrders = useMemo(
    () => orders.filter((o) => o.payment_gateway === "cash_on_delivery" && o.status !== "cancelled"),
    [orders]
  );

  const filteredHistory = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.order_number.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.addressText.toLowerCase().includes(q)
    );
  }, [orders, historyQuery]);

  const handleToggleDuty = async () => {
    if (!partner || togglingDuty) return;
    setTogglingDuty(true);
    setBannerError("");
    try {
      const nextOnline = !partner.is_online;
      const res = await fetch("/api/delivery/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isOnline: nextOnline }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBannerError(json.error || "Could not update availability.");
      } else {
        setPartner(json.partner);
        setBannerSuccess(nextOnline ? "You are now Online and visible for dispatch." : "Duty paused (Offline).");
      }
    } catch {
      setBannerError("Network error updating availability.");
    } finally {
      setTogglingDuty(false);
    }
  };

  const handleClaimOrder = async (order: AvailableOrder) => {
    if (!partner?.is_online) {
      showOutOfDuty();
      return;
    }
    if (claimingOrderId) return;
    setClaimingOrderId(order.id);
    setBannerError("");
    setBannerSuccess("");
    try {
      const res = await fetch(`/api/delivery/orders/${order.id}/claim`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.error === OUT_OF_DUTY_MESSAGE) showOutOfDuty();
        if (json.alreadyClaimed) {
          setAvailableOrders((prev) => prev.filter((o) => o.id !== order.id));
        }
        setBannerError(
          json.error || "Sorry, this order was already taken by another delivery partner."
        );
        await fetchDashboardData();
      } else {
        setAvailableOrders((prev) => prev.filter((o) => o.id !== order.id));
        setBannerSuccess(
          `Order #${order.order_number.replace(/^#+/, "")} selected! Added to your Active Deliveries.`
        );
        await fetchDashboardData();
      }
    } catch {
      setBannerError("Network error while claiming order. Refreshing open orders...");
      await fetchDashboardData();
    } finally {
      setClaimingOrderId(null);
    }
  };

  const handleAdvanceStage = async (order: AssignedOrder, targetStage: string) => {
    if (!partner?.is_online) {
      showOutOfDuty();
      return;
    }
    setActionOrderId(order.id);
    setBannerError("");
    setBannerSuccess("");
    try {
      const payload: { targetStage: string; otp?: string } = { targetStage };
      const otpVal = otpInputs[order.id]?.trim();
      if (targetStage === "delivered" && otpVal) {
        payload.otp = otpVal;
      }
      const res = await fetch(`/api/delivery/orders/${order.id}/stage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.error === OUT_OF_DUTY_MESSAGE) showOutOfDuty();
        setBannerError(json.error || "Failed to update order stage.");
      } else {
        setBannerSuccess(`Order #${order.order_number} updated to ${stageLabel(targetStage)}.`);
        await fetchDashboardData();
      }
    } catch {
      setBannerError("Network error updating stage.");
    } finally {
      setActionOrderId(null);
    }
  };

  const openCodModal = (order: AssignedOrder) => {
    if (!partner?.is_online) {
      showOutOfDuty();
      return;
    }
    setCodOrderModal(order);
    setCodAmountInput(String(order.codCollection?.expected_amount ?? order.grand_total));
    setCodNotesInput("");
    setBannerError("");
  };

  const handleSubmitCod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!partner?.is_online) {
      showOutOfDuty();
      return;
    }
    if (!codOrderModal || codSubmitting) return;
    setCodSubmitting(true);
    setBannerError("");
    try {
      const res = await fetch(`/api/delivery/orders/${codOrderModal.id}/cod`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collectedAmount: Number(codAmountInput),
          notes: codNotesInput.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json.error === OUT_OF_DUTY_MESSAGE) showOutOfDuty();
        setBannerError(json.error || "COD collection confirmation failed.");
        if (json.partialFlagged || json.mismatch) {
          setCodOrderModal(null);
          await fetchDashboardData();
        }
      } else {
        setBannerSuccess(`Cash payment confirmed (${formatInr(codAmountInput)}) for #${codOrderModal.order_number}.`);
        setCodOrderModal(null);
        await fetchDashboardData();
      }
    } catch {
      setBannerError("Network error recording COD payment.");
    } finally {
      setCodSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main id="main-content" className="min-h-screen bg-[#ECE4F9] flex items-center justify-center p-6">
        <div className="w-full max-w-md min-h-[340px] flex flex-col items-center justify-center rounded-3xl bg-white p-8 border border-[#0A1068]/10 text-center shadow-sm">
          <div className="w-10 h-10 mx-auto rounded-full border-4 border-[#0A1068]/20 border-t-[#0A1068] animate-spin mb-4" />
          <h1 className="font-black text-[#0A1068] text-base mb-1">FASOO Delivery Partner Portal</h1>
          <p className="font-semibold text-[#0A1068]/70 text-xs">Loading operational dispatch view...</p>
        </div>
      </main>
    );
  }

  if (authRequired) {
    return (
      <main id="main-content" className="min-h-screen bg-[#ECE4F9] flex items-center justify-center p-6">
        <div className="w-full max-w-md min-h-[340px] flex flex-col items-center justify-center rounded-3xl bg-white p-8 border border-[#0A1068]/15 shadow-sm text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center font-black text-xl mb-4">
            <BrandLogo markOnly decorative className="h-full w-full" />
          </div>
          <h1 className="text-2xl font-black text-[#0A1068]">Delivery Partner Sign In</h1>
          <p className="mt-2 text-sm text-[#0A1068]/70">
            Sign in with your assigned FASOO rider account to manage live orders, COD cash collection, and ratings.
          </p>
          <div className="mt-6 w-full flex flex-col gap-3">
            <button
              type="button"
              onClick={() =>
                openAuthModal("signin", "Sign in with your registered FASOO delivery partner account")
              }
              className="w-full rounded-xl bg-[#0A1068] text-[#CCFF00] py-3.5 font-extrabold text-sm hover:bg-[#0d1582] transition-colors cursor-pointer"
            >
              Sign In to Delivery Portal
            </button>
            <Link
              href="/"
              className="w-full rounded-xl bg-[#ECE4F9]/60 text-[#0A1068] py-3 font-bold text-xs hover:bg-[#ECE4F9] transition-colors"
            >
              Back to Storefront
            </Link>
          </div>
        </div>
      </main>
    );
  }

  if (!isRegisteredPartner || !partner || !stats || !charts) {
    return (
      <main id="main-content" className="min-h-screen bg-[#ECE4F9] flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-3xl bg-white p-8 border border-[#0A1068]/15 shadow-sm">
          <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold">
            Rider Access Required
          </span>
          <h1 className="mt-3 text-2xl font-black text-[#0A1068]">
            Account Not Linked as a Delivery Partner
          </h1>
          <p className="mt-2 text-sm text-[#0A1068]/75 leading-relaxed">
            You are signed in as <span className="font-bold text-[#0A1068]">{userEmail || "this account"}</span>, which does not have an active delivery partner profile yet. Ask your FASOO administrator to onboard or activate your rider profile under <span className="font-bold">/admin</span>.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/profile"
              className="px-5 py-3 rounded-xl bg-[#0A1068] text-[#CCFF00] text-sm font-extrabold"
            >
              Customer Dashboard
            </Link>
            <Link
              href="/partner"
              className="px-5 py-3 rounded-xl border border-[#0A1068]/20 text-[#0A1068] text-sm font-bold"
            >
              Fleet Application Info
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#ECE4F9] text-[#0A1068] pb-8 sm:pb-12 w-full max-w-full min-w-0 overflow-x-clip">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-30 bg-[#0A1068] text-white border-b border-white/10 shadow-md w-full max-w-full">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/"
              className="w-9 h-9 rounded-xl bg-[#CCFF00] text-[#0A1068] font-black text-lg flex items-center justify-center shrink-0"
              aria-label="FASOO Home"
            >
              <BrandLogo markOnly decorative className="h-full w-full" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-black tracking-tight truncate">
                  {partner.full_name}
                </h1>
                <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-white/15 text-[10px] font-bold tracking-wide">
                  {partner.partner_code}
                </span>
              </div>
              <p className="text-[11px] text-white/70 truncate">
                {partner.vehicle_type} • Rating: {Number(stats.averageRating || 0).toFixed(1)}/5 ({stats.totalReviews})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleDuty}
              disabled={togglingDuty || partner.account_status !== "active"}
              className={`min-h-[38px] px-3 sm:px-4 rounded-xl text-xs font-extrabold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                partner.is_online
                  ? "bg-[#CCFF00] text-[#0A1068]"
                  : "bg-white/15 text-white hover:bg-white/25"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  partner.is_online ? "bg-emerald-600" : "bg-white/50"
                }`}
              />
              {partner.is_online ? "Online" : "Offline"}
            </button>

            <Link
              href="/delivery/profile"
              className="hidden sm:flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/20 px-2.5 py-1.5 transition-colors"
            >
              {partner.avatar_url ? (
                <Image
                  src={partner.avatar_url}
                  alt={partner.full_name}
                  width={28}
                  height={28}
                  className="w-7 h-7 rounded-full object-cover border border-white/30"
                />
              ) : (
                <span className="w-7 h-7 rounded-full bg-[#CCFF00]/20 text-[#CCFF00] font-black text-xs flex items-center justify-center">
                  {partner.full_name.slice(0, 2).toUpperCase()}
                </span>
              )}
              <span className="hidden md:inline text-xs font-bold">My Profile</span>
            </Link>
            <div ref={mobileMenuRef} className="relative sm:hidden">
              <button
                type="button"
                aria-label="Delivery menu"
                aria-expanded={mobileMenuOpen}
                aria-controls="delivery-mobile-menu"
                onClick={() => setMobileMenuOpen((open) => !open)}
                className="h-10 w-10 rounded-xl border border-white/20 bg-white/10 flex flex-col items-center justify-center gap-1 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#CCFF00]"
              >
                <span className="w-4 h-0.5 rounded bg-white" />
                <span className="w-4 h-0.5 rounded bg-white" />
                <span className="w-4 h-0.5 rounded bg-white" />
              </button>
              {mobileMenuOpen && (
                <nav
                  id="delivery-mobile-menu"
                  aria-label="Delivery sections"
                  className="absolute right-0 top-[calc(100%+12px)] w-[min(20rem,calc(100vw-2rem))] max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-2xl border border-[#0A1068]/10 bg-white p-2 text-[#0A1068] shadow-2xl"
                >
                  <button type="button" aria-current={section === "overview" ? "page" : undefined}
                    onClick={() => selectMobileSection("overview")}
                    className={`w-full rounded-xl px-4 py-3 text-left text-sm font-bold ${section === "overview" ? "bg-[#ECE4F9]" : "hover:bg-[#ECE4F9]/70"}`}>
                    Orders Home
                  </button>
                  <button type="button" aria-expanded={mobileOrdersOpen} aria-controls="delivery-mobile-orders"
                    onClick={() => setMobileOrdersOpen((open) => !open)}
                    className="w-full rounded-xl px-4 py-3 flex items-center justify-between text-left text-sm font-bold hover:bg-[#ECE4F9]/70">
                    <span>Orders</span>
                    <span aria-hidden="true" className={`text-lg leading-none transition-transform ${mobileOrdersOpen ? "rotate-90" : ""}`}>›</span>
                  </button>
                  {mobileOrdersOpen && (
                    <div id="delivery-mobile-orders" className="ml-3 border-l-2 border-[#ECE4F9] pl-2">
                      {MOBILE_ORDER_SECTIONS.map((id) => {
                        const count = id === "available" ? availableOrders.length : id === "active" ? activeOrders.length : null;
                        return (
                          <button key={id} type="button" aria-current={section === id ? "page" : undefined}
                            onClick={() => selectMobileSection(id)}
                            className={`w-full rounded-xl px-3 py-2.5 flex items-center justify-between text-left text-sm font-semibold ${section === id ? "bg-[#ECE4F9]" : "hover:bg-[#ECE4F9]/70"}`}>
                            <span>{MOBILE_ORDER_LABELS[id]}</span>
                            {count !== null && <span className="rounded-full bg-[#0A1068] px-2 py-0.5 text-[11px] text-white tabular-nums">{count}</span>}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  <div className="my-1 border-t border-[#0A1068]/10" />
                  {(["statistics", "cod", "performance", "ratings"] as DashboardSection[]).map((id) => (
                    <button key={id} type="button" aria-current={section === id ? "page" : undefined}
                      onClick={() => selectMobileSection(id)}
                      className={`w-full rounded-xl px-4 py-3 text-left text-sm font-bold ${section === id ? "bg-[#ECE4F9]" : "hover:bg-[#ECE4F9]/70"}`}>
                      {MOBILE_ORDER_LABELS[id]}
                    </button>
                  ))}
                  <Link href="/delivery/profile" onClick={() => setMobileMenuOpen(false)}
                    className="block rounded-xl px-4 py-3 text-sm font-bold hover:bg-[#ECE4F9]/70">
                    My Profile
                  </Link>
                </nav>
              )}
            </div>
          </div>
        </div>

        {/* Horizontal Sub-Navigation Tabs */}
        <div className="hidden sm:block max-w-7xl mx-auto px-4 sm:px-6 overflow-x-auto no-scrollbar border-t border-white/10 overscroll-x-contain touch-pan-x">
          <nav className="flex items-center gap-1 py-2" aria-label="Delivery sections">
            {SECTION_TABS.map((t) => {
              const isSelected = section === t.id;
              const badgeCount =
                t.id === "available"
                  ? availableOrders.length
                  : t.id === "active"
                  ? activeOrders.length
                  : t.id === "cod"
                  ? stats.pendingCodCount
                  : 0;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSection(t.id)}
                  className={`shrink-0 min-h-[36px] px-3.5 rounded-xl text-xs font-extrabold transition-colors cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? "bg-[#CCFF00] text-[#0A1068]"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span>{t.label}</span>
                  {badgeCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                        isSelected
                          ? "bg-[#0A1068] text-[#CCFF00]"
                          : "bg-white/20 text-white"
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content Container */}
      <main id="main-content" className="flex-1 min-w-0 w-full max-w-full mx-auto max-w-7xl px-4 sm:px-6 pt-5 pb-8 space-y-5 overflow-x-clip">
        {partner.account_status !== "active" && (
          <div className="rounded-2xl bg-red-600 text-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm">
            <div>
              <p className="font-black text-sm">
                Account Status: {partner.account_status.toUpperCase()}
              </p>
              <p className="text-xs text-white/90">
                Your rider account is deactivated. Delivery stage updates and new dispatch actions are blocked until reactivated by Admin.
              </p>
            </div>
          </div>
        )}

        {bannerError && (
          <div className="rounded-2xl bg-red-50 border border-red-200 text-red-800 px-4 py-3 text-xs font-bold flex items-center justify-between gap-3">
            <span>{bannerError}</span>
            <button
              type="button"
              onClick={() => setBannerError("")}
              className="text-red-700 underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {bannerSuccess && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 text-xs font-bold flex items-center justify-between gap-3">
            <span>{bannerSuccess}</span>
            <button
              type="button"
              onClick={() => setBannerSuccess("")}
              className="text-emerald-700 underline shrink-0 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* STATISTICS */}
        {section === "statistics" && (
          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-black text-[#0A1068]">Delivery Statistics</h2>
              <p className="text-xs text-[#0A1068]/65">Your assignments, completed deliveries, ratings, and cash summary.</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
              <KpiCard label="Total Assigned" value={stats.totalAssignedOrders} />
              <KpiCard label="Accepted Orders" value={stats.totalAcceptedOrders} />
              <KpiCard label="Awaiting Pickup" value={stats.awaitingPickupOrders} />
              <KpiCard
                label="Active Deliveries"
                value={stats.activeDeliveries}
                highlight={stats.activeDeliveries > 0}
              />
              <KpiCard label="Completed (Lifetime)" value={stats.completedDeliveries} />
              <KpiCard label="Completed Today" value={stats.completedToday} />
              <KpiCard label="Completed This Week" value={stats.completedThisWeek} />
              <KpiCard label="Completed This Month" value={stats.completedThisMonth} />
              <KpiCard label="Cancelled Orders" value={stats.cancelledDeliveries} />
              <KpiCard
                label="Average Rating"
                value={`${Number(stats.averageRating || 0).toFixed(2)} / 5`}
                sub={`${stats.totalReviews} verified reviews`}
              />
              <KpiCard
                label="Pending COD Cash"
                value={formatInr(stats.pendingCodAmount)}
                sub={`${stats.pendingCodCount} orders due`}
                warn={stats.pendingCodCount > 0}
              />
              <KpiCard
                label="Total COD Collected"
                value={formatInr(stats.collectedCodAmount)}
                sub={`${stats.collectedCodCount} settlements`}
              />
            </div>
          </section>
        )}

        {/* ORDERS HOME */}
        {section === "overview" && (
          <div className="space-y-6">
            {/* Active Deliveries Quick Action Queue */}
            <section className="rounded-3xl bg-white border border-[#0A1068]/10 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-black text-[#0A1068]">
                    Live Dispatch Queue ({activeOrders.length})
                  </h2>
                  <p className="text-xs text-[#0A1068]/65">
                    Tap the next action button as you progress from restaurant pickup to customer handover.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchDashboardData()}
                  className="min-h-[36px] px-3.5 rounded-xl bg-[#ECE4F9] text-[#0A1068] text-xs font-extrabold hover:bg-[#ded2f6] transition-colors cursor-pointer"
                >
                  Refresh
                </button>
              </div>

              {activeOrders.length === 0 ? (
                <div className="rounded-2xl bg-[#ECE4F9]/50 p-6 text-center text-sm text-[#0A1068]/65 font-semibold">
                  No active deliveries right now. Keep duty Online or claim an open order below.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {activeOrders.map((ord) => (
                    <DeliveryOrderCard
                      key={ord.id}
                      order={ord}
                      isAccountActive={partner.account_status === "active"}
                      isSubmitting={actionOrderId === ord.id}
                      otpValue={otpInputs[ord.id] || ""}
                      onOtpChange={(val) =>
                        setOtpInputs((prev) => ({ ...prev, [ord.id]: val }))
                      }
                      onAdvanceStage={handleAdvanceStage}
                      onOpenCodModal={openCodModal}
                      onOpenChat={(o) => setChatOrder(o)}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Open Food Orders Pool (Self-Selection with FIFO Queue) */}
            <section className="rounded-3xl bg-white border border-[#0A1068]/10 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-black text-[#0A1068]">
                      Open Food Orders Pool ({availableOrders.length})
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#0A1068] text-[#CCFF00] text-[10px] font-black uppercase tracking-wider">
                      FIFO Queue Active
                    </span>
                  </div>
                  <p className="text-xs text-[#0A1068]/65 mt-0.5">
                    Orders are prioritized by wait-time (oldest orders first). First partner to claim locks it immediately.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSection("available")}
                  className="min-h-[36px] px-3.5 rounded-xl bg-[#CCFF00] text-[#0A1068] text-xs font-extrabold hover:bg-[#b8e600] transition-colors cursor-pointer shrink-0"
                >
                  View Full Pool
                </button>
              </div>

              {criticalAvailableCount > 0 && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-800 flex items-center justify-between gap-2">
                  <span>{criticalAvailableCount} order(s) waiting over 12 mins. Expedite these first.</span>
                  <span className="text-[10px] uppercase bg-red-200 text-red-900 px-2 py-0.5 rounded font-black shrink-0">
                    High Priority
                  </span>
                </div>
              )}

              {availableOrders.length === 0 ? (
                <div className="rounded-2xl bg-[#ECE4F9]/40 p-5 text-center text-xs text-[#0A1068]/65 font-semibold">
                  No unassigned open orders right now. New customer orders appear here in real time.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {availableOrders.map((ord) => (
                    <AvailableOrderCard
                      key={ord.id}
                      order={ord}
                      isAccountActive={partner.account_status === "active"}
                      isOnline={partner.is_online}
                      isClaiming={claimingOrderId === ord.id}
                      nowTimestamp={nowTimestamp}
                      onClaim={handleClaimOrder}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* AVAILABLE OPEN ORDERS WITH BIFURCATION FILTERS */}
        {section === "available" && (
          <section className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-xl font-black text-[#0A1068]">
                    Available Open Orders ({availableOrders.length})
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#0A1068] text-[#CCFF00] text-[10px] font-black uppercase tracking-wider">
                    Strict FIFO Dispatch
                  </span>
                </div>
                <p className="text-xs text-[#0A1068]/65 mt-0.5">
                  Showing oldest pending orders first. Claim an order to lock it for your route.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void fetchDashboardData()}
                className="min-h-[38px] px-4 rounded-xl bg-white border border-[#0A1068]/15 text-[#0A1068] text-xs font-extrabold cursor-pointer hover:bg-slate-50 transition-colors"
              >
                Refresh Queue
              </button>
            </div>

            {/* Bifurcation Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setAvailableFilter("all")}
                className={`min-h-[34px] px-3.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
                  availableFilter === "all"
                    ? "bg-[#0A1068] text-[#CCFF00] shadow-xs"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                All Orders ({availableOrders.length})
              </button>

              <button
                type="button"
                onClick={() => setAvailableFilter("critical")}
                className={`min-h-[34px] px-3.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  availableFilter === "critical"
                    ? "bg-red-700 text-white shadow-xs"
                    : "bg-white border border-red-200 text-red-700 hover:bg-red-50"
                }`}
              >
                <span>Critical Wait (&gt;12m)</span>
                {criticalAvailableCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-red-100 text-red-900 text-[10px]">
                    {criticalAvailableCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setAvailableFilter("ready")}
                className={`min-h-[34px] px-3.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                  availableFilter === "ready"
                    ? "bg-emerald-700 text-white shadow-xs"
                    : "bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                }`}
              >
                <span>Kitchen Ready</span>
                {readyAvailableCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-emerald-100 text-emerald-900 text-[10px]">
                    {readyAvailableCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setAvailableFilter("cod")}
                className={`min-h-[34px] px-3.5 rounded-xl text-xs font-black transition-all cursor-pointer whitespace-nowrap ${
                  availableFilter === "cod"
                    ? "bg-[#0A1068] text-[#CCFF00] shadow-xs"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                }`}
              >
                Cash on Delivery
              </button>
            </div>

            {filteredAvailableOrders.length === 0 ? (
              <div className="rounded-3xl bg-white p-10 border border-[#0A1068]/10 text-center text-sm font-semibold text-[#0A1068]/65">
                {availableOrders.length === 0
                  ? "All incoming orders are currently claimed. Stay Online to catch the next order."
                  : "No orders match the selected queue filter."}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredAvailableOrders.map((ord) => (
                  <AvailableOrderCard
                    key={ord.id}
                    order={ord}
                    isAccountActive={partner.account_status === "active"}
                    isOnline={partner.is_online}
                    isClaiming={claimingOrderId === ord.id}
                    nowTimestamp={nowTimestamp}
                    onClaim={handleClaimOrder}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* ACTIVE DELIVERIES */}
        {section === "active" && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-black text-[#0A1068]">
                Active Deliveries ({activeOrders.length})
              </h2>
            </div>
            {activeOrders.length === 0 ? (
              <div className="rounded-3xl bg-white p-10 border border-[#0A1068]/10 text-center text-sm font-semibold text-[#0A1068]/65">
                All assigned deliveries are currently settled. Check My Orders or History for past trips.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {activeOrders.map((ord) => (
                  <DeliveryOrderCard
                    key={ord.id}
                    order={ord}
                    isAccountActive={partner.account_status === "active"}
                    isSubmitting={actionOrderId === ord.id}
                    otpValue={otpInputs[ord.id] || ""}
                    onOtpChange={(val) =>
                      setOtpInputs((prev) => ({ ...prev, [ord.id]: val }))
                    }
                    onAdvanceStage={handleAdvanceStage}
                    onOpenCodModal={openCodModal}
                    onOpenChat={(o) => setChatOrder(o)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* MY ORDERS */}
        {section === "my_orders" && (
          <section className="space-y-4">
            <h2 className="text-xl font-black text-[#0A1068]">
              My Assigned Orders ({orders.length})
            </h2>
            {orders.length === 0 ? (
              <div className="rounded-3xl bg-white p-10 border border-[#0A1068]/10 text-center text-sm font-semibold text-[#0A1068]/65">
                No orders have been assigned to you yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {orders.map((ord) => (
                  <DeliveryOrderCard
                    key={ord.id}
                    order={ord}
                    isAccountActive={partner.account_status === "active"}
                    isSubmitting={actionOrderId === ord.id}
                    otpValue={otpInputs[ord.id] || ""}
                    onOtpChange={(val) =>
                      setOtpInputs((prev) => ({ ...prev, [ord.id]: val }))
                    }
                    onAdvanceStage={handleAdvanceStage}
                    onOpenCodModal={openCodModal}
                    onOpenChat={(o) => setChatOrder(o)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* COMPLETED DELIVERIES */}
        {section === "completed" && (
          <section className="space-y-4">
            <h2 className="text-xl font-black text-[#0A1068]">
              Completed Deliveries ({completedOrders.length})
            </h2>
            {completedOrders.length === 0 ? (
              <div className="rounded-3xl bg-white p-10 border border-[#0A1068]/10 text-center text-sm font-semibold text-[#0A1068]/65">
                No completed deliveries recorded yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {completedOrders.map((ord) => (
                  <DeliveryOrderCard
                    key={ord.id}
                    order={ord}
                    isAccountActive={partner.account_status === "active"}
                    isSubmitting={false}
                    otpValue=""
                    onOtpChange={() => {}}
                    onAdvanceStage={handleAdvanceStage}
                    onOpenCodModal={openCodModal}
                    onOpenChat={(o) => setChatOrder(o)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* COD COLLECTIONS */}
        {section === "cod" && (
          <section className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <KpiCard
                label="Pending COD Count"
                value={stats.pendingCodCount}
                warn={stats.pendingCodCount > 0}
              />
              <KpiCard
                label="Pending COD Value"
                value={formatInr(stats.pendingCodAmount)}
                warn={stats.pendingCodAmount > 0}
              />
              <KpiCard label="Collected Count" value={stats.collectedCodCount} />
              <KpiCard label="Collected Value" value={formatInr(stats.collectedCodAmount)} />
            </div>

            <div className="rounded-3xl bg-white border border-[#0A1068]/10 overflow-hidden shadow-xs">
              <div className="p-5 border-b border-[#0A1068]/10">
                <h2 className="text-lg font-black text-[#0A1068]">
                  Cash on Delivery (COD) Collections
                </h2>
                <p className="text-xs text-[#0A1068]/65">
                  Confirm exact cash handed over by the customer before marking COD orders Delivered.
                </p>
              </div>
              {codOrders.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#0A1068]/65 font-semibold">
                  No Cash on Delivery orders assigned.
                </div>
              ) : (
                <div className="divide-y divide-[#0A1068]/10">
                  {codOrders.map((ord) => {
                    const codStatus =
                      ord.codCollection?.status ||
                      (ord.payment_status === "captured" ? "collected" : "pending");
                    const isCollected = codStatus === "collected" || codStatus === "reconciled";
                    const isMismatch = codStatus === "partial_review";
                    return (
                      <div
                        key={ord.id}
                        className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-black text-sm text-[#0A1068]">
                              #{ord.order_number}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                                isCollected
                                  ? "bg-emerald-100 text-emerald-800"
                                  : isMismatch
                                  ? "bg-red-100 text-red-800"
                                  : "bg-amber-100 text-amber-800"
                              }`}
                            >
                              {codStatus.replace(/_/g, " ")}
                            </span>
                          </div>
                          <p className="text-xs text-[#0A1068]/70 mt-1">
                            {ord.customerName} • Expected {formatInr(ord.grand_total)}
                          </p>
                          {ord.codCollection?.collected_at && (
                            <p className="text-[11px] text-emerald-700 font-semibold mt-0.5">
                              Collected {formatInr(ord.codCollection.collected_amount)} at{" "}
                              {formatIstDateTime(ord.codCollection.collected_at)}
                            </p>
                          )}
                        </div>
                        {!isCollected && partner.account_status === "active" && (
                          <button
                            type="button"
                            onClick={() => openCodModal(ord)}
                            className="min-h-[42px] px-4 rounded-xl bg-[#0A1068] text-[#CCFF00] text-xs font-extrabold hover:bg-[#0d1582] transition-colors cursor-pointer shrink-0"
                          >
                            Confirm COD Cash ({formatInr(ord.grand_total)})
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* MY PERFORMANCE */}
        {section === "performance" && (
          <section className="space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
              <KpiCard label="Today Completed" value={stats.completedToday} />
              <KpiCard label="This Week Completed" value={stats.completedThisWeek} />
              <KpiCard label="This Month Completed" value={stats.completedThisMonth} />
              <KpiCard
                label="Avg Delivery Time"
                value={stats.avgDeliveryMinutes !== null ? `${stats.avgDeliveryMinutes} mins` : "—"}
              />
            </div>

            <DeliveryCharts
              dailyLast7={charts.dailyLast7}
              monthlyTrend={charts.monthlyTrend}
              ratingBreakdown={stats.ratingBreakdown}
              totalReviews={stats.totalReviews}
            />
          </section>
        )}

        {/* MY RATINGS & REVIEWS */}
        {section === "ratings" && (
          <section className="space-y-5">
            <div className="rounded-3xl bg-white border border-[#0A1068]/10 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-black text-[#0A1068]">Customer Ratings & Feedback</h2>
                <p className="text-xs text-[#0A1068]/65 mt-0.5">
                  Calculated directly from verified customer post-delivery reviews.
                </p>
              </div>
              <div className="flex items-center gap-3 bg-[#ECE4F9]/60 px-4 py-3 rounded-2xl">
                <span className="text-3xl font-black text-[#0A1068] tabular-nums">
                  {Number(stats.averageRating || 0).toFixed(2)}
                </span>
                <div>
                  <p className="text-xs font-extrabold text-amber-600">Verified Rating</p>
                  <p className="text-[11px] font-bold text-[#0A1068]/70">
                    {stats.totalReviews} reviews
                  </p>
                </div>
              </div>
            </div>

            {reviews.length === 0 ? (
              <div className="rounded-3xl bg-white p-10 border border-[#0A1068]/10 text-center text-sm font-semibold text-[#0A1068]/65">
                No customer reviews submitted yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-2xl bg-white border border-[#0A1068]/10 p-4 space-y-2 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-[#CCFF00] text-[#0A1068] text-xs font-black tabular-nums">
                        {rev.rating}/5 • {rev.rating_label || RATING_LABELS[rev.rating] || ""}
                      </span>
                      <span className="text-[11px] font-semibold text-[#0A1068]/55">
                        {formatIstDateTime(rev.created_at)}
                      </span>
                    </div>
                    <p className="text-sm text-[#0A1068]/85 leading-relaxed">
                      {rev.review_text ? `"${rev.review_text}"` : "Customer left a star rating with no written comment."}
                    </p>
                    {rev.is_flagged && (
                      <span className="inline-block px-2 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-extrabold">
                        Flagged by Admin Review
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* DELIVERY HISTORY */}
        {section === "history" && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h2 className="text-xl font-black text-[#0A1068]">
                Full Delivery History ({filteredHistory.length})
              </h2>
              <input
                type="search"
                value={historyQuery}
                onChange={(e) => setHistoryQuery(e.target.value)}
                placeholder="Search order #, customer, area..."
                className="w-full sm:w-72 rounded-xl bg-white border border-[#0A1068]/15 px-3.5 py-2.5 text-sm font-semibold text-[#0A1068] focus:outline-none focus:border-[#0A1068]"
              />
            </div>

            <div className="rounded-3xl bg-white border border-[#0A1068]/10 overflow-hidden shadow-xs">
              {filteredHistory.length === 0 ? (
                <div className="p-8 text-center text-sm font-semibold text-[#0A1068]/65">
                  No delivery history matches your filter.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#ECE4F9]/60 text-[#0A1068] font-extrabold">
                      <tr>
                        <th className="px-4 py-3">Order</th>
                        <th className="px-4 py-3">Customer & Drop</th>
                        <th className="px-4 py-3">Payment</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#0A1068]/10">
                      {filteredHistory.map((ord) => (
                        <tr key={ord.id} className="hover:bg-[#ECE4F9]/25">
                          <td className="px-4 py-3 font-black text-[#0A1068]">
                            #{ord.order_number}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-bold text-[#0A1068]">{ord.customerName}</p>
                            <p className="text-[11px] text-[#0A1068]/65 truncate max-w-xs">
                              {ord.addressText}
                            </p>
                          </td>
                          <td className="px-4 py-3 tabular-nums font-bold">
                            {formatInr(ord.grand_total)}
                            <span className="block text-[10px] font-semibold text-[#0A1068]/60">
                              {ord.payment_gateway === "cash_on_delivery" ? "COD" : "Prepaid"} •{" "}
                              {ord.payment_status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="inline-block px-2 py-0.5 rounded-full bg-[#ECE4F9] text-[#0A1068] text-[10px] font-extrabold">
                              {stageLabel(ord.delivery_stage || ord.status)}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-[11px] text-[#0A1068]/65 whitespace-nowrap">
                            {formatIstDateTime(ord.delivered_at || ord.assigned_at || ord.created_at)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {dutyNotice && (
        <div role="alert" className="fixed bottom-5 left-4 right-4 z-50 mx-auto max-w-md rounded-2xl bg-[#0A1068] px-5 py-4 text-sm font-bold text-white shadow-2xl ring-2 ring-[#CCFF00]">
          {dutyNotice}
        </div>
      )}

      {/* COD Confirmation Modal */}
      {codOrderModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-[#0A1068]/15">
            <h3 className="text-lg font-black text-[#0A1068]">
              Confirm Cash Collection — #{codOrderModal.order_number}
            </h3>
            <p className="mt-1 text-xs text-[#0A1068]/70">
              Expected COD payable by {codOrderModal.customerName}:{" "}
              <span className="font-black text-[#0A1068]">
                {formatInr(codOrderModal.grand_total)}
              </span>
            </p>

            <form onSubmit={handleSubmitCod} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-extrabold text-[#0A1068] mb-1">
                  Exact Cash Collected (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={codAmountInput}
                  onChange={(e) => setCodAmountInput(e.target.value)}
                  className="w-full rounded-xl border border-[#0A1068]/20 px-3.5 py-3 text-base font-black text-[#0A1068] tabular-nums focus:outline-none focus:border-[#0A1068]"
                />
                <p className="mt-1 text-[11px] text-[#0A1068]/60">
                  Mismatched amounts automatically flag this order for Admin Cash Reconciliation.
                </p>
              </div>
              <div>
                <label className="block text-xs font-extrabold text-[#0A1068] mb-1">
                  Collection Note (Optional)
                </label>
                <input
                  type="text"
                  value={codNotesInput}
                  onChange={(e) => setCodNotesInput(e.target.value)}
                  placeholder="e.g. Received exact cash at gate"
                  className="w-full rounded-xl border border-[#0A1068]/20 px-3.5 py-2.5 text-sm font-medium text-[#0A1068] focus:outline-none focus:border-[#0A1068]"
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCodOrderModal(null)}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#ECE4F9] text-[#0A1068] text-xs font-extrabold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={codSubmitting}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#0A1068] text-[#CCFF00] text-xs font-extrabold hover:bg-[#0d1582] disabled:opacity-50 cursor-pointer"
                >
                  {codSubmitting ? "Confirming..." : "Mark Payment Received"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Live Customer <-> Rider Chat Drawer */}
      {chatOrder && (
        <OrderChatDrawer
          orderId={chatOrder.id}
          orderNumber={chatOrder.order_number}
          peerName={chatOrder.customerName}
          viewerRole="delivery_partner"
          isClosedOrder={CLOSED_STATUSES.has(chatOrder.status)}
          onClose={() => setChatOrder(null)}
          onMessagesRead={() => void fetchDashboardData()}
        />
      )}
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  highlight = false,
  warn = false,
}: {
  label: string;
  value: string | number;
  sub?: string;
  highlight?: boolean;
  warn?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl p-4 border shadow-xs transition-colors ${
        highlight
          ? "bg-[#0A1068] text-white border-[#0A1068]"
          : warn
          ? "bg-amber-50 text-[#0A1068] border-amber-300"
          : "bg-white text-[#0A1068] border-[#0A1068]/10"
      }`}
    >
      <p
        className={`text-[11px] font-bold uppercase tracking-wide ${
          highlight ? "text-[#CCFF00]" : "text-[#0A1068]/60"
        }`}
      >
        {label}
      </p>
      <p className="mt-1.5 text-2xl font-black tabular-nums">{value}</p>
      {sub && (
        <p
          className={`mt-1 text-[11px] font-semibold ${
            highlight ? "text-white/75" : "text-[#0A1068]/65"
          }`}
        >
          {sub}
        </p>
      )}
    </div>
  );
}

function AvailableOrderCard({
  order,
  isAccountActive,
  isOnline,
  isClaiming,
  nowTimestamp,
  onClaim,
}: {
  order: AvailableOrder;
  isAccountActive: boolean;
  isOnline: boolean;
  isClaiming: boolean;
  nowTimestamp?: number;
  onClaim: (order: AvailableOrder) => void;
}) {
  const elapsedMinutes = Math.max(
    0,
    Math.floor(((nowTimestamp || Date.now()) - new Date(order.created_at).getTime()) / 60000)
  );

  const isCritical = order.urgencyTier === "CRITICAL" || elapsedMinutes >= 12;
  const isHigh = order.urgencyTier === "HIGH" || (elapsedMinutes >= 6 && elapsedMinutes < 12);
  const isReady = order.status === "ready_for_pickup";

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 space-y-3 shadow-xs transition-all ${
        isCritical
          ? "bg-red-50/50 border-red-200 ring-1 ring-red-300/40"
          : isReady
          ? "bg-emerald-50/40 border-emerald-200"
          : "bg-[#ECE4F9]/30 border-[#0A1068]/15"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="font-black text-base text-[#0A1068]">
              #{order.order_number.replace(/^#+/, "")}
            </span>

            {/* FIFO Queue Priority Badge */}
            <span className="px-2 py-0.5 rounded-full bg-[#0A1068] text-[#CCFF00] text-[10px] font-black uppercase tracking-wider">
              FIFO #{order.queuePosition || 1}
            </span>

            {/* SLA Wait-Time Urgency Badge */}
            {isCritical ? (
              <span className="px-2.5 py-0.5 rounded-full bg-red-100 border border-red-300 text-red-800 text-[10px] font-black uppercase inline-flex items-center gap-1 animate-pulse">
                <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                Waiting {elapsedMinutes}m • Critical Pick
              </span>
            ) : isHigh ? (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-800 text-[10px] font-black uppercase inline-flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                Waiting {elapsedMinutes}m • Priority
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-700 text-[10px] font-bold">
                Waiting {elapsedMinutes}m
              </span>
            )}

            {isReady && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-800 text-[10px] font-black uppercase">
                Kitchen Ready
              </span>
            )}

            <span className="px-2 py-0.5 rounded-full bg-white text-[#0A1068] border border-[#0A1068]/15 text-[10px] font-extrabold">
              {order.payment_gateway === "cash_on_delivery" ? "COD" : "Prepaid"} •{" "}
              {formatInr(order.grand_total)}
            </span>
          </div>
          <p className="text-xs font-bold text-[#0A1068] mt-1">{order.customerName}</p>
          <p className="text-xs text-[#0A1068]/70 leading-snug mt-0.5">{order.addressText}</p>
        </div>
        <span className="text-[11px] font-semibold text-[#0A1068]/55 whitespace-nowrap">
          {formatIstDateTime(order.created_at)}
        </span>
      </div>

      {order.items.length > 0 && (
        <div className="rounded-xl bg-white px-3 py-2 text-xs space-y-1 border border-[#0A1068]/10">
          {order.items.map((item, idx) => (
            <div key={idx} className="flex justify-between gap-2 font-semibold text-[#0A1068]">
              <span>
                {item.quantity}x {item.item_name}
              </span>
              <span className="tabular-nums">{formatInr(item.subtotal)}</span>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        disabled={!isAccountActive || isClaiming}
        onClick={() => onClaim(order)}
        className={`w-full min-h-[44px] px-4 rounded-xl text-xs font-black transition-colors disabled:opacity-45 cursor-pointer flex items-center justify-center gap-1.5 ${
          isCritical
            ? "bg-red-700 hover:bg-red-800 text-white shadow-sm"
            : "bg-[#0A1068] hover:bg-[#0d1582] text-[#CCFF00]"
        }`}
      >
        {isClaiming
          ? "Claiming Order..."
          : !isOnline
          ? "Switch Online to Select Order"
          : isCritical
          ? "Expedite Critical Order →"
          : "Select & Deliver Order"}
      </button>
    </div>
  );
}

function DeliveryOrderCard({
  order,
  isAccountActive,
  isSubmitting,
  otpValue,
  onOtpChange,
  onAdvanceStage,
  onOpenCodModal,
  onOpenChat,
}: {
  order: AssignedOrder;
  isAccountActive: boolean;
  isSubmitting: boolean;
  otpValue: string;
  onOtpChange: (v: string) => void;
  onAdvanceStage: (order: AssignedOrder, targetStage: string) => void;
  onOpenCodModal: (order: AssignedOrder) => void;
  onOpenChat: (order: AssignedOrder) => void;
}) {
  const isClosed = CLOSED_STATUSES.has(order.status);
  const currentStage = order.delivery_stage || order.status || "assigned";
  const nextStage = isClosed ? null : getNextPartnerStage(currentStage);
  const nextStepMeta = DELIVERY_WORKFLOW_STEPS.find((s) => s.key === nextStage);
  const isCodPending =
    order.payment_gateway === "cash_on_delivery" && order.payment_status !== "captured";
  const canMarkDelivered = !(nextStage === "delivered" && isCodPending);

  return (
    <div className="rounded-2xl bg-white border border-[#0A1068]/15 p-4 sm:p-5 space-y-3.5 shadow-xs">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-black text-base text-[#0A1068]">
              #{order.order_number}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-[#ECE4F9] text-[#0A1068] text-[10px] font-extrabold">
              {stageLabel(currentStage)}
            </span>
            {order.payment_gateway === "cash_on_delivery" ? (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                  order.payment_status === "captured"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {order.payment_status === "captured"
                  ? "COD Collected"
                  : `COD Due ${formatInr(order.grand_total)}`}
              </span>
            ) : (
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                Prepaid • {formatInr(order.grand_total)}
              </span>
            )}
          </div>
          <p className="text-xs font-bold text-[#0A1068] mt-1.5">
            {order.customerName}
          </p>
          <p className="text-xs text-[#0A1068]/70 leading-snug mt-0.5">
            {order.addressText}
          </p>
        </div>
        <span className="text-[11px] font-semibold text-[#0A1068]/55 whitespace-nowrap">
          {formatIstDateTime(order.created_at)}
        </span>
      </div>

      {/* Items Summary */}
      <div className="rounded-xl bg-[#ECE4F9]/45 px-3 py-2 text-xs space-y-1">
        {order.items.map((item, idx) => (
          <div key={idx} className="flex justify-between gap-2 font-semibold text-[#0A1068]">
            <span>
              {item.quantity}x {item.item_name}
            </span>
            <span className="tabular-nums">{formatInr(item.subtotal)}</span>
          </div>
        ))}
        {order.cooking_instructions && (
          <p className="text-[11px] text-amber-800 font-bold pt-1 border-t border-[#0A1068]/10">
            Note: {order.cooking_instructions}
          </p>
        )}
      </div>

      {/* COD Notice when waiting for delivery completion */}
      {!isClosed && isCodPending && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <p className="text-xs font-bold text-amber-900">
            Collect {formatInr(order.grand_total)} cash before completing delivery.
          </p>
          <button
            type="button"
            disabled={!isAccountActive}
            onClick={() => onOpenCodModal(order)}
            className="min-h-[38px] px-3.5 rounded-xl bg-amber-600 text-white text-xs font-extrabold hover:bg-amber-700 disabled:opacity-50 cursor-pointer shrink-0"
          >
            Confirm Cash Collected
          </button>
        </div>
      )}

      {/* Handover OTP Input at reached_customer stage */}
      {!isClosed && nextStage === "delivered" && order.hasDeliveryOtp !== false && (
        <div>
          <label className="block text-[11px] font-extrabold text-[#0A1068] mb-1">
            Customer Handover OTP (Required to Complete Delivery)
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otpValue}
            onChange={(e) => onOtpChange(e.target.value)}
            placeholder="Enter 4-digit OTP from customer"
            className="w-full rounded-xl border border-[#0A1068]/20 px-3 py-2.5 text-sm font-black tracking-widest text-[#0A1068] tabular-nums focus:outline-none focus:border-[#0A1068]"
          />
        </div>
      )}

      {/* Communication + Primary Workflow Action */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        {!isClosed && order.customerPhone && (
          <a
            href={`tel:${order.customerPhone}`}
            className="min-h-[42px] px-3.5 rounded-xl border border-[#0A1068]/20 text-[#0A1068] text-xs font-extrabold flex items-center gap-1.5 hover:bg-[#ECE4F9]/50 transition-colors"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.37 1.9.72 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.35 1.85.59 2.81.72A2 2 0 0 1 22 16.92z" />
            </svg>
            Call Customer
          </a>
        )}

        <button
          type="button"
          onClick={() => onOpenChat(order)}
          className="min-h-[42px] px-3.5 rounded-xl border border-[#0A1068]/20 text-[#0A1068] text-xs font-extrabold flex items-center gap-1.5 hover:bg-[#ECE4F9]/50 transition-colors cursor-pointer"
        >
          <span>Chat</span>
          {order.unreadMessagesCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] tabular-nums">
              {order.unreadMessagesCount}
            </span>
          )}
        </button>

        {nextStage && nextStepMeta && (
          <button
            type="button"
            disabled={!isAccountActive || isSubmitting || !canMarkDelivered}
            onClick={() => onAdvanceStage(order, nextStage)}
            className="flex-1 min-h-[44px] px-4 rounded-xl bg-[#0A1068] text-[#CCFF00] text-xs font-black hover:bg-[#0d1582] transition-colors disabled:opacity-45 cursor-pointer"
          >
            {isSubmitting
              ? "Updating..."
              : !canMarkDelivered
              ? "Collect COD Cash First"
              : nextStepMeta.partnerActionLabel}
          </button>
        )}
      </div>

      {/* Review summary if delivered & rated */}
      {order.rating && (
        <div className="rounded-xl bg-[#CCFF00]/25 border border-[#0A1068]/10 px-3 py-2 text-xs">
          <span className="font-black text-[#0A1068]">
            Customer Rated: {order.rating.rating}/5 ({order.rating.rating_label})
          </span>
          {order.rating.review_text && (
            <p className="text-[#0A1068]/80 mt-0.5">&ldquo;{order.rating.review_text}&rdquo;</p>
          )}
        </div>
      )}
    </div>
  );
}
