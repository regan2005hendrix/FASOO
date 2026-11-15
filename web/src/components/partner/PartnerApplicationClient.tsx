"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";

type PartnerTrack = "kitchen" | "delivery";

interface ApplicationReceipt {
  referenceCode: string;
  roleLabel: string;
}

const APPLIED_STORAGE_KEY = "fasoo_partner_applied_tracks_v1";

const TWO_WHEELER_VEHICLES = [
  { value: "Electric Scooter", label: "Electric Scooter (Ather, Ola, TVS iQube, Chetak)", requiresPlate: true },
  { value: "Petrol Scooter", label: "Petrol Scooter / Moped (Activa, Access, Jupiter)", requiresPlate: true },
  { value: "Petrol Motorcycle", label: "Petrol Motorcycle / Bike (Splendor, Pulsar, Shine)", requiresPlate: true },
  { value: "Electric Bicycle", label: "Electric Bicycle / E-Bike (Yulu, E-Cycle)", requiresPlate: false },
  { value: "Bicycle", label: "Standard Bicycle (Short-Distance Zone)", requiresPlate: false },
];

const PLATE_REGEX = /^[A-Z]{2}-\d{2}-[A-Z]{1,2}-\d{4}$/;

/**
 * Formats an Indian vehicle registration plate progressively into XX-00-XX-0000 (e.g. MH-02-AB-1234).
 */
function formatIndianVehiclePlate(raw: string): string {
  const upper = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  let s1 = "";
  let s2 = "";
  let s3 = "";
  let s4 = "";

  for (const ch of upper) {
    if (s1.length < 2) {
      if (/[A-Z]/.test(ch)) s1 += ch;
    } else if (s2.length < 2) {
      if (/[0-9]/.test(ch)) s2 += ch;
    } else if (s3.length < 2 && s4.length === 0) {
      if (/[A-Z]/.test(ch)) {
        s3 += ch;
      } else if (/[0-9]/.test(ch) && s3.length >= 1) {
        s4 += ch;
      }
    } else if (s4.length < 4) {
      if (/[0-9]/.test(ch)) s4 += ch;
    }
  }

  return [s1, s2, s3, s4].filter((seg) => seg.length > 0).join("-");
}

/**
 * Interactive partner program selector allowing users to pick Gourmet Kitchen Partner
 * or Delivery Partner, submit an application, and trigger confirmation email delivery.
 */
export function PartnerApplicationClient() {
  const [selectedTrack, setSelectedTrack] = useState<PartnerTrack>("delivery");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Mumbai");
  const [kitchenName, setKitchenName] = useState("");
  const [fssaiNumber, setFssaiNumber] = useState("");
  const [vehicleType, setVehicleType] = useState("Electric Scooter");
  const [vehicleRegistration, setVehicleRegistration] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [receiptsByTrack, setReceiptsByTrack] = useState<Partial<Record<PartnerTrack, ApplicationReceipt>>>({});
  const formRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(APPLIED_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Record<PartnerTrack, ApplicationReceipt>>;
        if (parsed && typeof parsed === "object") {
          setReceiptsByTrack(parsed);
        }
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }
  }, []);

  const persistTrackReceipt = (track: PartnerTrack, nextReceipt: ApplicationReceipt) => {
    setReceiptsByTrack((prev) => {
      const updated = { ...prev, [track]: nextReceipt };
      try {
        window.localStorage.setItem(APPLIED_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Safe fallback
      }
      return updated;
    });
  };

  const activeReceipt = receiptsByTrack[selectedTrack] || null;

  const chooseTrack = (track: PartnerTrack) => {
    setSelectedTrack(track);
    setErrorMsg("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || activeReceipt) return;
    setErrorMsg("");

    if (selectedTrack === "delivery") {
      const chosenVehicle = TWO_WHEELER_VEHICLES.find((v) => v.value === vehicleType);
      const needsPlate = chosenVehicle ? chosenVehicle.requiresPlate : true;
      if (needsPlate && !PLATE_REGEX.test(vehicleRegistration)) {
        setErrorMsg(
          "Enter a valid Indian vehicle registration number in XX-00-XX-0000 format (for example, MH-02-AB-1234)."
        );
        return;
      }
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/partner/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          partnerType: selectedTrack,
          fullName,
          email,
          phone,
          city,
          kitchenName,
          fssaiNumber,
          vehicleType,
          vehicleRegistration,
          notes,
        }),
      });
      const json = await res.json();
      if (res.status === 409 && json.alreadySubmitted) {
        persistTrackReceipt(selectedTrack, {
          referenceCode: json.referenceCode || "RECEIVED",
          roleLabel:
            json.roleLabel ||
            (selectedTrack === "kitchen" ? "Gourmet Kitchen Partner" : "Delivery Partner"),
        });
      } else if (!res.ok || !json.success) {
        setErrorMsg(json.error || "Could not submit your application. Please check your entries.");
      } else {
        persistTrackReceipt(selectedTrack, {
          referenceCode: json.referenceCode,
          roleLabel: json.roleLabel,
        });
      }
    } catch {
      setErrorMsg("Network error submitting application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Interactive Program Track Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div
          className={`p-6 rounded-3xl border-2 transition-all flex flex-col justify-between gap-4 ${
            selectedTrack === "kitchen"
              ? "bg-purple-50 border-[#0A1068] shadow-md"
              : "bg-purple-50/70 border-purple-100"
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="w-10 h-10 rounded-2xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center font-black text-lg">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-5 h-5 text-[#CCFF00]">
                  <path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z" />
                  <line x1="6" y1="17" x2="18" y2="17" />
                </svg>
              </div>
              {selectedTrack === "kitchen" && (
                <span className="px-2.5 py-1 rounded-full bg-[#0A1068] text-[#CCFF00] text-[10px] font-black uppercase">
                  Selected
                </span>
              )}
            </div>
            <h3 className="font-black text-[#0A1068] text-base mb-1">
              For Gourmet Kitchen Partners
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Join our curated network of gourmet cloud kitchens. Gain access to high-intent customer demand, reliable order delivery, and dedicated brand placement.
            </p>
            <ul className="mt-3 space-y-1.5 text-xs font-bold text-[#0A1068]">
              <li className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Zero onboarding fees for verified kitchens</span>
              </li>
              <li className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>FSSAI hygiene audit support &amp; packaging supply</span>
              </li>
              <li className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Weekly direct settlement payouts</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => chooseTrack("kitchen")}
            className={`w-full min-h-[44px] rounded-2xl text-xs font-black transition-colors cursor-pointer ${
              selectedTrack === "kitchen"
                ? "bg-[#0A1068] text-[#CCFF00]"
                : "bg-white text-[#0A1068] border border-[#0A1068]/20 hover:bg-[#ECE4F9]"
            }`}
          >
            {selectedTrack === "kitchen"
              ? "Selected: Gourmet Kitchen Partner"
              : "Select Gourmet Kitchen Partner →"}
          </button>
        </div>

        <div
          className={`p-6 rounded-3xl border-2 transition-all flex flex-col justify-between gap-4 ${
            selectedTrack === "delivery"
              ? "bg-indigo-50 border-[#0A1068] shadow-md"
              : "bg-indigo-50/70 border-indigo-100"
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="w-10 h-10 rounded-2xl bg-[#0A1068] text-white flex items-center justify-center font-black text-lg">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-5 h-5 text-white">
                  <circle cx="5.5" cy="17.5" r="3.5" />
                  <circle cx="18.5" cy="17.5" r="3.5" />
                  <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h3" />
                </svg>
              </div>
              {selectedTrack === "delivery" && (
                <span className="px-2.5 py-1 rounded-full bg-[#0A1068] text-[#CCFF00] text-[10px] font-black uppercase">
                  Selected
                </span>
              )}
            </div>
            <h3 className="font-black text-[#0A1068] text-base mb-1">For Delivery Partners</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Deliver hot meals as a verified FASOO delivery professional. Pick orders freely, earn competitive payouts, and retain 100% of customer tips.
            </p>
            <ul className="mt-3 space-y-1.5 text-xs font-bold text-[#0A1068]">
              <li className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>100% direct tip retention (zero deductions)</span>
              </li>
              <li className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Pick open orders yourself &amp; flexible shifts</span>
              </li>
              <li className="flex items-center gap-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Free sanitized thermal food carrier &amp; uniform</span>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => chooseTrack("delivery")}
              className={`w-full min-h-[44px] rounded-2xl text-xs font-black transition-colors cursor-pointer ${
                selectedTrack === "delivery"
                  ? "bg-[#0A1068] text-[#CCFF00]"
                  : "bg-white text-[#0A1068] border border-[#0A1068]/20 hover:bg-[#ECE4F9]"
              }`}
            >
              {selectedTrack === "delivery"
                ? "Selected: Delivery Partner"
                : "Select Delivery Partner →"}
            </button>
            <Link
              href="/delivery"
              className="block text-center text-[11px] font-extrabold text-[#0A1068] hover:underline"
            >
              Already onboarded? Open Delivery Portal →
            </Link>
          </div>
        </div>
      </div>

      {/* Live Application & Confirmation Form */}
      <div
        ref={formRef}
        className="rounded-3xl bg-[#ECE4F9]/45 border border-[#0A1068]/15 p-5 sm:p-8 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="inline-block px-3 py-1 rounded-full bg-[#CCFF00] text-[#0A1068] text-[10px] font-black uppercase tracking-wider">
              {selectedTrack === "kitchen"
                ? "Gourmet Kitchen Application"
                : "Delivery Partner Application"}
            </span>
            <h2 className="text-xl font-black text-[#0A1068] mt-2">
              Apply as {selectedTrack === "kitchen" ? "Gourmet Kitchen Partner" : "Delivery Partner"}
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Submit your contact details to register your application and receive an instant confirmation reference.
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-bold text-red-800">
            {errorMsg}
          </div>
        )}

        {activeReceipt ? (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 space-y-2">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="text-sm font-black text-emerald-950">
                Application Submitted — {activeReceipt.referenceCode}
              </p>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase">
                {activeReceipt.roleLabel}
              </span>
            </div>
            <p className="text-xs text-emerald-900 leading-relaxed">
              Your {activeReceipt.roleLabel} application has already been submitted ({activeReceipt.referenceCode}). We will reach out to you shortly.
            </p>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-extrabold text-[#0A1068] mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className="w-full rounded-xl bg-white border border-[#0A1068]/20 px-3.5 py-2.5 text-sm font-semibold text-[#0A1068] focus:outline-none focus:border-[#0A1068]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-[#0A1068] mb-1">
              Email Address (For Confirmation) *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl bg-white border border-[#0A1068]/20 px-3.5 py-2.5 text-sm font-semibold text-[#0A1068] focus:outline-none focus:border-[#0A1068]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-[#0A1068] mb-1">
              Mobile Number *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98200 12345"
              className="w-full rounded-xl bg-white border border-[#0A1068]/20 px-3.5 py-2.5 text-sm font-semibold text-[#0A1068] focus:outline-none focus:border-[#0A1068]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-[#0A1068] mb-1">
              City / Operating Area
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Mumbai"
              className="w-full rounded-xl bg-white border border-[#0A1068]/20 px-3.5 py-2.5 text-sm font-semibold text-[#0A1068] focus:outline-none focus:border-[#0A1068]"
            />
          </div>

          {selectedTrack === "kitchen" ? (
            <>
              <div>
                <label className="block text-[11px] font-extrabold text-[#0A1068] mb-1">
                  Gourmet Kitchen / Brand Name *
                </label>
                <input
                  type="text"
                  required
                  value={kitchenName}
                  onChange={(e) => setKitchenName(e.target.value)}
                  placeholder="e.g. Bandra Artisanal Kitchen"
                  className="w-full rounded-xl bg-white border border-[#0A1068]/20 px-3.5 py-2.5 text-sm font-semibold text-[#0A1068] focus:outline-none focus:border-[#0A1068]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-[#0A1068] mb-1">
                  FSSAI License Number
                </label>
                <input
                  type="text"
                  value={fssaiNumber}
                  onChange={(e) => setFssaiNumber(e.target.value)}
                  placeholder="Optional 14-digit FSSAI ID"
                  className="w-full rounded-xl bg-white border border-[#0A1068]/20 px-3.5 py-2.5 text-sm font-semibold text-[#0A1068] focus:outline-none focus:border-[#0A1068]"
                />
              </div>
            </>
          ) : (
            <>
              <div>
                <label
                  htmlFor="partner-vehicle-type"
                  className="block text-[11px] font-extrabold text-[#0A1068] mb-1"
                >
                  Two-Wheeler Vehicle Type *
                </label>
                <select
                  id="partner-vehicle-type"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="w-full rounded-xl bg-white border border-[#0A1068]/20 px-3.5 py-2.5 text-sm font-semibold text-[#0A1068] focus:outline-none focus:border-[#0A1068] cursor-pointer"
                >
                  {TWO_WHEELER_VEHICLES.map((veh) => (
                    <option key={veh.value} value={veh.value}>
                      {veh.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="partner-vehicle-reg"
                  className="block text-[11px] font-extrabold text-[#0A1068] mb-1"
                >
                  Vehicle Registration Number{" "}
                  {TWO_WHEELER_VEHICLES.find((v) => v.value === vehicleType)?.requiresPlate
                    ? "*"
                    : "(Optional for Bicycles)"}
                </label>
                <input
                  id="partner-vehicle-reg"
                  type="text"
                  maxLength={13}
                  required={Boolean(
                    TWO_WHEELER_VEHICLES.find((v) => v.value === vehicleType)?.requiresPlate
                  )}
                  value={vehicleRegistration}
                  onChange={(e) =>
                    setVehicleRegistration(formatIndianVehiclePlate(e.target.value))
                  }
                  placeholder="MH-02-AB-1234"
                  className="w-full rounded-xl bg-white border border-[#0A1068]/20 px-3.5 py-2.5 text-sm font-mono font-bold tracking-wider uppercase text-[#0A1068] focus:outline-none focus:border-[#0A1068]"
                />
                <p className="mt-1 text-[10px] font-semibold text-slate-500">
                  Format: XX-00-XX-0000 (State letters, 2-digit RTO code, series letters, 4 digits)
                </p>
              </div>
            </>
          )}

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-extrabold text-[#0A1068] mb-1">
              Additional Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Preferred shift hours, cuisine specialty, or questions..."
              className="w-full rounded-xl bg-white border border-[#0A1068]/20 px-3.5 py-2.5 text-sm font-semibold text-[#0A1068] focus:outline-none focus:border-[#0A1068]"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] rounded-2xl bg-[#0A1068] text-[#CCFF00] text-sm font-black hover:bg-[#0d1582] transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? "Submitting Application..."
                : `Submit ${
                    selectedTrack === "kitchen"
                      ? "Gourmet Kitchen Partner"
                      : "Delivery Partner"
                  } Application`}
            </button>
          </div>
        </form>
        )}
      </div>
    </div>
  );
}
