"use client";

import { BrandLogo } from "@/components/BrandLogo";
import React, { useState, useEffect, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { AdminAnalyticsPayload, AdminCustomerRow } from "@/lib/adminAnalytics";
import { SalesTrendDiagram, PaymentBreakdownDonut } from "./SalesCharts";
import { AdminDeliveryManager } from "./AdminDeliveryManager";
import { AdminApplicationsPanel } from "./AdminApplicationsPanel";

interface LiveVisitor {
  sessionId: string;
  isAuthenticated?: boolean;
  name?: string;
  email?: string | null;
  city?: string;
  location?: string;
  page?: string;
  onlineAt?: string;
}

function formatRupees(val: number): string {
  return `₹${val.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function formatDateTimeIst(iso: string | null): string {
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
    return "—";
  }
}

function escapeCsvField(val: string | number): string {
  const s = String(val ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

function downloadCustomersCsv(customers: AdminCustomerRow[]) {
  const headers = ["Name", "Email", "Phone", "Location", "City", "Orders", "Total Spent (INR)", "Last Active", "Joined"];
  const rows = customers.map((c) =>
    [
      escapeCsvField(c.name),
      escapeCsvField(c.email),
      escapeCsvField(c.phone),
      escapeCsvField(c.location),
      escapeCsvField(c.city),
      escapeCsvField(c.ordersCount),
      escapeCsvField(c.totalSpent),
      escapeCsvField(formatDateTimeIst(c.lastSignInAt)),
      escapeCsvField(formatDateTimeIst(c.createdAt)),
    ].join(",")
  );
  const csv = [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `fasoo-customers-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

/**
 * Private admin operations console with live sales diagrams, payment status, and customer directory.
 */
export function AdminDashboardClient({
  initialData,
}: {
  initialData: AdminAnalyticsPayload;
}) {
  const router = useRouter();
  const [data, setData] = useState<AdminAnalyticsPayload>(initialData);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [paymentScope, setPaymentScope] = useState<"today" | "all">("today");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [liveVisitors, setLiveVisitors] = useState<LiveVisitor[]>([]);
  const [showLiveDrawer, setShowLiveDrawer] = useState(false);
  const [activeModule, setActiveModule] = useState<"sales" | "delivery" | "applications">("sales");

  const pageSize = 20;

  // Subscribe to Supabase Realtime Presence channel to count live active visitors
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase.channel("fasoo-live-presence");

    const syncPresenceState = () => {
      const state = channel.presenceState<LiveVisitor>();
      const flattened: LiveVisitor[] = [];
      for (const key of Object.keys(state)) {
        const entries = state[key];
        if (entries && entries.length > 0) {
          flattened.push(entries[0]);
        }
      }
      setLiveVisitors(flattened);
    };

    channel
      .on("presence", { event: "sync" }, syncPresenceState)
      .on("presence", { event: "join" }, syncPresenceState)
      .on("presence", { event: "leave" }, syncPresenceState)
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    setRefreshError(null);
    try {
      const res = await fetch("/api/admin/analytics", { cache: "no-store" });
      if (res.status === 401) {
        router.refresh();
        return;
      }
      const json = await res.json();
      if (!res.ok || !json.success) {
        setRefreshError(json.error || "Could not refresh live stats.");
      } else {
        setData(json.data);
      }
    } catch {
      setRefreshError("Network error refreshing dashboard data.");
    } finally {
      setIsRefreshing(false);
    }
  }, [router]);

  const handleSignOut = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.refresh();
  };

  const filteredCustomers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return data.customers;
    return data.customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
    );
  }, [data.customers, searchTerm]);

  const totalPages = Math.max(1, Math.ceil(filteredCustomers.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pagedCustomers = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredCustomers.slice(start, start + pageSize);
  }, [filteredCustomers, safePage]);

  const activePayments =
    paymentScope === "today" ? data.summary.todayPayments : data.summary.allTimePayments;

  const { foodItemsSold, orders, revenue } = data.summary;

  return (
    <div className="min-h-screen bg-[#ECE4F9] text-[#0A1068] w-full max-w-full min-w-0 overflow-x-clip">
      {/* Dark Indigo Operations Command Bar */}
      <header className="bg-[#0A1068] text-white border-b border-indigo-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#CCFF00] text-[#0A1068] font-black text-base flex items-center justify-center flex-shrink-0">
              <BrandLogo markOnly decorative className="h-full w-full" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                FASOO Sales &amp; Operations Console
              </h1>
              <p className="text-xs font-medium text-indigo-200 mt-0.5 tabular-nums">
                IST Date: {data.todayDateLabel} · Last synced {formatDateTimeIst(data.generatedAt)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowLiveDrawer((prev) => !prev)}
              className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-bold text-white flex items-center gap-2 cursor-pointer transition-colors min-h-[40px] tabular-nums"
            >
              <span className="w-2.5 h-2.5 rounded-full bg-[#CCFF00] animate-pulse" />
              <span>{liveVisitors.length} Online Now</span>
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="px-4 py-2 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] disabled:opacity-60 text-[#0A1068] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors min-h-[40px]"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`}>
                <polyline points="23 4 23 10 17 10" />
                <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
              </svg>
              <span>{isRefreshing ? "Syncing..." : "Refresh"}</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="px-3.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-300/30 text-rose-100 text-xs font-bold cursor-pointer transition-colors min-h-[40px]"
            >
              Lock &amp; Sign Out
            </button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-3 flex overflow-x-auto no-scrollbar flex-nowrap sm:flex-wrap items-center gap-2 border-t border-white/10 pt-2.5 overscroll-x-contain touch-pan-x">
          <button
            type="button"
            onClick={() => setActiveModule("sales")}
            className={`min-h-[36px] px-4 rounded-xl text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
              activeModule === "sales"
                ? "bg-[#CCFF00] text-[#0A1068]"
                : "text-white/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            Sales &amp; Customer Analytics
          </button>
          <button
            type="button"
            onClick={() => setActiveModule("delivery")}
            className={`min-h-[36px] px-4 rounded-xl text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
              activeModule === "delivery"
                ? "bg-[#CCFF00] text-[#0A1068]"
                : "text-white/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            Delivery Fleet, COD &amp; Ratings
          </button>
          <button
            type="button"
            onClick={() => setActiveModule("applications")}
            className={`min-h-[36px] px-4 rounded-xl text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
              activeModule === "applications"
                ? "bg-[#CCFF00] text-[#0A1068]"
                : "text-white/80 hover:bg-white/10 hover:text-white"
            }`}
          >
            Partner Applications
          </button>
        </div>
      </header>

      <main className="flex-1 min-w-0 w-full max-w-full mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6 overflow-x-clip">
        {activeModule === "delivery" ? (
          <AdminDeliveryManager />
        ) : activeModule === "applications" ? (
          <AdminApplicationsPanel />
        ) : (
          <>
        {refreshError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-bold">
            {refreshError}
          </div>
        )}

        {/* Expandable Active Live Visitors Tray */}
        {showLiveDrawer && (
          <section className="bg-white rounded-2xl border border-indigo-200 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-extrabold text-[#0A1068]">
                Active Visitors Currently On Website ({liveVisitors.length})
              </h2>
              <button
                type="button"
                onClick={() => setShowLiveDrawer(false)}
                className="text-xs font-bold text-indigo-900/70 hover:text-[#0A1068] px-2.5 py-1 cursor-pointer"
              >
                Close
              </button>
            </div>
            {liveVisitors.length === 0 ? (
              <p className="text-xs font-medium text-indigo-900/70">
                No customer browser tabs are currently open on public pages. Open the storefront in another tab to see live presence update immediately.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {liveVisitors.map((vis) => (
                  <div
                    key={vis.sessionId}
                    className="p-3 rounded-xl bg-[#ECE4F9]/60 border border-indigo-100 text-xs flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-[#0A1068] truncate">
                        {vis.name || "Guest Visitor"}
                      </div>
                      <div className="text-[11px] font-medium text-indigo-900/75 truncate">
                        {vis.email || "Anonymous browsing"} · {vis.city || "Mumbai"}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-md bg-[#0A1068] text-[#CCFF00] text-[10px] font-bold flex-shrink-0">
                      {vis.page || "/"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Unified Operations Strip */}
        <section
          aria-label="Key operational metrics"
          className="bg-white rounded-2xl border border-indigo-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-indigo-100"
        >
          {/* Cell 1: Today vs Yesterday Revenue */}
          <div className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-indigo-900/75">Today&apos;s Revenue</span>
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold tabular-nums ${
                  revenue.vsYesterdayPercent >= 0
                    ? "bg-emerald-100 text-emerald-900"
                    : "bg-rose-100 text-rose-900"
                }`}
              >
                {revenue.isYesterdayBaselineZero
                  ? revenue.today > 0
                    ? "New today"
                    : "0% vs yest."
                  : `${revenue.vsYesterdayPercent >= 0 ? "+" : ""}${revenue.vsYesterdayPercent}% vs yest.`}
              </span>
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0A1068] mt-2 tabular-nums">
              {formatRupees(revenue.today)}
            </div>
            <div className="mt-2 text-xs font-semibold text-indigo-900/70 flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
              <span>Yesterday: {formatRupees(revenue.yesterday)}</span>
              <span>7d: {formatRupees(revenue.week)}</span>
              <span>Year: {formatRupees(revenue.year)}</span>
            </div>
          </div>

          {/* Cell 2: Food Items Sold Today / Week / Year */}
          <div className="p-5">
            <span className="text-xs font-bold text-indigo-900/75">Food Items Sold</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0A1068] mt-2 tabular-nums">
              {foodItemsSold.today.toLocaleString("en-IN")}{" "}
              <span className="text-sm font-bold text-indigo-900/65">today</span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2 text-xs font-bold text-indigo-900/80 tabular-nums">
              <div>
                <div className="text-[10px] text-indigo-900/60">Yesterday</div>
                <div>{foodItemsSold.yesterday}</div>
              </div>
              <div>
                <div className="text-[10px] text-indigo-900/60">Weekly</div>
                <div>{foodItemsSold.week}</div>
              </div>
              <div>
                <div className="text-[10px] text-indigo-900/60">Yearly</div>
                <div>{foodItemsSold.year}</div>
              </div>
            </div>
          </div>

          {/* Cell 3: Orders Done Today */}
          <div className="p-5">
            <span className="text-xs font-bold text-indigo-900/75">Orders Today</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0A1068] mt-2 tabular-nums">
              {orders.today.toLocaleString("en-IN")}{" "}
              <span className="text-sm font-bold text-indigo-900/65">
                ({data.summary.todayPayments.notDone.count} pending/failed)
              </span>
            </div>
            <div className="mt-2 text-xs font-semibold text-indigo-900/70 flex flex-wrap gap-x-3 gap-y-1 tabular-nums">
              <span>Yesterday: {orders.yesterday}</span>
              <span>7d: {orders.week}</span>
              <span>All-Time: {orders.allTime}</span>
            </div>
          </div>

          {/* Cell 4: Live Users & Customer Directory Count */}
          <div className="p-5">
            <span className="text-xs font-bold text-indigo-900/75">Website Audience</span>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0A1068] mt-2 tabular-nums flex items-baseline gap-2">
              <span>{liveVisitors.length}</span>
              <span className="text-sm font-bold text-emerald-700">online right now</span>
            </div>
            <div className="mt-2 text-xs font-semibold text-indigo-900/70 tabular-nums">
              Registered Accounts: <strong className="text-[#0A1068]">{data.summary.totalCustomers}</strong>
            </div>
          </div>
        </section>

        {/* Main Charts & Payments Split */}
        <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-7">
            <SalesTrendDiagram
              hourlyComparison={data.charts.hourlyComparison}
              weeklyTrend={data.charts.weeklyTrend}
              yearlyTrend={data.charts.yearlyTrend}
              todayLabel={data.todayDateLabel}
              yesterdayLabel={data.yesterdayDateLabel}
            />
          </div>

          <div className="xl:col-span-5 bg-white rounded-2xl border border-indigo-100 p-5 sm:p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-base font-extrabold text-[#0A1068] tracking-tight">
                    Payments &amp; Settlement Breakdown
                  </h2>
                  <p className="text-xs font-medium text-indigo-900/70 mt-0.5">
                    Online Paid vs. Cash vs. Not Done
                  </p>
                </div>

                <div className="inline-flex bg-[#ECE4F9] p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setPaymentScope("today")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer min-h-[32px] ${
                      paymentScope === "today"
                        ? "bg-[#0A1068] text-[#CCFF00]"
                        : "text-[#0A1068]"
                    }`}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentScope("all")}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer min-h-[32px] ${
                      paymentScope === "all"
                        ? "bg-[#0A1068] text-[#CCFF00]"
                        : "text-[#0A1068]"
                    }`}
                  >
                    All Time
                  </button>
                </div>
              </div>

              <PaymentBreakdownDonut
                onlineCount={activePayments.onlinePaid.count}
                onlineAmount={activePayments.onlinePaid.amount}
                cashCount={activePayments.cashOrders.count}
                cashAmount={activePayments.cashOrders.amount}
                notDoneCount={activePayments.notDone.count}
                notDoneAmount={activePayments.notDone.amount}
                scopeLabel={paymentScope === "today" ? "Today Orders" : "All Orders"}
              />
            </div>

            {paymentScope === "today" && (
              <div className="mt-5 pt-4 border-t border-indigo-100 grid grid-cols-3 gap-2 text-xs tabular-nums">
                <div className="bg-indigo-50/70 rounded-xl p-2.5">
                  <div className="text-[10px] font-bold text-indigo-900/70">Online Done</div>
                  <div className="font-extrabold text-[#0A1068] mt-0.5">
                    {data.summary.todayPayments.onlinePaid.count} ·{" "}
                    {formatRupees(data.summary.todayPayments.onlinePaid.amount)}
                  </div>
                </div>
                <div className="bg-emerald-50/80 rounded-xl p-2.5">
                  <div className="text-[10px] font-bold text-emerald-900/75">Cash (COD)</div>
                  <div className="font-extrabold text-emerald-900 mt-0.5">
                    {data.summary.todayPayments.cashOrders.count} ·{" "}
                    {formatRupees(data.summary.todayPayments.cashOrders.amount)}
                  </div>
                </div>
                <div className="bg-rose-50/80 rounded-xl p-2.5">
                  <div className="text-[10px] font-bold text-rose-900/75">Not Done</div>
                  <div className="font-extrabold text-rose-900 mt-0.5">
                    {data.summary.todayPayments.notDone.count} ·{" "}
                    {formatRupees(data.summary.todayPayments.notDone.amount)}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Top Food Items Sold + Recent Orders Stream */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Top Food Items Sold */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-indigo-100 p-5 sm:p-6">
            <h2 className="text-base font-extrabold text-[#0A1068] tracking-tight mb-1">
              Food Items Sold Breakdown
            </h2>
            <p className="text-xs font-medium text-indigo-900/70 mb-4">
              Quantities ordered per dish across Today, Week, and Year
            </p>

            {data.topDishes.length === 0 ? (
              <p className="text-xs font-semibold text-indigo-900/60 py-6 text-center">
                No completed dish sales recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-indigo-100 text-[11px] font-extrabold text-indigo-900/70">
                      <th className="py-2 pr-2">Dish</th>
                      <th className="py-2 px-2 text-right">Today</th>
                      <th className="py-2 px-2 text-right">7d</th>
                      <th className="py-2 px-2 text-right">Year</th>
                      <th className="py-2 pl-2 text-right">Sales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-indigo-50 tabular-nums">
                    {data.topDishes.map((dish) => (
                      <tr key={dish.name} className="hover:bg-[#ECE4F9]/40">
                        <td className="py-2.5 pr-2 font-bold text-[#0A1068] max-w-[160px] truncate" title={dish.name}>
                          {dish.name}
                        </td>
                        <td className="py-2.5 px-2 text-right font-bold text-[#0A1068]">
                          {dish.todayUnits}
                        </td>
                        <td className="py-2.5 px-2 text-right font-semibold text-indigo-900/80">
                          {dish.weekUnits}
                        </td>
                        <td className="py-2.5 px-2 text-right font-semibold text-indigo-900/80">
                          {dish.yearUnits}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-extrabold text-[#0A1068]">
                          {formatRupees(dish.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Recent Orders */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-indigo-100 p-5 sm:p-6">
            <h2 className="text-base font-extrabold text-[#0A1068] tracking-tight mb-1">
              Recent Orders &amp; Payment Status
            </h2>
            <p className="text-xs font-medium text-indigo-900/70 mb-4">
              Latest 25 orders with payment method and capture state
            </p>

            {data.recentOrders.length === 0 ? (
              <p className="text-xs font-semibold text-indigo-900/60 py-6 text-center">
                No orders placed yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-indigo-100 text-[11px] font-extrabold text-indigo-900/70">
                      <th className="py-2 pr-2">Order</th>
                      <th className="py-2 px-2">Customer</th>
                      <th className="py-2 px-2">Mode</th>
                      <th className="py-2 px-2">Payment</th>
                      <th className="py-2 px-2 text-right">Amount</th>
                      <th className="py-2 pl-2 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-indigo-50 tabular-nums">
                    {data.recentOrders.map((ord) => {
                      const isOnline = ord.paymentGateway === "razorpay";
                      const isDone = ord.paymentStatus === "captured" || ord.status === "delivered";
                      const isFailed = ord.paymentStatus === "failed" || ord.status === "cancelled" || ord.status === "payment_failed";
                      return (
                        <tr key={ord.id} className="hover:bg-[#ECE4F9]/40">
                          <td className="py-2.5 pr-2 font-mono font-bold text-[#0A1068] whitespace-nowrap">
                            {ord.orderNumber}
                          </td>
                          <td className="py-2.5 px-2 max-w-[140px]">
                            <div className="font-bold text-[#0A1068] truncate">{ord.customerName}</div>
                            <div className="text-[10px] text-indigo-900/65 truncate">{ord.location}</div>
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap font-semibold text-indigo-900">
                            {isOnline ? "Online" : "Cash"}
                          </td>
                          <td className="py-2.5 px-2 whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                                isDone
                                  ? "bg-emerald-100 text-emerald-900"
                                  : isFailed
                                  ? "bg-rose-100 text-rose-900"
                                  : "bg-amber-100 text-amber-900"
                              }`}
                            >
                              {isDone ? "Done" : isFailed ? "Failed" : "Pending"}
                            </span>
                          </td>
                          <td className="py-2.5 px-2 text-right font-extrabold text-[#0A1068]">
                            {formatRupees(ord.amount)}
                          </td>
                          <td className="py-2.5 pl-2 text-right text-[11px] font-medium text-indigo-900/75 whitespace-nowrap">
                            {formatDateTimeIst(ord.createdAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* Customer Directory (Supports 10 / 100 / 500+ Signed-In Users) */}
        <section className="bg-white rounded-2xl border border-indigo-100 p-5 sm:p-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-extrabold text-[#0A1068] tracking-tight">
                Customer Directory ({filteredCustomers.length.toLocaleString("en-IN")}{" "}
                {filteredCustomers.length === 1 ? "user" : "users"})
              </h2>
              <p className="text-xs font-medium text-indigo-900/70 mt-0.5">
                Signed-in names, Gmail/emails, phone numbers, saved or active locations, and spend
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 sm:flex-initial">
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search name, Gmail, phone, city..."
                  className="w-full sm:w-72 px-3.5 py-2 rounded-xl border border-indigo-200 bg-indigo-50/30 text-xs font-semibold text-[#0A1068] placeholder:text-indigo-900/45 focus:outline-none focus:border-[#0A1068] focus:bg-white min-h-[40px]"
                />
              </div>

              <button
                type="button"
                onClick={() => downloadCustomersCsv(filteredCustomers)}
                className="px-4 py-2 rounded-xl bg-[#0A1068] hover:bg-[#141C8A] text-[#CCFF00] text-xs font-extrabold cursor-pointer transition-colors min-h-[40px]"
              >
                Export CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-indigo-100 text-[11px] font-extrabold text-indigo-900/70">
                  <th className="py-2.5 pr-3">Name</th>
                  <th className="py-2.5 px-3">Gmail / Email</th>
                  <th className="py-2.5 px-3">Phone Number</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3 text-right">Orders</th>
                  <th className="py-2.5 px-3 text-right">Total Spend</th>
                  <th className="py-2.5 pl-3 text-right">Last Sign-In</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-50 tabular-nums">
                {pagedCustomers.map((cust) => (
                  <tr key={cust.id} className="hover:bg-[#ECE4F9]/40">
                    <td className="py-3 pr-3 font-bold text-[#0A1068] whitespace-nowrap">
                      {cust.name}
                    </td>
                    <td className="py-3 px-3 font-semibold text-indigo-900">
                      {cust.email}
                    </td>
                    <td className="py-3 px-3 font-mono font-semibold text-indigo-900 whitespace-nowrap">
                      {cust.phone}
                    </td>
                    <td className="py-3 px-3 text-indigo-900/85 max-w-[260px] truncate" title={cust.location}>
                      {cust.location}
                    </td>
                    <td className="py-3 px-3 text-right font-bold text-[#0A1068]">
                      {cust.ordersCount}
                    </td>
                    <td className="py-3 px-3 text-right font-extrabold text-[#0A1068]">
                      {formatRupees(cust.totalSpent)}
                    </td>
                    <td className="py-3 pl-3 text-right text-[11px] font-medium text-indigo-900/75 whitespace-nowrap">
                      {formatDateTimeIst(cust.lastSignInAt || cust.createdAt)}
                    </td>
                  </tr>
                ))}
                {pagedCustomers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-xs font-semibold text-indigo-900/60">
                      No customers matched &ldquo;{searchTerm}&rdquo;.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 pt-3 border-t border-indigo-100 flex items-center justify-between text-xs font-bold text-[#0A1068]">
              <span className="tabular-nums">
                Page {safePage} of {totalPages} ({filteredCustomers.length} customers)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-lg border border-indigo-200 disabled:opacity-40 hover:bg-[#ECE4F9] cursor-pointer min-h-[36px]"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 rounded-lg border border-indigo-200 disabled:opacity-40 hover:bg-[#ECE4F9] cursor-pointer min-h-[36px]"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
          </>
        )}
      </main>
    </div>
  );
}
