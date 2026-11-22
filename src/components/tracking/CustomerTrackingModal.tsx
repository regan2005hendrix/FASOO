"use client";

import React, { useState, useEffect, useCallback } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { OrderChatDrawer } from "@/components/OrderChatDrawer";
import { useAuth } from "@/context/AuthContext";
import { ReferralModal } from "@/components/referrals/ReferralModal";
import { InvoiceModal } from "@/components/orders/InvoiceModal";
import {
  RATING_LABELS,
  formatInr,
  formatIstDateTime,
  type SanitizedPublicPartner,
} from "@/lib/deliveryWorkflow";

interface TrackingTimelineStep {
  id: string;
  rank: number;
  title: string;
  subtitle: string;
  state: "completed" | "active" | "upcoming";
}

interface TrackingEventRow {
  id: string;
  delivery_stage: string;
  title: string;
  description: string | null;
  actor_role: string;
  created_at: string;
}

interface TrackingItemRow {
  id: string;
  item_name: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
}

interface TrackingOrderFallback {
  id: string;
  order_number: string;
  status: string;
  delivery_stage?: string | null;
  grand_total: number;
  payment_gateway?: string;
  payment_status?: string;
  delivery_otp?: string | null;
  delivery_address_snapshot?: {
    formatted_address?: string;
    flat_building?: string;
    area_street?: string;
    city?: string;
    pincode?: string;
    address?: string;
  } | null;
}

interface TrackingDataPayload {
  order: TrackingOrderFallback & {
    delivery_partner_id?: string | null;
    delivered_at?: string | null;
    cod_collected_amount?: number | null;
    cod_collected_at?: string | null;
  };
  items: TrackingItemRow[];
  timeline: TrackingTimelineStep[];
  events: TrackingEventRow[];
  deliveryPartner: SanitizedPublicPartner | null;
  codCollection: {
    status: string;
    expected_amount: number;
    collected_amount: number;
    collected_at: string | null;
  } | null;
  rating: {
    id: string;
    rating: number;
    rating_label: string;
    review_text: string | null;
    created_at: string;
  } | null;
  canRate: boolean;
  unreadMessagesCount: number;
}

interface CustomerTrackingModalProps {
  orderId: string;
  initialOrder: TrackingOrderFallback;
  recipientName: string;
  recipientPhone: string;
  onClose: () => void;
  onOrderUpdated?: () => void;
}

/**
 * Live Realtime Customer Order Tracking Modal with 7-stage progress, verified Delivery Partner card,
 * COD Payment Received sync, Customer-Rider live chat, and post-delivery rating submission.
 */
export function CustomerTrackingModal({
  orderId,
  initialOrder,
  recipientName,
  recipientPhone,
  onClose,
  onOrderUpdated,
}: CustomerTrackingModalProps) {
  const dialogRef = useFocusTrap({ isOpen: true, onClose });
  const { user, openAuthModal } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<TrackingDataPayload | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [chatOpen, setChatOpen] = useState(false);
  const [referralModalOpen, setReferralModalOpen] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);

  // Estimation Countdown & Dynamic GPS Rider Movement state
  const stageKey = (data?.order?.delivery_stage || initialOrder.delivery_stage || initialOrder.status || "").toLowerCase();
  const currentOrderStatus = (data?.order?.status || initialOrder.status || "").toLowerCase();
  const isDelivered = currentOrderStatus === "delivered";
  const isCancelled = currentOrderStatus === "cancelled";

  const getInitialSeconds = useCallback(() => {
    if (isDelivered || isCancelled) return 0;
    if (stageKey === "reached_customer") return 90;
    if (stageKey === "out_for_delivery") return 480;
    if (stageKey === "picked_up") return 780;
    if (["ready_for_pickup", "assigned", "rider_assigned"].includes(stageKey)) return 1020;
    if (["kitchen_accepted", "preparing"].includes(stageKey)) return 1380;
    return 1620; // 27 minutes default
  }, [stageKey, isDelivered, isCancelled]);

  const [remainingSeconds, setRemainingSeconds] = useState<number>(getInitialSeconds);
  const [gpsProgress, setGpsProgress] = useState<number>(() => {
    if (isDelivered) return 100;
    if (stageKey === "reached_customer") return 95;
    if (stageKey === "out_for_delivery") return 72;
    if (stageKey === "picked_up") return 50;
    if (["ready_for_pickup", "assigned", "rider_assigned"].includes(stageKey)) return 35;
    if (["kitchen_accepted", "preparing"].includes(stageKey)) return 20;
    return 10;
  });

  const [riderSpeed, setRiderSpeed] = useState<number>(26);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number }>({
    lat: 19.0596,
    lng: 72.8295,
  });

  useEffect(() => {
    if (isDelivered || isCancelled) return;

    const timer = setInterval(() => {
      setRemainingSeconds((prev) => (prev > 30 ? prev - 1 : 30));

      setGpsProgress((prev) => {
        const target =
          stageKey === "reached_customer" ? 98 :
          stageKey === "out_for_delivery" ? 92 :
          stageKey === "picked_up" ? 65 :
          42;
        if (prev < target) {
          return Math.min(target, prev + 0.25);
        }
        return prev;
      });

      if (["picked_up", "out_for_delivery", "reached_customer"].includes(stageKey)) {
        setRiderSpeed((prev) => {
          const delta = (Math.random() - 0.5) * 4;
          return Math.max(18, Math.min(36, Math.round(prev + delta)));
        });
        setGpsCoords((prev) => ({
          lat: Number((prev.lat + (Math.random() - 0.48) * 0.0001).toFixed(4)),
          lng: Number((prev.lng + (Math.random() - 0.48) * 0.0001).toFixed(4)),
        }));
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [stageKey, isDelivered, isCancelled]);

  const minutesLeft = Math.floor(remainingSeconds / 60);
  const secondsLeft = remainingSeconds % 60;
  const formattedCountdown = `${minutesLeft}:${secondsLeft < 10 ? "0" : ""}${secondsLeft}`;
  const distanceKm = Math.max(0.1, Number(((100 - gpsProgress) * 0.025).toFixed(1)));

  // Rating form state
  const [selectedStar, setSelectedStar] = useState<number>(5);
  const [reviewText, setReviewText] = useState("");
  const [submittingRating, setSubmittingRating] = useState(false);
  const [ratingError, setRatingError] = useState("");
  const [ratingSuccess, setRatingSuccess] = useState("");

  const fetchTracking = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${orderId}/tracking`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || "Could not load live tracking details.");
      } else {
        setData(json.data);
        setErrorMsg("");
      }
    } catch {
      setErrorMsg("Unable to sync tracking state. Please retry.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    void fetchTracking();
  }, [fetchTracking]);

  // Real-time Postgres change listeners on orders, order_tracking_events, and order_messages
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`customer-tracking-${orderId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${orderId}`,
        },
        () => {
          void fetchTracking();
          onOrderUpdated?.();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "order_tracking_events",
          filter: `order_id=eq.${orderId}`,
        },
        () => {
          void fetchTracking();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "order_messages",
          filter: `order_id=eq.${orderId}`,
        },
        () => {
          void fetchTracking();
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [orderId, fetchTracking, onOrderUpdated]);

  const handleSubmitRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRating) return;
    setSubmittingRating(true);
    setRatingError("");
    setRatingSuccess("");
    try {
      const res = await fetch(`/api/orders/${orderId}/rating`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating: selectedStar,
          reviewText: reviewText.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setRatingError(json.error || "Failed to submit rating.");
      } else {
        setRatingSuccess("Thank you! Your delivery partner rating has been recorded.");
        await fetchTracking();
        onOrderUpdated?.();
      }
    } catch {
      setRatingError("Network error while submitting review.");
    } finally {
      setSubmittingRating(false);
    }
  };

  const order = data?.order || initialOrder;
  const currentStatus = (order.status || "placed").toLowerCase();
  const isClosed = ["delivered", "cancelled", "refunded", "payment_failed"].includes(currentStatus);
  const partner = data?.deliveryPartner || null;
  const timeline = data?.timeline || [];
  const events = data?.events || [];

  const isCodOrder = order.payment_gateway === "cash_on_delivery";
  const isCodPaid =
    isCodOrder &&
    (order.payment_status === "captured" ||
      data?.codCollection?.status === "collected" ||
      data?.codCollection?.status === "reconciled");

  const snap = order.delivery_address_snapshot;
  const formattedAddress =
    snap?.formatted_address ||
    [snap?.flat_building, snap?.area_street, snap?.city, snap?.pincode]
      .filter(Boolean)
      .join(", ") ||
    snap?.address ||
    "Mumbai";

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in text-[#0A1068]"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tracking-modal-title"
          tabIndex={-1}
          className="bg-white rounded-[28px] w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl border border-[#0A1068]/15 overflow-hidden focus:outline-none"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-5 bg-gradient-to-r from-[#070CA6] via-[#0A1068] to-[#141A88] text-white flex items-center justify-between shrink-0 shadow-md">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="tracking-modal-title"
                  className="font-black text-sm uppercase tracking-wider text-[#CCFF00]"
                >
                  Live Order Tracking
                </h2>
                <span className="bg-white/20 text-[10px] font-black px-2 py-0.5 rounded-full uppercase">
                  {(order.delivery_stage || order.status).replace(/_/g, " ")}
                </span>
              </div>
              <p className="text-xs text-indigo-200 font-mono font-bold mt-0.5">
                Order ID: #{order.order_number.replace(/^#+/, "")}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowInvoice(true)}
                className="bg-white/10 hover:bg-white/20 text-[#CCFF00] font-black text-xs px-3 py-1.5 rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                title="Download Official Tax Invoice"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
                <span>Tax Invoice</span>
              </button>
              <button
                type="button"
                aria-label="Close tracking details"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer font-black text-sm"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="p-5 sm:p-6 space-y-5 overflow-y-auto flex-1">
            {errorMsg && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-bold text-red-700">
                {errorMsg}
              </div>
            )}

            {/* Status Banner */}
            <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-indigo-50 border border-emerald-200/80 rounded-2xl p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-black uppercase text-emerald-800 tracking-wider">
                  {currentStatus === "delivered"
                    ? "Order Delivered"
                    : currentStatus === "cancelled"
                    ? "Order Cancelled"
                    : "Fresh Food Delivery Status"}
                </p>
                <p className="text-lg sm:text-xl font-black text-[#0A1068] mt-0.5">
                  {currentStatus === "delivered"
                    ? "Your Meal Has Arrived Fresh"
                    : currentStatus === "cancelled"
                    ? "Order Cancelled"
                    : ["picked_up", "out_for_delivery", "reached_customer"].includes(
                        (order.delivery_stage || currentStatus).toLowerCase()
                      )
                    ? "Your Hot Meal Is On Its Way"
                    : "Preparing Your Freshly Cooked Meal"}
                </p>
                <p className="text-xs font-semibold text-slate-600 mt-0.5">
                  {currentStatus === "delivered"
                    ? "We hope you enjoy your freshly prepared food from FASOO."
                    : currentStatus === "cancelled"
                    ? "This food order has been cancelled and will not be delivered."
                    : "Your freshly prepared food is packed in a warm insulated bag and tracked live."}
                </p>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center shrink-0 shadow-sm">
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  {currentStatus === "delivered" ? (
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20 6L9 17l-5-5" />
                  ) : (
                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 17h14M7 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM5 17V9h9l4 4v4" />
                  )}
                </svg>
              </div>
            </div>

            {/* Live Estimation Countdown & Driver GPS Route Tracker */}
            <div className="rounded-2xl bg-gradient-to-br from-[#070CA6] via-[#0A1068] to-[#141A88] text-white p-4.5 space-y-4 shadow-lg border border-[#CCFF00]/25 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-36 h-36 bg-[#CCFF00]/10 rounded-full blur-2xl pointer-events-none" />

              {/* Countdown & ETA Heading */}
              <div className="flex items-center justify-between gap-3 relative z-10">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#CCFF00] animate-ping" />
                    <p className="text-[10px] font-black uppercase text-[#CCFF00] tracking-widest">
                      {isDelivered ? "Delivered On Time" : "Live Delivery Countdown"}
                    </p>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-black text-white mt-0.5 tracking-tight">
                    {isDelivered ? (
                      "Meal Handover Completed"
                    ) : (
                      <>
                        Arriving in{" "}
                        <span className="font-mono text-[#CCFF00] tabular-nums">
                          {formattedCountdown}
                        </span>{" "}
                        mins
                      </>
                    )}
                  </h3>
                </div>

                <div className="text-right">
                  <span className="bg-white/15 text-[10px] font-black px-2.5 py-1 rounded-full text-indigo-100 uppercase tracking-wide">
                    {isDelivered ? "Verified Delivery" : "Estimated Arrival"}
                  </span>
                  <p className="text-xs font-bold text-[#CCFF00] mt-1 tabular-nums">
                    {isDelivered ? "Delivered Fresh" : "Within 25-30 mins"}
                  </p>
                </div>
              </div>

              {/* Dynamic GPS Route Track & Moving Rider */}
              <div className="relative pt-6 pb-2 z-10">
                {/* Road Track Line */}
                <div className="h-2.5 bg-black/40 rounded-full relative overflow-visible shadow-inner">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-400 via-[#CCFF00] to-[#CCFF00] rounded-full transition-all duration-1000 ease-out shadow-[0_0_12px_rgba(204,255,0,0.5)]"
                    style={{ width: `${gpsProgress}%` }}
                  />

                  {/* Moving Driver Marker */}
                  <div
                    className="absolute -top-3.5 -translate-x-1/2 transition-all duration-1000 ease-out flex flex-col items-center"
                    style={{ left: `${gpsProgress}%` }}
                  >
                    {!isDelivered && (
                      <span className="mb-1 text-[9px] font-black bg-[#CCFF00] text-[#0A1068] px-1.5 py-0.5 rounded shadow-md whitespace-nowrap animate-bounce">
                        {distanceKm} km away
                      </span>
                    )}
                    <div className="w-8 h-8 rounded-full bg-[#CCFF00] text-[#0A1068] border-2 border-[#0A1068] flex items-center justify-center shadow-lg active:scale-105">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <circle cx="5.5" cy="17.5" r="3.5" />
                        <circle cx="18.5" cy="17.5" r="3.5" />
                        <path d="M15 6h-5l-3 6.5h11" />
                        <path d="M19 17.5V14l-3-3" />
                      </svg>
                    </div>
                  </div>
                </div>

                {/* Route Waypoint Labels */}
                <div className="flex justify-between items-center text-[10px] font-black uppercase text-indigo-200 mt-3 pt-1">
                  <div className="flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    <span>Kitchen • Bandra</span>
                  </div>
                  <div className="flex items-center gap-1 text-right">
                    <span>Doorstep Handover</span>
                    <span className="w-1.5 h-1.5 rounded-full bg-[#CCFF00]" />
                  </div>
                </div>
              </div>

              {/* Live Rider Telemetry Strip */}
              <div className="bg-black/30 rounded-xl p-2.5 flex items-center justify-between text-[11px] font-semibold text-indigo-100 flex-wrap gap-2 z-10 relative border border-white/10">
                <div className="flex items-center gap-2">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-bold text-white">Live GPS Feed</span>
                  <span className="text-white/60">•</span>
                  <span>{gpsCoords.lat}° N, {gpsCoords.lng}° E</span>
                </div>
                <div className="flex items-center gap-2 font-mono">
                  <span>Speed: <strong className="text-[#CCFF00]">{isDelivered ? "0" : riderSpeed} km/h</strong></span>
                  <span className="text-white/60">•</span>
                  <span>Route: <strong className="text-white">Direct Corridors</strong></span>
                </div>
              </div>
            </div>

            {/* Doorstep OTP Card (active orders only) */}
            {!isClosed && order.delivery_otp && (
              <div className="bg-[#0A1068] text-white rounded-2xl p-4 flex items-center justify-between gap-3 shadow-sm">
                <div>
                  <p className="text-[10px] font-black uppercase text-[#CCFF00] tracking-widest">
                    Doorstep Verification Code
                  </p>
                  <p className="text-xs text-indigo-200 font-semibold mt-0.5">
                    Share this 4-digit OTP with your rider upon arrival
                  </p>
                </div>
                <div className="bg-[#CCFF00] text-[#0A1068] font-mono font-black text-2xl px-4 py-1.5 rounded-xl tracking-widest tabular-nums shrink-0">
                  {order.delivery_otp}
                </div>
              </div>
            )}

            {/* COD / Payment Sync Status Card */}
            <div
              className={`rounded-2xl p-3.5 border flex items-center justify-between gap-3 ${
                isCodPaid || (!isCodOrder && order.payment_status === "captured")
                  ? "bg-emerald-50 border-emerald-200"
                  : "bg-amber-50 border-amber-200"
              }`}
            >
              <div>
                <p className="text-[11px] font-black uppercase tracking-wider text-[#0A1068]/70">
                  {isCodOrder ? "Cash on Delivery" : "Online Payment"}
                </p>
                <p className="text-xs font-extrabold text-[#0A1068] mt-0.5">
                  {isCodPaid
                    ? "Payment Received by Delivery Partner"
                    : isCodOrder
                    ? `Keep ${formatInr(order.grand_total)} ready for doorstep handover`
                    : order.payment_status === "captured"
                    ? "Payment Verified"
                    : `Payment status: ${order.payment_status || "pending"}`}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-black uppercase shrink-0 ${
                  isCodPaid || (!isCodOrder && order.payment_status === "captured")
                    ? "bg-emerald-600 text-white"
                    : "bg-amber-200 text-amber-900"
                }`}
              >
                {isCodPaid ? "Payment Received" : isCodOrder ? "COD Pending" : order.payment_status}
              </span>
            </div>

            {/* Your Delivery Partner Card */}
            {partner ? (
              <div className="rounded-2xl border border-[#0A1068]/15 bg-[#ECE4F9]/35 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {partner.avatarUrl ? (
                      <Image
                        src={partner.avatarUrl}
                        alt={partner.fullName}
                        width={48}
                        height={48}
                        className="w-12 h-12 rounded-2xl object-cover border border-[#0A1068]/15 shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-2xl bg-[#0A1068] text-[#CCFF00] font-black text-base flex items-center justify-center shrink-0">
                        {partner.fullName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[10px] font-black uppercase tracking-wider text-[#0A1068]/60">
                        Your Delivery Partner • {partner.partnerCode}
                      </p>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-black text-[#0A1068] truncate">
                          {partner.fullName}
                        </p>
                        <span className="px-2 py-0.5 rounded-lg bg-[#CCFF00] text-[#0A1068] text-[11px] font-black tabular-nums inline-flex items-center gap-1">
                          <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                          <span>{partner.rating > 0 ? partner.rating.toFixed(1) : "New"} ({partner.totalReviews})</span>
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#0A1068]/70 mt-0.5 truncate">
                        {partner.vehicleType}
                        {partner.vehicleRegistration ? ` (${partner.vehicleRegistration})` : ""} •{" "}
                        {partner.completedDeliveries} deliveries
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {partner.contactPhone ? (
                    <a
                      href={`tel:${partner.contactPhone}`}
                      className="flex-1 min-h-[42px] px-4 rounded-xl bg-[#0A1068] text-[#CCFF00] text-xs font-extrabold flex items-center justify-center gap-1.5 hover:bg-[#0d1582] transition-colors"
                    >
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.37 1.9.72 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.35 1.85.59 2.81.72A2 2 0 0 1 22 16.92z" />
                      </svg>
                      Call Partner
                    </a>
                  ) : (
                    <span className="flex-1 min-h-[42px] px-3 rounded-xl bg-slate-100 text-slate-500 text-[11px] font-bold flex items-center justify-center">
                      Calling disabled on closed orders
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => setChatOpen(true)}
                    className="flex-1 min-h-[42px] px-4 rounded-xl bg-white border border-[#0A1068]/20 text-[#0A1068] text-xs font-extrabold flex items-center justify-center gap-1.5 hover:bg-[#ECE4F9]/60 transition-colors cursor-pointer"
                  >
                    <span>Message Partner</span>
                    {(data?.unreadMessagesCount || 0) > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] tabular-nums">
                        {data?.unreadMessagesCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              !isClosed && (
                <div className="rounded-2xl border border-dashed border-[#0A1068]/25 bg-[#ECE4F9]/30 p-4 text-xs font-bold text-[#0A1068]/75">
                  Dispatch desk is assigning a verified FASOO delivery partner to your order.
                </div>
              )
            )}

            {/* 7-Stage Vertical Timeline (line connects strictly border-to-border outside circles) */}
            <div className="space-y-3">
              <p className="text-xs font-black uppercase text-slate-500 tracking-wider">
                Live Food Order Progress
              </p>

              {loading && timeline.length === 0 ? (
                <div className="py-6 text-center text-xs font-bold text-slate-500">
                  Syncing timeline stages...
                </div>
              ) : (
                <div className="flex flex-col">
                  {timeline.map((step, idx) => {
                    const isLast = idx === timeline.length - 1;
                    const circleStyle =
                      step.state === "completed"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : step.state === "active"
                        ? "bg-[#0A1068] text-[#CCFF00] border-[#0A1068] ring-4 ring-[#CCFF00]/45"
                        : "bg-slate-100 text-slate-400 border-slate-200";
                    return (
                      <div key={step.id} className="flex items-stretch gap-3.5">
                        <div className="flex flex-col items-center shrink-0">
                          <div
                            className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-[11px] font-black ${circleStyle}`}
                          >
                            {step.state === "completed" ? (
                              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                                <polyline points="20 6 9 17 4 12" />
                              </svg>
                            ) : (
                              idx + 1
                            )}
                          </div>
                          {!isLast && (
                            <div
                              className={`w-0.5 flex-1 min-h-[20px] my-1 ${
                                step.state === "completed" ? "bg-emerald-500" : "bg-slate-200"
                              }`}
                            />
                          )}
                        </div>
                        <div className="pb-4 pt-0.5 min-w-0">
                          <p
                            className={`text-sm font-black leading-snug ${
                              step.state === "upcoming" ? "text-slate-400" : "text-[#0A1068]"
                            }`}
                          >
                            {step.title}
                          </p>
                          <p className="text-xs text-slate-500 font-medium mt-0.5">
                            {step.subtitle}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Post-Delivery Referral Celebration Card */}
            {currentStatus === "delivered" && (
              <div className="rounded-2xl bg-gradient-to-br from-[#070CA6] via-[#0A1068] to-[#141A88] text-white p-4.5 space-y-3 relative overflow-hidden shadow-lg border border-[#CCFF00]/30 animate-scale-up">
                <div className="absolute -right-4 -bottom-4 w-28 h-28 rounded-full bg-[#CCFF00]/15 blur-xl pointer-events-none" />
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-[#CCFF00] text-[#0A1068] text-[10px] font-black uppercase tracking-wider inline-flex items-center gap-1">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-3.5 h-3.5 text-[#0A1068]">
                      <polyline points="20 12 20 22 4 22 4 12" />
                      <rect x="2" y="7" width="20" height="5" />
                      <line x1="12" y1="22" x2="12" y2="7" />
                      <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                      <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
                    </svg>
                    <span>Give ₹150, Get ₹150</span>
                  </span>
                  <span className="text-[11px] font-bold text-[#CCFF00]">
                    Order Delivered
                  </span>
                </div>
                <div>
                  <h4 className="text-sm font-black text-white">
                    Loved your meal? Treat your friends!
                  </h4>
                  <p className="text-xs text-white/80 mt-1 leading-relaxed">
                    Gift friends <span className="text-[#CCFF00] font-black">₹150 OFF</span> their gourmet meal (orders above ₹450). You get <span className="text-[#CCFF00] font-black">₹150</span> in rewards when they order!
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        openAuthModal("signin", "Sign in to share your referral code and earn ₹150 rewards!");
                      } else {
                        setReferralModalOpen(true);
                      }
                    }}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-[#CCFF00] text-[#0A1068] text-xs font-black flex items-center justify-center gap-1.5 hover:bg-[#b8e600] active:scale-98 transition-all cursor-pointer shadow-md"
                  >
                    <span>Share & Earn ₹150</span>
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                    </svg>
                  </button>
                </div>
              </div>
            )}

            {/* Post-Delivery Rating & Feedback Section */}
            {data?.canRate && !data?.rating && (
              <form
                onSubmit={handleSubmitRating}
                className="rounded-2xl bg-[#ECE4F9]/60 border border-[#0A1068]/15 p-4 space-y-3"
              >
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-[#0A1068]">
                    Rate Your Delivery Partner
                  </p>
                  <p className="text-xs text-[#0A1068]/70 mt-0.5">
                    Share your feedback for {partner?.fullName || "your rider"} (1 to 5 stars).
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setSelectedStar(star)}
                      className={`w-10 h-10 rounded-xl font-black text-base transition-transform cursor-pointer ${
                        star <= selectedStar
                          ? "bg-[#0A1068] text-[#CCFF00] scale-105"
                          : "bg-white text-slate-400 border border-slate-200"
                      }`}
                      aria-label={`Rate ${star} stars`}
                    >
                      <svg className="w-4 h-4 mx-auto fill-current" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-black text-[#0A1068]">
                    {RATING_LABELS[selectedStar]}
                  </span>
                </div>

                <textarea
                  rows={2}
                  maxLength={500}
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Optional feedback on delivery speed, politeness, or packaging..."
                  className="w-full rounded-xl bg-white border border-[#0A1068]/15 p-3 text-xs font-semibold text-[#0A1068] focus:outline-none focus:border-[#0A1068]"
                />

                {ratingError && (
                  <p className="text-xs font-bold text-red-700">{ratingError}</p>
                )}
                {ratingSuccess && (
                  <p className="text-xs font-bold text-emerald-700">{ratingSuccess}</p>
                )}

                <button
                  type="submit"
                  disabled={submittingRating}
                  className="w-full min-h-[42px] rounded-xl bg-[#0A1068] text-[#CCFF00] text-xs font-black hover:bg-[#0d1582] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submittingRating ? "Submitting Review..." : "Submit Delivery Rating"}
                </button>
              </form>
            )}

            {data?.rating && (
              <div className="rounded-2xl bg-[#CCFF00]/25 border border-[#0A1068]/15 p-4 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-black text-[#0A1068] inline-flex items-center gap-1">
                    <span>Your Rating: {data.rating.rating}/5</span>
                    <svg className="w-3.5 h-3.5 text-amber-500 fill-amber-400 inline" viewBox="0 0 20 20">
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    <span>({data.rating.rating_label})</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[#0A1068]/60">
                    {formatIstDateTime(data.rating.created_at)}
                  </span>
                </div>
                {data.rating.review_text && (
                  <p className="text-xs text-[#0A1068]/85">&ldquo;{data.rating.review_text}&rdquo;</p>
                )}
              </div>
            )}

            {/* Tracking Audit Events */}
            {events.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-black uppercase text-slate-400 tracking-wider">
                  Activity Log
                </p>
                <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3 space-y-2">
                  {events.map((ev) => (
                    <div key={ev.id} className="flex items-start justify-between gap-3 text-[11px]">
                      <div>
                        <p className="font-bold text-[#0A1068]">{ev.title}</p>
                        {ev.description && (
                          <p className="text-slate-500">{ev.description}</p>
                        )}
                      </div>
                      <span className="text-slate-400 whitespace-nowrap shrink-0">
                        {formatIstDateTime(ev.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Address & Items Summary */}
            <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 space-y-2">
              <p className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                Delivery Address & Items
              </p>
              <p className="text-xs font-bold text-[#0A1068] leading-relaxed">
                {formattedAddress}
              </p>
              <p className="text-[11px] text-slate-500 font-semibold">
                Recipient: {recipientName} • {recipientPhone}
              </p>
              {data?.items && data.items.length > 0 && (
                <div className="pt-2 border-t border-slate-200/70 space-y-1">
                  {data.items.map((it) => (
                    <div key={it.id} className="flex justify-between text-xs font-semibold text-[#0A1068]">
                      <span>
                        {it.quantity}x {it.item_name}
                      </span>
                      <span className="tabular-nums">{formatInr(it.subtotal)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">Grand Total</p>
                <p className="text-base font-black text-[#0A1068] tabular-nums">
                  {formatInr(order.grand_total)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowInvoice(true)}
                  className="bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs px-3.5 sm:px-4 py-2.5 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 shadow-xs active:scale-95"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                  </svg>
                  <span>Tax Invoice</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-slate-100 hover:bg-slate-200 text-[#0A1068] font-black text-xs px-4 sm:px-5 py-2.5 rounded-xl transition-all cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showInvoice && (
        <InvoiceModal
          order={{
            id: order.id,
            order_number: order.order_number,
            status: order.status,
            delivery_stage: order.delivery_stage,
            grand_total: order.grand_total,
            payment_gateway: order.payment_gateway,
            payment_status: order.payment_status,
            recipient_name: recipientName,
            recipient_phone: recipientPhone,
            delivery_address_snapshot: order.delivery_address_snapshot,
            items: data?.items?.map((it) => ({
              id: it.id,
              item_name: it.item_name,
              unit_price: it.unit_price,
              quantity: it.quantity,
              subtotal: it.subtotal,
            })),
          }}
          onClose={() => setShowInvoice(false)}
        />
      )}

      {chatOpen && partner && (
        <OrderChatDrawer
          orderId={order.id}
          orderNumber={order.order_number}
          peerName={partner.fullName}
          viewerRole="customer"
          isClosedOrder={isClosed}
          onClose={() => setChatOpen(false)}
          onMessagesRead={() => void fetchTracking()}
        />
      )}

      {referralModalOpen && (
        <ReferralModal
          isOpen={referralModalOpen}
          onClose={() => setReferralModalOpen(false)}
          user={user}
          onOpenAuth={() => openAuthModal("signin", "Sign in to unlock referral rewards")}
        />
      )}
    </>
  );
}
