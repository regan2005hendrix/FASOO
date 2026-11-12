"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";

type PartnerTrack = "kitchen" | "delivery";

interface ApplicationReceipt {
  referenceCode: string;
  roleLabel: string;
  applicantEmail: string;
  emailSent: boolean;
  mailtoUrl: string;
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
  const [receipt, setReceipt] = useState<ApplicationReceipt | null>(null);
  const formRef = useRef<HTMLDivElement | null>(null);

  const chooseTrack = (track: PartnerTrack) => {
    setSelectedTrack(track);
    setReceipt(null);
    setErrorMsg("");
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setErrorMsg("");
    setReceipt(null);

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
      if (!res.ok || !json.success) {
        setErrorMsg(json.error || "Could not submit your application. Please check your entries.");
      } else {
        setReceipt({
          referenceCode: json.referenceCode,
          roleLabel: json.roleLabel,
          applicantEmail: email,
          emailSent: Boolean(json.emailSent),
          mailtoUrl: json.mailtoUrl,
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
                🍳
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
                <span>✓</span> Zero onboarding fees for verified kitchens
              </li>
              <li className="flex items-center gap-2">
                <span>✓</span> FSSAI hygiene audit support &amp; packaging supply
              </li>
              <li className="flex items-center gap-2">
                <span>✓</span> Weekly direct settlement payouts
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
                🛵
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
                <span>✓</span> 100% direct tip retention (zero deductions)
              </li>
              <li className="flex items-center gap-2">
                <span>✓</span> Pick open orders yourself &amp; flexible shifts
              </li>
              <li className="flex items-center gap-2">
                <span>✓</span> Free sanitized thermal food carrier &amp; uniform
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

        {receipt && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <p className="text-sm font-black text-emerald-950">
                Application Submitted — {receipt.referenceCode}
              </p>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase">
                {receipt.roleLabel}
              </span>
            </div>
            <p className="text-xs text-emerald-900 leading-relaxed">
              {receipt.emailSent
                ? `A confirmation email has been sent to ${receipt.applicantEmail} and the FASOO Partner Desk.`
                : `Your ${receipt.roleLabel} application is saved cleanly under reference ${receipt.referenceCode}. Automated confirmation email is awaiting RESEND_API_KEY configuration—you can also send your email confirmation directly right now:`}
            </p>
            {!receipt.emailSent && (
              <a
                href={receipt.mailtoUrl}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0A1068] text-[#CCFF00] text-xs font-black hover:bg-[#0d1582] transition-colors"
              >
                Open Email Confirmation Draft →
              </a>
            )}
          </div>
        )}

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
                <label className="block text-[11px] font-extrabold text-[#0A1068] mb-1">
                  Vehicle Type
                </label>
                <input
                  type="text"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  placeholder="Electric Scooter / Motorcycle"
                  className="w-full rounded-xl bg-white border border-[#0A1068]/20 px-3.5 py-2.5 text-sm font-semibold text-[#0A1068] focus:outline-none focus:border-[#0A1068]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-extrabold text-[#0A1068] mb-1">
                  Vehicle Registration Number
                </label>
                <input
                  type="text"
                  value={vehicleRegistration}
                  onChange={(e) => setVehicleRegistration(e.target.value)}
                  placeholder="e.g. MH-02-AB-1234"
                  className="w-full rounded-xl bg-white border border-[#0A1068]/20 px-3.5 py-2.5 text-sm font-semibold text-[#0A1068] focus:outline-none focus:border-[#0A1068]"
                />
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
      </div>
    </div>
  );
}
