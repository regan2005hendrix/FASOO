"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@/context/AuthContext";
import { cacheDeliveryMe, getDeliveryPageCache } from "@/lib/deliveryPageCache";

interface PartnerProfileData {
  id: string;
  partner_code: string;
  full_name: string;
  avatar_url: string | null;
  phone_number: string;
  email: string;
  residential_address: string;
  city: string;
  pincode: string;
  vehicle_type: string;
  vehicle_registration: string;
  account_status: "active" | "inactive" | "suspended";
  is_online: boolean;
  is_verified: boolean;
  joined_at: string;
}

interface PartnerStatsData {
  completedDeliveries: number;
  averageRating: number;
  totalReviews: number;
  completedToday: number;
  completedThisMonth: number;
}

interface PartnerReview {
  id: string;
  rating: number;
  rating_label: string;
  review_text: string;
  created_at: string;
}

type ProfileMePayload = {
  success: boolean;
  isRegisteredPartner: boolean;
  partner: PartnerProfileData | null;
  stats: PartnerStatsData | null;
  reviews: PartnerReview[];
};

function formatDateIst(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "—";
  }
}

/**
 * Dedicated mobile-first delivery partner profile page (/delivery/profile).
 */
export function DeliveryProfileClient() {
  const { user, isLoading: authLoading, openAuthModal } = useAuth();
  const [loading, setLoading] = useState(true);
  const [isRegistered, setIsRegistered] = useState(false);
  const [partner, setPartner] = useState<PartnerProfileData | null>(null);
  const [stats, setStats] = useState<PartnerStatsData | null>(null);
  const [reviews, setReviews] = useState<PartnerReview[]>([]);
  const [schemaMissingMsg, setSchemaMissingMsg] = useState<string | null>(null);

  const [formState, setFormState] = useState({
    fullName: "",
    phoneNumber: "",
    residentialAddress: "",
    city: "",
    pincode: "",
    vehicleType: "Electric Scooter",
    vehicleRegistration: "",
  });

  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const applyProfile = useCallback((p: PartnerProfileData, nextStats: PartnerStatsData | null, nextReviews: PartnerReview[], updateForm = true) => {
    setPartner(p);
    setStats(nextStats);
    setReviews(nextReviews);
    if (updateForm) {
      setFormState({
        fullName: p.full_name || "",
        phoneNumber: p.phone_number || "",
        residentialAddress: p.residential_address || "",
        city: p.city || "Mumbai",
        pincode: p.pincode || "400050",
        vehicleType: p.vehicle_type || "Electric Scooter",
        vehicleRegistration: p.vehicle_registration || "",
      });
    }
  }, []);

  const loadProfile = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);
    try {
      const res = await fetch("/api/delivery/me", { cache: "no-store" });
      const json = (await res.json()) as ProfileMePayload & { schemaMissing?: boolean; error?: string };
      if (json.schemaMissing) {
        setSchemaMissingMsg(json.error || "Delivery database setup is incomplete.");
        setLoading(false);
        return;
      }
      if (res.ok && json.success) {
        setIsRegistered(Boolean(json.isRegisteredPartner));
        if (json.partner) {
          applyProfile(json.partner, json.stats, json.reviews || [], showLoading);
          if (user?.id) cacheDeliveryMe(user.id, json);
        }
      }
    } catch {
      setFeedback({ type: "err", text: "Unable to load profile data." });
    } finally {
      setLoading(false);
    }
  }, [applyProfile, user?.id]);

  useEffect(() => {
    if (!authLoading && user) {
      const cached = getDeliveryPageCache<ProfileMePayload, unknown>(user.id)?.me;
      if (cached?.partner) {
        setIsRegistered(true);
        applyProfile(cached.partner, cached.stats, cached.reviews || []);
        setLoading(false);
      }
      void loadProfile(!cached?.partner);
    } else if (!authLoading && !user) {
      setLoading(false);
    }
  }, [authLoading, user, loadProfile, applyProfile]);

  const handleSaveDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/delivery/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formState),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: "err", text: json.error || "Could not update profile." });
      } else {
        setPartner(json.partner);
        setFeedback({ type: "ok", text: "Personal & vehicle details saved securely." });
      }
    } catch {
      setFeedback({ type: "err", text: "Network error while saving." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setFeedback({ type: "err", text: "Only JPG, PNG, or WebP images are permitted." });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFeedback({ type: "err", text: "Profile photo must be smaller than 5 MB." });
      return;
    }

    setIsUploadingPhoto(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append("avatar", file);
      const res = await fetch("/api/delivery/avatar", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: "err", text: json.error || "Failed to upload photo." });
      } else {
        setPartner((prev) => (prev ? { ...prev, avatar_url: json.avatarUrl } : prev));
        setFeedback({ type: "ok", text: "Profile photo updated and visible to active customers." });
      }
    } catch {
      setFeedback({ type: "err", text: "Network error uploading photo." });
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  if (authLoading || loading) {
    return (
      <main className="min-h-screen bg-[#ECE4F9] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-indigo-100 px-6 py-5 text-sm font-bold text-[#0A1068]">
          Loading delivery partner profile...
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-screen bg-[#ECE4F9] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-indigo-100 p-6 text-center space-y-4">
          <h1 className="text-lg font-extrabold text-[#0A1068]">Delivery Partner Sign-In</h1>
          <p className="text-xs font-semibold text-indigo-900/75">
            Sign in with your registered FASOO delivery partner credentials to view and manage your profile.
          </p>
          <button
            type="button"
            onClick={() => openAuthModal("signin", "Sign in to access your Delivery Partner profile")}
            className="w-full bg-[#0A1068] text-[#CCFF00] font-extrabold text-sm py-3 rounded-xl cursor-pointer min-h-[46px]"
          >
            Sign In to Rider Account
          </button>
        </div>
      </main>
    );
  }

  if (schemaMissingMsg) {
    return (
      <main className="min-h-screen bg-[#ECE4F9] flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white rounded-2xl border border-amber-200 p-6 space-y-2">
          <h1 className="text-base font-extrabold text-[#0A1068]">Database Setup Pending</h1>
          <p className="text-xs font-semibold text-amber-900">{schemaMissingMsg}</p>
        </div>
      </main>
    );
  }

  if (!isRegistered || !partner) {
    return (
      <main className="min-h-screen bg-[#ECE4F9] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-indigo-100 p-6 text-center space-y-3">
          <h1 className="text-lg font-extrabold text-[#0A1068]">Partner Onboarding Required</h1>
          <p className="text-xs font-semibold text-indigo-900/75 leading-relaxed">
            Your signed-in account ({user.email}) is not registered as an active FASOO delivery partner yet. Ask your fleet admin to verify and activate your partner profile in the Admin Console.
          </p>
          <Link
            href="/delivery"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#0A1068] text-[#CCFF00] text-xs font-extrabold min-h-[42px]"
          >
            Return to Rider Portal
          </Link>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#ECE4F9] text-[#0A1068] pb-12">
      <header className="bg-[#0A1068] text-white border-b border-indigo-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-extrabold tracking-tight text-white">
              My Rider Profile
            </h1>
            <p className="text-xs font-semibold text-indigo-200 font-mono">
              ID: {partner.partner_code}
            </p>
          </div>
          <Link
            href="/delivery"
            className="px-4 py-2 rounded-xl bg-[#CCFF00] text-[#0A1068] text-xs font-extrabold min-h-[40px] inline-flex items-center"
          >
            ← Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {feedback && (
          <div
            role="status"
            className={`p-3.5 rounded-xl border text-xs font-bold ${
              feedback.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                : "bg-rose-50 border-rose-200 text-rose-900"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Identity Card + Photo Upload + Account Lock Status */}
        <section className="bg-white rounded-2xl border border-indigo-100 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="relative w-20 h-20 rounded-2xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center font-black text-2xl overflow-hidden flex-shrink-0 border-2 border-indigo-200">
              {partner.avatar_url ? (
                <Image
                  src={partner.avatar_url}
                  alt={partner.full_name}
                  width={80}
                  height={80}
                  unoptimized
                  className="w-full h-full object-cover"
                />
              ) : (
                partner.full_name.slice(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold text-[#0A1068]">{partner.full_name}</h2>
                <span
                  className={`px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                    partner.account_status === "active"
                      ? "bg-emerald-100 text-emerald-900"
                      : "bg-rose-100 text-rose-900"
                  }`}
                >
                  {partner.account_status}
                </span>
              </div>
              <p className="text-xs font-semibold text-indigo-900/75 mt-1">
                {partner.email} · Joined {formatDateIst(partner.joined_at)}
              </p>
              <p className="text-[11px] font-bold text-indigo-900/60 mt-0.5 font-mono">
                Registered Phone: {partner.phone_number} · Partner ID: {partner.partner_code}
              </p>
            </div>
          </div>

          <div className="flex-shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarChange}
              className="hidden"
            />
            <button
              type="button"
              disabled={isUploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-[#0A1068] hover:bg-[#141C8A] text-[#CCFF00] text-xs font-extrabold cursor-pointer min-h-[42px]"
            >
              {isUploadingPhoto ? "Uploading Photo..." : "Change Profile Photo"}
            </button>
          </div>
        </section>

        {/* Professional Delivery Metrics (Read-Only) */}
        {stats && (
          <section className="bg-white rounded-2xl border border-indigo-100 grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-indigo-100">
            <div className="p-4">
              <div className="text-[11px] font-bold text-indigo-900/70">Total Delivered</div>
              <div className="text-2xl font-extrabold text-[#0A1068] mt-1 tabular-nums">
                {stats.completedDeliveries}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[11px] font-bold text-indigo-900/70">Average Rating</div>
              <div className="text-2xl font-extrabold text-[#0A1068] mt-1 tabular-nums">
                {stats.averageRating > 0 ? `${stats.averageRating.toFixed(1)} / 5` : "New"}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[11px] font-bold text-indigo-900/70">Customer Reviews</div>
              <div className="text-2xl font-extrabold text-[#0A1068] mt-1 tabular-nums">
                {stats.totalReviews}
              </div>
            </div>
            <div className="p-4">
              <div className="text-[11px] font-bold text-indigo-900/70">Today Delivered</div>
              <div className="text-2xl font-extrabold text-[#0A1068] mt-1 tabular-nums">
                {stats.completedToday}
              </div>
            </div>
            <div className="p-4 col-span-2 sm:col-span-1">
              <div className="text-[11px] font-bold text-indigo-900/70">This Month</div>
              <div className="text-2xl font-extrabold text-[#0A1068] mt-1 tabular-nums">
                {stats.completedThisMonth}
              </div>
            </div>
          </section>
        )}

        {/* Permitted Personal & Vehicle Information Editor */}
        <section className="bg-white rounded-2xl border border-indigo-100 p-5 sm:p-6">
          <h2 className="text-base font-extrabold text-[#0A1068]">
            Personal &amp; Vehicle Details
          </h2>
          <p className="text-xs font-medium text-indigo-900/70 mt-0.5 mb-5">
            Residential address is strictly private and never shared with customers. Role and account status are managed by your admin.
          </p>

          <form onSubmit={handleSaveDetails} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[#0A1068] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={formState.fullName}
                onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 text-xs font-semibold text-[#0A1068] min-h-[42px]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0A1068] mb-1">Registered Mobile Number</label>
              <input
                type="tel"
                required
                value={formState.phoneNumber}
                onChange={(e) => setFormState({ ...formState, phoneNumber: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 text-xs font-semibold text-[#0A1068] min-h-[42px]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-[#0A1068] mb-1">
                Private Residential Address (Hidden from Customers)
              </label>
              <input
                type="text"
                value={formState.residentialAddress}
                onChange={(e) => setFormState({ ...formState, residentialAddress: e.target.value })}
                placeholder="Street, apartment, landmark"
                className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 text-xs font-semibold text-[#0A1068] min-h-[42px]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0A1068] mb-1">City</label>
              <input
                type="text"
                required
                value={formState.city}
                onChange={(e) => setFormState({ ...formState, city: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 text-xs font-semibold text-[#0A1068] min-h-[42px]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0A1068] mb-1">PIN Code</label>
              <input
                type="text"
                required
                value={formState.pincode}
                onChange={(e) => setFormState({ ...formState, pincode: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 text-xs font-semibold text-[#0A1068] min-h-[42px]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0A1068] mb-1">Vehicle Type</label>
              <select
                value={formState.vehicleType}
                onChange={(e) => setFormState({ ...formState, vehicleType: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 text-xs font-semibold text-[#0A1068] bg-white min-h-[42px]"
              >
                <option value="Electric Scooter">Electric Scooter</option>
                <option value="Motorcycle">Motorcycle</option>
                <option value="Scooter (Petrol)">Scooter (Petrol)</option>
                <option value="E-Bicycle">E-Bicycle</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#0A1068] mb-1">Vehicle Plate Number</label>
              <input
                type="text"
                value={formState.vehicleRegistration}
                onChange={(e) => setFormState({ ...formState, vehicleRegistration: e.target.value })}
                placeholder="e.g. MH-02-EE-4921"
                className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 text-xs font-mono font-semibold text-[#0A1068] min-h-[42px]"
              />
            </div>

            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                disabled={isSaving}
                className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#0A1068] hover:bg-[#141C8A] disabled:opacity-60 text-[#CCFF00] text-xs font-extrabold cursor-pointer min-h-[44px]"
              >
                {isSaving ? "Saving Profile..." : "Save Permitted Profile Details"}
              </button>
            </div>
          </form>
        </section>

        {/* Customer Feedback (Read-Only) */}
        <section className="bg-white rounded-2xl border border-indigo-100 p-5 sm:p-6">
          <h2 className="text-base font-extrabold text-[#0A1068] mb-1">
            Customer Ratings &amp; Feedback
          </h2>
          <p className="text-xs font-medium text-indigo-900/70 mb-4">
            Verified post-delivery reviews (locked &amp; tamper-proof)
          </p>

          {reviews.length === 0 ? (
            <p className="text-xs font-semibold text-indigo-900/60 py-4">
              No customer reviews submitted yet.
            </p>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-3.5 rounded-xl bg-[#ECE4F9]/45 border border-indigo-100 space-y-1"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-extrabold text-[#0A1068]">
                      {rev.rating}/5 · {rev.rating_label}
                    </span>
                    <span className="text-[11px] font-medium text-indigo-900/65 tabular-nums">
                      {formatDateIst(rev.created_at)}
                    </span>
                  </div>
                  {rev.review_text && (
                    <p className="text-xs font-semibold text-indigo-900/90">
                      &ldquo;{rev.review_text}&rdquo;
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
