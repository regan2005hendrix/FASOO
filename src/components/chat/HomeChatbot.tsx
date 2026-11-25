"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { BrandLogo } from "@/components/BrandLogo";
import {
  formatOrderStatusSummary,
  getFasooChatReply,
  getWelcomeMessage,
  type ChatbotAction,
  type ChatbotCartItemInput,
  type ChatbotContext,
  type ChatbotCouponInput,
  type ChatbotDishInput,
  type ChatbotDishResult,
  type ChatbotLocationInput,
  type ChatbotOrderSummary,
  type ChatbotOrderTrackingDetail,
  type ChatbotPromoResult,
  type ChatbotResponse,
} from "@/lib/chatbot/fasooChatEngine";

interface ChatMessageItem {
  id: string;
  sender: "user" | "bot";
  text: string;
  dishes?: ChatbotDishResult[];
  promos?: ChatbotPromoResult[];
  orders?: ChatbotOrderSummary[];
  orderTracking?: ChatbotOrderTrackingDetail;
  actions?: ChatbotAction[];
  options?: string[];
}

export interface HomeChatbotProps {
  dishes: ChatbotDishInput[];
  coupons: ChatbotCouponInput[];
  cart: ChatbotCartItemInput[];
  cartSubtotal: number;
  totalCartCount: number;
  appliedCouponCode: string | null;
  usedCouponCodes: string[];
  isVegOnly: boolean;
  orderType: "Delivery" | "Pickup";
  location: ChatbotLocationInput;
  isSignedIn: boolean;
  orders: ChatbotOrderSummary[];
  isDesktop: boolean;
  hasActiveRestaurantMenu: boolean;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onOpenDish: (dishId: string) => void;
  onQuickAddDish: (dishId: string) => void;
  onQuickRemoveDish: (dishId: string) => void;
  onApplyPromoCode: (code: string) => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  onOpenReferral: () => void;
  onSwitchPickup: () => void;
  onDisableVegOnly: () => void;
  onBrowseAll: () => void;
  onShowToast: (msg: string) => void;
}

const SESSION_STORAGE_KEY = "fasoo_fasai_messages_v1";
const CLOSED_AT_STORAGE_KEY = "fasoo_fasai_closed_at_v1";
const AUTO_CLEAR_CLOSED_MS = 10_000;

function toMessageItem(res: ChatbotResponse, idPrefix: string): ChatMessageItem {
  return {
    id: `${idPrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sender: "bot",
    text: res.text,
    dishes: res.dishes,
    promos: res.promos,
    orders: res.orders,
    orderTracking: res.orderTracking,
    actions: res.actions,
    options: res.options,
  };
}

function formatShortOrderDate(iso: string): string {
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
    return "";
  }
}

export function HomeChatbot({
  dishes,
  coupons,
  cart,
  cartSubtotal,
  totalCartCount,
  appliedCouponCode,
  usedCouponCodes,
  isVegOnly,
  orderType,
  location,
  isSignedIn,
  orders,
  isDesktop,
  hasActiveRestaurantMenu,
  isOpen,
  onOpenChange,
  onOpenDish,
  onQuickAddDish,
  onQuickRemoveDish,
  onApplyPromoCode,
  onOpenCart,
  onOpenAuth,
  onOpenReferral,
  onSwitchPickup,
  onDisableVegOnly,
  onBrowseAll,
  onShowToast,
}: HomeChatbotProps) {
  const chatContext: ChatbotContext = useMemo(
    () => ({
      dishes,
      coupons,
      cart,
      cartSubtotal,
      appliedCouponCode,
      usedCouponCodes,
      isVegOnly,
      orderType,
      location,
      isSignedIn,
      orders,
    }),
    [dishes, coupons, cart, cartSubtotal, appliedCouponCode, usedCouponCodes, isVegOnly, orderType, location, isSignedIn, orders]
  );

  const [messages, setMessages] = useState<ChatMessageItem[]>(() => {
    if (typeof window !== "undefined") {
      try {
        const closedAtRaw = sessionStorage.getItem(CLOSED_AT_STORAGE_KEY);
        if (closedAtRaw && Date.now() - Number(closedAtRaw) >= AUTO_CLEAR_CLOSED_MS) {
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
          sessionStorage.removeItem(CLOSED_AT_STORAGE_KEY);
          return [toMessageItem(getWelcomeMessage(chatContext), "welcome")];
        }
        const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch {
        // ignore storage errors
      }
    }
    return [toMessageItem(getWelcomeMessage(chatContext), "welcome")];
  });

  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [hasUnreadWelcome, setHasUnreadWelcome] = useState(true);

  const feedEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wasOpenRef = useRef<boolean>(isOpen);
  const latestContextRef = useRef<ChatbotContext>(chatContext);

  useEffect(() => {
    latestContextRef.current = chatContext;
  }, [chatContext]);

  const cartQtyByDishId = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of cart) {
      const key = item.dishId || item.id.split("__")[0];
      map.set(key, (map.get(key) || 0) + item.quantity);
    }
    return map;
  }, [cart]);

  useEffect(() => {
    try {
      if (messages.length <= 1 && messages[0]?.id.startsWith("welcome")) {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } else {
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(messages.slice(-30)));
      }
    } catch {
      // ignore storage quota errors
    }
  }, [messages]);

  // Auto-clear chat history 10 seconds after closing so the next session starts fresh
  useEffect(() => {
    if (closeResetTimerRef.current) {
      clearTimeout(closeResetTimerRef.current);
      closeResetTimerRef.current = null;
    }

    if (isOpen) {
      wasOpenRef.current = true;
      try {
        sessionStorage.removeItem(CLOSED_AT_STORAGE_KEY);
      } catch {
        // ignore
      }
      return;
    }

    let remainingMs: number | null = null;
    if (wasOpenRef.current) {
      try {
        sessionStorage.setItem(CLOSED_AT_STORAGE_KEY, String(Date.now()));
      } catch {
        // ignore
      }
      remainingMs = AUTO_CLEAR_CLOSED_MS;
    } else {
      try {
        const closedAtRaw = sessionStorage.getItem(CLOSED_AT_STORAGE_KEY);
        if (closedAtRaw) {
          remainingMs = Math.max(0, AUTO_CLEAR_CLOSED_MS - (Date.now() - Number(closedAtRaw)));
        }
      } catch {
        // ignore
      }
    }

    if (remainingMs !== null) {
      closeResetTimerRef.current = setTimeout(() => {
        if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
        setIsTyping(false);
        setInputValue("");
        setCopiedCode(null);
        setMessages([toMessageItem(getWelcomeMessage(latestContextRef.current), "welcome")]);
        wasOpenRef.current = false;
        closeResetTimerRef.current = null;
        try {
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
          sessionStorage.removeItem(CLOSED_AT_STORAGE_KEY);
        } catch {
          // ignore
        }
      }, remainingMs);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
        inputRef.current?.focus({ preventScroll: true });
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      feedEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, isTyping, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onOpenChange(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onOpenChange]);

  useEffect(() => {
    if (!isOpen || !isDesktop) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (dialogRef.current?.contains(target)) return;
      if (launcherRef.current?.contains(target)) return;
      onOpenChange(false);
    };
    document.addEventListener("pointerdown", handleOutsidePointerDown, true);
    return () => document.removeEventListener("pointerdown", handleOutsidePointerDown, true);
  }, [isOpen, isDesktop, onOpenChange]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (closeResetTimerRef.current) clearTimeout(closeResetTimerRef.current);
    };
  }, []);

  const handleCopyCode = useCallback(
    async (code: string) => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(code);
        } else {
          const ta = document.createElement("textarea");
          ta.value = code;
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          document.body.removeChild(ta);
        }
        setCopiedCode(code);
        onShowToast(`Copied coupon code ${code}`);
        setTimeout(() => {
          setCopiedCode((prev) => (prev === code ? null : prev));
        }, 1600);
      } catch {
        onShowToast(`Use code ${code} at checkout`);
      }
    },
    [onShowToast]
  );

  const sendMessage = useCallback(
    (rawText: string, clearChipsFromMsgId?: string) => {
      const clean = rawText.trim();
      if (!clean) return;

      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);

      const userMsg: ChatMessageItem = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: "user",
        text: clean,
      };

      setMessages((prev) => {
        const cleaned = clearChipsFromMsgId
          ? prev.map((m) => (m.id === clearChipsFromMsgId ? { ...m, options: undefined } : m))
          : prev;
        return [...cleaned, userMsg];
      });
      setInputValue("");
      setIsTyping(true);

      const delayMs = clearChipsFromMsgId ? 90 : 170;
      typingTimerRef.current = setTimeout(() => {
        const reply = getFasooChatReply(clean, chatContext);
        setMessages((prev) => [...prev, toMessageItem(reply, "bot")]);
        setIsTyping(false);
      }, delayMs);
    },
    [chatContext]
  );

  const handleSelectOrder = useCallback(
    async (order: ChatbotOrderSummary, clearChipsFromMsgId?: string) => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      const cleanNum = order.orderNumber.replace(/^#/, "");

      const userMsg: ChatMessageItem = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: "user",
        text: `Check status of order #${cleanNum}`,
      };

      setMessages((prev) => {
        const cleaned = clearChipsFromMsgId
          ? prev.map((m) => (m.id === clearChipsFromMsgId ? { ...m, options: undefined } : m))
          : prev;
        return [...cleaned, userMsg];
      });
      setIsTyping(true);

      let status = order.status;
      let deliveryStage = order.deliveryStage ?? null;
      let orderNumber = order.orderNumber;
      let grandTotal = order.grandTotal;
      let deliveryOtp = order.deliveryOtp ?? null;
      let itemsSummary: string | undefined;
      let partnerName: string | null = null;
      let partnerVehicle: string | null = null;

      try {
        const res = await fetch(`/api/orders/${encodeURIComponent(order.id)}/tracking`, {
          cache: "no-store",
        });
        if (res.ok) {
          const raw = await res.json();
          const payload = raw?.data || raw;
          if (payload?.orderStatus || payload?.status) {
            status = String(payload.orderStatus || payload.status);
          }
          if (payload?.deliveryStage !== undefined) {
            deliveryStage = payload.deliveryStage;
          }
          if (payload?.orderNumber) {
            orderNumber = String(payload.orderNumber);
          }
          if (typeof payload?.grandTotal === "number" || typeof payload?.grandTotal === "string") {
            const parsedTotal = Number(payload.grandTotal);
            if (Number.isFinite(parsedTotal)) grandTotal = parsedTotal;
          }
          if (payload?.deliveryOtp !== undefined) {
            deliveryOtp = payload.deliveryOtp ? String(payload.deliveryOtp) : null;
          }
          if (Array.isArray(payload?.items) && payload.items.length > 0) {
            itemsSummary = payload.items
              .map(
                (it: {
                  quantity?: number;
                  item_name?: string;
                  name?: string;
                  dish_name?: string;
                  title?: string;
                }) =>
                  `${Number(it?.quantity || 1)}× ${String(
                    it?.item_name || it?.name || it?.dish_name || it?.title || "Item"
                  )}`
              )
              .join(", ");
          }
          const dp = payload?.deliveryPartner;
          if (dp?.fullName || dp?.full_name || dp?.name) {
            partnerName = String(dp.fullName || dp.full_name || dp.name);
            const vehicleParts = [
              dp.vehicleType || dp.vehicle_type,
              dp.vehicleRegistration || dp.vehicle_number,
            ].filter(Boolean);
            partnerVehicle = vehicleParts.length > 0 ? vehicleParts.join(" • ") : null;
          }
        }
      } catch {
        // Fall back gracefully to cached order summary when offline or request fails
      } finally {
        const summary = formatOrderStatusSummary(status, deliveryStage);
        const trackingDetail: ChatbotOrderTrackingDetail = {
          id: order.id,
          orderNumber,
          statusLabel: summary.label,
          statusDescription: summary.description,
          isDelivered: summary.isDelivered,
          isCancelled: summary.isCancelled,
          grandTotal,
          deliveryOtp: summary.isDelivered || summary.isCancelled ? null : deliveryOtp,
          itemsSummary,
          partnerName,
          partnerVehicle,
        };

        setMessages((prev) => [
          ...prev,
          toMessageItem(
            {
              text: `Live status for order #${orderNumber.replace(/^#/, "")}:`,
              orderTracking: trackingDetail,
              actions: [
                {
                  label: "Open Live Tracker",
                  kind: "link",
                  href: `/orders?order=${encodeURIComponent(orderNumber)}`,
                },
              ],
              options: ["Track My Order", "Refunds & Help", "Browse Menu"],
            },
            "track"
          ),
        ]);
        setIsTyping(false);
      }
    },
    []
  );

  const handleReset = useCallback(() => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    setIsTyping(false);
    const fresh = [toMessageItem(getWelcomeMessage(chatContext), "welcome")];
    setMessages(fresh);
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
    inputRef.current?.focus();
  }, [chatContext]);

  const handleActionClick = (action: ChatbotAction) => {
    if (action.kind === "openCart") {
      onOpenCart();
      return;
    }
    if (action.kind === "openAuth") {
      onOpenAuth();
      return;
    }
    if (action.kind === "openReferral") {
      onOpenReferral();
      return;
    }
    if (action.kind === "switchPickup") {
      onSwitchPickup();
      onShowToast("Switched to Self-Pickup (₹0 delivery fee)");
      return;
    }
    if (action.kind === "disableVegOnly") {
      onDisableVegOnly();
      return;
    }
    if (action.kind === "browseAll") {
      onBrowseAll();
      if (!isDesktop) onOpenChange(false);
    }
  };

  // Dynamic mobile bottom offset so the FAB sits snugly above bottom nav / sticky cart bar without overlapping
  const mobileBottomExpr = hasActiveRestaurantMenu
    ? totalCartCount > 0
      ? "5.65rem"
      : "0.75rem"
    : totalCartCount > 0
      ? "8.55rem"
      : "3.65rem";

  return (
    <>
      {/* Mobile Click-Outside Scrim when Chat is Open */}
      {isOpen && !isDesktop && (
        <div
          aria-hidden="true"
          onClick={() => onOpenChange(false)}
          className="fixed inset-0 z-[44] bg-[#0A1068]/35 backdrop-blur-[2px] animate-fade-in"
        />
      )}

      {/* Floating Chat Window */}
      {isOpen && (
        <section
          ref={dialogRef}
          role="dialog"
          aria-modal={!isDesktop}
          aria-label="FAS-AI Support Assistant"
          className={`fixed z-[45] flex flex-col overflow-hidden bg-white border border-purple-200/90 text-[#0A1068] shadow-[0_24px_64px_rgba(10,16,104,0.28)] animate-fade-in ${
            isDesktop
              ? "bottom-[5.25rem] right-6 w-[min(400px,calc(100vw-3rem))] h-[min(550px,calc(100dvh-10.5rem))] rounded-[28px]"
              : "inset-x-2.5 bottom-3 h-[min(80vh,600px)] rounded-[28px]"
          }`}
        >
          {/* FASOO Brand Header */}
          <header className="px-4 py-3.5 bg-gradient-to-r from-[#070CA6] via-[#0A1068] to-[#141B88] text-white border-b border-[#CCFF00]/30 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <BrandLogo className="w-9 h-9 border border-[#CCFF00]/40" decorative />
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 border-2 border-[#0A1068] rounded-full" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-black text-white tracking-tight truncate">
                    FAS-AI
                  </h2>
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#CCFF00] text-[#0A1068] shrink-0">
                    Live
                  </span>
                </div>
                <p className="text-[11px] font-semibold text-indigo-100 truncate mt-0.5">
                  {location.shortName} · {orderType} · Menu &amp; Offers
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleReset}
                title="Restart conversation"
                aria-label="Restart conversation"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  launcherRef.current?.focus();
                }}
                title="Close assistant"
                aria-label="Close assistant"
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </header>

          {/* Compact Live Cart Savings Strip (keeps header uncluttered) */}
          {totalCartCount > 0 && (
            <div className="px-4 py-2 bg-[#ECE4F9] border-b border-purple-200/80 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11.5px] font-extrabold text-[#0A1068] tabular-nums truncate">
                Cart: {totalCartCount} {totalCartCount === 1 ? "item" : "items"} · ₹{cartSubtotal.toLocaleString("en-IN")}
              </span>
              <button
                type="button"
                onClick={() => sendMessage("Best coupon for my cart")}
                className="px-3 py-1 rounded-full bg-[#0A1068] hover:bg-[#070CA6] text-[#CCFF00] text-[11px] font-black transition-colors cursor-pointer shrink-0"
              >
                Best Coupon →
              </button>
            </div>
          )}

          {/* Message Feed */}
          <div
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            className="fasoo-chat-scroll flex-1 overflow-y-auto px-3.5 py-4 space-y-3.5 bg-[#F7F3FD]"
          >
            {messages.map((msg) =>
              msg.sender === "user" ? (
                <div key={msg.id} className="flex justify-end msg-enter">
                  <div className="max-w-[82%] bg-[#0A1068] text-white text-[13px] font-semibold leading-relaxed px-3.5 py-2.5 rounded-2xl rounded-br-xs shadow-xs">
                    {msg.text}
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex flex-col items-start gap-2 msg-enter">
                  <div className="w-full max-w-[94%] bg-white border border-purple-100 text-[#0A1068] text-[13px] font-medium leading-relaxed px-3.5 py-3 rounded-2xl rounded-bl-xs shadow-[0_4px_14px_rgba(10,16,104,0.06)] space-y-2.5">
                    <p>{msg.text}</p>

                    {/* Interactive Dish Results */}
                    {msg.dishes && msg.dishes.length > 0 && (
                      <div className="divide-y divide-purple-100/80 border-t border-purple-100 pt-1.5">
                        {msg.dishes.map((dish) => {
                          const qtyInCart = cartQtyByDishId.get(dish.id) || 0;
                          return (
                            <div
                              key={dish.id}
                              className="py-2.5 first:pt-1.5 last:pb-0.5 flex items-start justify-between gap-2.5"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  onOpenDish(dish.id);
                                  if (!isDesktop) onOpenChange(false);
                                }}
                                className="flex items-start gap-2.5 min-w-0 flex-1 text-left group cursor-pointer rounded-xl focus-visible:outline-2 focus-visible:outline-[#0A1068]"
                              >
                                <div className="relative w-12 h-12 rounded-xl bg-[#F7F3FD] border border-purple-100 shrink-0 overflow-hidden p-0.5">
                                  <Image
                                    src={dish.image}
                                    alt={dish.displayName}
                                    fill
                                    sizes="48px"
                                    loading="eager"
                                    className="object-contain group-hover:scale-105 transition-transform"
                                  />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      aria-label={dish.isVeg ? "Vegetarian" : "Non-Vegetarian"}
                                      className={`w-3 h-3 border-[1.5px] ${
                                        dish.isVeg ? "border-green-600" : "border-red-600"
                                      } rounded-[2px] flex items-center justify-center shrink-0 bg-white`}
                                    >
                                      <span
                                        className={`w-1.5 h-1.5 rounded-full ${
                                          dish.isVeg ? "bg-green-600" : "bg-red-600"
                                        }`}
                                      />
                                    </span>
                                    <span className="text-[12.5px] font-extrabold text-[#0A1068] group-hover:text-[#070CA6] truncate">
                                      {dish.displayName}
                                    </span>
                                  </div>
                                  <div className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5 mt-0.5 flex-wrap">
                                    <span className="truncate">{dish.restaurantName}</span>
                                    <span>·</span>
                                    <span>{dish.timing}</span>
                                    {dish.pctOff > 0 && (
                                      <span className="text-[10px] font-black text-emerald-800 bg-emerald-50 border border-emerald-200 px-1.5 py-0.2 rounded">
                                        {dish.pctOff}% OFF
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 mt-0.5 tabular-nums">
                                    <span className="text-[12.5px] font-black text-[#0A1068]">
                                      ₹{dish.price}
                                    </span>
                                    {dish.originalPrice && (
                                      <span className="text-[11px] font-semibold text-slate-500 line-through">
                                        ₹{dish.originalPrice}
                                      </span>
                                    )}
                                    {typeof dish.stockCount === "number" && dish.stockCount > 0 && dish.stockCount <= 10 && (
                                      <span className="text-[10px] font-black text-amber-800 bg-amber-50 px-1.5 rounded">
                                        {dish.stockCount} left
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </button>

                              {dish.isOutOfStock ? (
                                <span className="text-[10.5px] font-black text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1.5 rounded-xl shrink-0">
                                  Sold Out
                                </span>
                              ) : (
                                <div className="flex flex-col gap-1 shrink-0 items-stretch min-w-[74px]">
                                  <button
                                    type="button"
                                    onClick={() => onQuickAddDish(dish.id)}
                                    title={`Add ${dish.displayName} to cart`}
                                    className="px-2.5 py-1.5 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] text-[11px] font-black shadow-xs transition-transform active:scale-95 cursor-pointer tabular-nums text-center"
                                  >
                                    {qtyInCart > 0 ? `+ Add (${qtyInCart})` : "+ Add"}
                                  </button>
                                  {qtyInCart > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => onQuickRemoveDish(dish.id)}
                                      aria-label={`Remove one ${dish.displayName} from cart`}
                                      title="Remove 1 from cart"
                                      className="px-2.5 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[12px] font-black leading-none transition-transform active:scale-95 cursor-pointer text-center"
                                    >
                                      −
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Interactive Promo Cards */}
                    {msg.promos && msg.promos.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-purple-100">
                        {msg.promos.map((pr) => {
                          const isApplied = appliedCouponCode?.toUpperCase() === pr.code;
                          const canApplyDirectly = totalCartCount > 0 && pr.isEligibleNow && !pr.isAlreadyUsed && !isApplied;
                          return (
                            <div
                              key={pr.code}
                              className="p-2.5 rounded-2xl bg-[#FAF7FD] border border-purple-100 flex items-center justify-between gap-2.5"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-mono text-[11px] font-black text-[#CCFF00] bg-[#0A1068] px-2 py-0.5 rounded-md">
                                    {pr.code}
                                  </span>
                                  {isApplied ? (
                                    <span className="text-[10px] font-black text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                                      Applied
                                    </span>
                                  ) : pr.isAlreadyUsed ? (
                                    <span className="text-[10px] font-bold text-slate-600 bg-slate-200 px-2 py-0.5 rounded-full">
                                      Redeemed
                                    </span>
                                  ) : pr.amountNeeded > 0 ? (
                                    <span className="text-[10px] font-black text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full tabular-nums">
                                      Add ₹{pr.amountNeeded}
                                    </span>
                                  ) : null}
                                </div>
                                <p className="text-[11.5px] font-semibold text-slate-700 mt-1 leading-snug">
                                  {pr.description || pr.title}
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {canApplyDirectly && (
                                  <button
                                    type="button"
                                    onClick={() => onApplyPromoCode(pr.code)}
                                    className="px-2.5 py-1.5 rounded-xl bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] text-[11px] font-black cursor-pointer transition-transform active:scale-95"
                                  >
                                    Apply
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleCopyCode(pr.code)}
                                  className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-purple-50 text-[#0A1068] border border-purple-200 text-[11px] font-bold cursor-pointer transition-colors"
                                >
                                  {copiedCode === pr.code ? "Copied" : "Copy"}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Clickable Customer Orders List */}
                    {msg.orders && msg.orders.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-purple-100">
                        {msg.orders.map((ord) => {
                          const summary = formatOrderStatusSummary(ord.status, ord.deliveryStage);
                          const badgeCls = summary.isDelivered
                            ? "text-emerald-800 bg-emerald-100"
                            : summary.isCancelled
                              ? "text-rose-700 bg-rose-50 border border-rose-200"
                              : "text-[#070CA6] bg-purple-100";
                          return (
                            <button
                              key={ord.id}
                              type="button"
                              onClick={() => handleSelectOrder(ord, msg.id)}
                              className="w-full text-left p-2.5 rounded-2xl bg-[#FAF7FD] hover:bg-purple-50/90 border border-purple-100 hover:border-[#6A2083]/35 transition-colors flex items-center justify-between gap-2.5 cursor-pointer"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-mono text-[11.5px] font-black text-[#0A1068]">
                                    #{ord.orderNumber.replace(/^#/, "")}
                                  </span>
                                  <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${badgeCls}`}>
                                    {summary.label}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-600 mt-1 tabular-nums">
                                  <span className="font-black text-[#0A1068]">
                                    ₹{ord.grandTotal.toLocaleString("en-IN")}
                                  </span>
                                  {ord.createdAt && (
                                    <span>• {formatShortOrderDate(ord.createdAt)}</span>
                                  )}
                                </div>
                              </div>
                              <span className="px-2.5 py-1.5 rounded-xl bg-[#CCFF00] text-[#0A1068] text-[11px] font-black shrink-0">
                                Status →
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Selected Order Live Tracking Detail Card */}
                    {msg.orderTracking && (
                      <div className="p-3 rounded-2xl bg-[#FAF7FD] border border-purple-200 space-y-2 mt-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-mono text-[12px] font-black text-[#0A1068]">
                            #{msg.orderTracking.orderNumber.replace(/^#/, "")}
                          </span>
                          <span
                            className={`text-[10.5px] font-black px-2.5 py-0.5 rounded-full ${
                              msg.orderTracking.isDelivered
                                ? "text-emerald-800 bg-emerald-100"
                                : msg.orderTracking.isCancelled
                                  ? "text-rose-700 bg-rose-50 border border-rose-200"
                                  : "text-[#0A1068] bg-[#CCFF00]"
                            }`}
                          >
                            {msg.orderTracking.statusLabel}
                          </span>
                        </div>
                        <p className="text-[12px] font-semibold text-[#0A1068] leading-snug">
                          {msg.orderTracking.statusDescription}
                        </p>
                        {msg.orderTracking.itemsSummary && (
                          <p className="text-[11px] font-medium text-slate-600 leading-snug">
                            Items: {msg.orderTracking.itemsSummary}
                          </p>
                        )}
                        <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-purple-100 text-[11px] font-bold text-[#0A1068] tabular-nums">
                          <span>Total: ₹{msg.orderTracking.grandTotal.toLocaleString("en-IN")}</span>
                          {msg.orderTracking.deliveryOtp && (
                            <span className="bg-[#0A1068] text-[#CCFF00] px-2 py-0.5 rounded-md font-mono font-black">
                              OTP: {msg.orderTracking.deliveryOtp}
                            </span>
                          )}
                        </div>
                        {msg.orderTracking.partnerName && (
                          <p className="text-[11px] font-semibold text-[#070CA6]">
                            Partner: {msg.orderTracking.partnerName}
                            {msg.orderTracking.partnerVehicle ? ` (${msg.orderTracking.partnerVehicle})` : ""}
                          </p>
                        )}
                      </div>
                    )}

                    {/* Action Links & Triggers */}
                    {msg.actions && msg.actions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.actions.map((act) =>
                          act.kind === "link" ? (
                            <Link
                              key={act.label}
                              href={act.href}
                              className="inline-flex items-center gap-1 text-[11.5px] font-black text-[#070CA6] hover:text-[#0A1068] bg-purple-50 hover:bg-[#CCFF00]/45 border border-purple-200 px-3 py-1.5 rounded-xl transition-colors"
                            >
                              <span>{act.label}</span>
                              <span aria-hidden="true">→</span>
                            </Link>
                          ) : act.kind === "mailto" ? (
                            <a
                              key={act.label}
                              href={act.href}
                              className="inline-flex items-center gap-1.5 text-[11.5px] font-black text-[#070CA6] hover:text-[#0A1068] bg-purple-50 hover:bg-[#CCFF00]/45 border border-purple-200 px-3 py-1.5 rounded-xl transition-colors"
                            >
                              <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="2" y="4" width="20" height="16" rx="2" />
                                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                              </svg>
                              <span>{act.label}</span>
                            </a>
                          ) : (
                            <button
                              key={act.label}
                              type="button"
                              onClick={() => handleActionClick(act)}
                              className="inline-flex items-center gap-1 text-[11.5px] font-black text-[#0A1068] bg-[#CCFF00] hover:bg-[#b8e600] px-3 py-1.5 rounded-xl transition-transform active:scale-95 cursor-pointer shadow-xs"
                            >
                              <span>{act.label}</span>
                              <span aria-hidden="true">→</span>
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>

                  {/* Quick Reply Chips */}
                  {msg.options && msg.options.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 max-w-[95%]">
                      {msg.options.map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => sendMessage(opt, msg.id)}
                          className="text-[11.5px] font-bold px-3 py-1.5 rounded-full bg-white hover:bg-[#0A1068] hover:text-[#CCFF00] text-[#0A1068] border border-purple-200 shadow-2xs transition-colors cursor-pointer"
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}

            {/* Typing Indicator */}
            {isTyping && (
              <div className="flex items-start msg-enter">
                <div className="bg-white border border-purple-100 rounded-2xl rounded-bl-xs px-4 py-3 shadow-xs flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#0A1068] fasoo-typing-dot" />
                  <span className="w-2 h-2 rounded-full bg-[#0A1068]/75 fasoo-typing-dot [animation-delay:0.15s]" />
                  <span className="w-2 h-2 rounded-full bg-[#070CA6] fasoo-typing-dot [animation-delay:0.3s]" />
                </div>
              </div>
            )}

            <div ref={feedEndRef} />
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(inputValue);
            }}
            className="p-3 bg-white border-t border-purple-100 shrink-0"
          >
            <div className="flex items-center gap-2 bg-[#F7F3FD] focus-within:bg-white border border-purple-200/80 focus-within:border-[#0A1068] focus-within:ring-2 focus-within:ring-[#CCFF00] rounded-full pl-4 pr-1.5 py-1.5 transition-all">
              <input
                ref={inputRef}
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask FAS-AI about menu, offers, cart, refunds..."
                aria-label="Ask FAS-AI"
                autoComplete="off"
                className="flex-1 bg-transparent text-[13px] font-semibold text-[#0A1068] placeholder:text-slate-500 focus:outline-none min-w-0"
              />
              <button
                type="submit"
                disabled={!inputValue.trim()}
                aria-label="Send message"
                className="w-9 h-9 rounded-full bg-[#0A1068] hover:bg-[#070CA6] disabled:opacity-40 text-[#CCFF00] flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer disabled:cursor-not-allowed"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Persistent Floating Chatbot Launcher Button */}
      <button
        ref={launcherRef}
        type="button"
        onClick={() => {
          if (!isOpen) setHasUnreadWelcome(false);
          onOpenChange(!isOpen);
        }}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Close FAS-AI" : "Open FAS-AI"}
        title={isOpen ? "Close FAS-AI" : "FAS-AI — Menu, Offers & Support"}
        style={
          isDesktop
            ? undefined
            : { bottom: `calc(${mobileBottomExpr} + env(safe-area-inset-bottom, 0px))` }
        }
        className={`fixed z-40 flex items-center justify-center rounded-full bg-gradient-to-br from-[#070CA6] via-[#0A1068] to-[#141B88] text-[#CCFF00] border-2 border-[#CCFF00] shadow-[0_12px_32px_rgba(7,12,166,0.38)] hover:scale-105 active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A1068] ${
          isDesktop ? "bottom-6 right-6 w-14 h-14" : "right-4 w-12 h-12"
        } ${isOpen && !isDesktop ? "opacity-0 pointer-events-none scale-90" : "opacity-100"}`}
      >
        {isOpen ? (
          <svg className="w-5 h-5 text-[#CCFF00]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        ) : (
          <svg className="w-6 h-6 text-[#CCFF00]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            <path d="M9.5 9.5h.01" />
            <path d="M12.5 9.5h.01" />
            <path d="M15.5 9.5h.01" />
          </svg>
        )}
        {!isOpen && hasUnreadWelcome && (
          <span
            aria-hidden="true"
            className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-[#0A1068] shadow-xs"
          />
        )}
      </button>
    </>
  );
}
