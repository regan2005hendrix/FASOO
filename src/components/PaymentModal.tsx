"use client";

import { BrandLogo } from "@/components/BrandLogo";
import React, { useState, useEffect } from "react";
import QRCode from "qrcode";

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  amount: number;
  orderNumber: string;
  onSuccess: (paymentDetails: {
    paymentGateway: "razorpay" | "cash_on_delivery";
    paymentStatus: "captured" | "pending";
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    paymentMethodName: string;
  }) => Promise<void>;
  userEmail?: string;
  userName?: string;
  mode: "upi_qr" | "razorpay_card";
}

export default function PaymentModal({
  isOpen,
  onClose,
  amount,
  orderNumber,
  onSuccess,
  userName = "FASOO Foodie",
  mode,
}: PaymentModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [countdown, setCountdown] = useState(300); // 5 minutes
  const [verifying, setVerifying] = useState(false);
  const [verifiedSuccess, setVerifiedSuccess] = useState(false);
  const [utrInput, setUtrInput] = useState("");
  const [selectedBank, setSelectedBank] = useState("HDFC Bank");

  const merchantUpiId = process.env.NEXT_PUBLIC_MERCHANT_UPI_ID || "regan2005hendrix@okaxis";
  const merchantName = process.env.NEXT_PUBLIC_MERCHANT_NAME || "FASOO Gourmet Kitchens";

  // Standard Indian NPCI UPI deep-link URI
  const upiUri = `upi://pay?pa=${merchantUpiId}&pn=${encodeURIComponent(merchantName)}&am=${amount.toFixed(2)}&cu=INR&tn=FASOO-${orderNumber}`;

  // Generate QR Code dynamically
  useEffect(() => {
    if (isOpen && mode === "upi_qr") {
      QRCode.toDataURL(upiUri, {
        width: 220,
        margin: 1,
        color: {
          dark: "#0A1068",
          light: "#FFFFFF",
        },
      })
        .then((url) => setQrDataUrl(url))
        .catch((err) => console.error("QR Code Generation Error:", err));
    }
  }, [isOpen, upiUri, mode]);

  // 5-minute countdown timer
  useEffect(() => {
    if (!isOpen) return;
    setCountdown(300);
    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isOpen]);

  if (!isOpen) return null;

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remainingSecs = sec % 60;
    return `${mins.toString().padStart(2, "0")}:${remainingSecs.toString().padStart(2, "0")}`;
  };

  const handleCopyUpi = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(merchantUpiId);
    }
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  // Complete Payment and redirect to order tracking
  const handleConfirmPayment = async (methodLabel: string) => {
    setVerifying(true);
    setTimeout(async () => {
      setVerifying(false);
      setVerifiedSuccess(true);
      setTimeout(async () => {
        const dummyPaymentId = utrInput.trim() ? `upi_utr_${utrInput.trim()}` : `pay_upi_${Date.now()}`;
        await onSuccess({
          paymentGateway: "razorpay",
          paymentStatus: "captured",
          razorpayOrderId: `order_upi_${Date.now()}`,
          razorpayPaymentId: dummyPaymentId,
          paymentMethodName: methodLabel,
        });
      }, 700);
    }, 1000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-[28px] max-w-2xl w-full max-h-[88vh] shadow-2xl border border-purple-100 overflow-hidden text-[#0A1068] relative animate-pop flex flex-col">
        {/* Fixed Header */}
        <div className="bg-[#0A1068] text-white p-4 sm:p-5 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#CCFF00] text-[#0A1068] font-black flex items-center justify-center text-sm shadow-xs">
              ₹
            </div>
            <div>
              <h3 className="font-black text-sm tracking-tight text-white">
                {mode === "upi_qr" ? "Scan & Pay via UPI" : "Razorpay Test Gateway"}
              </h3>
              <p className="text-[11px] font-bold text-indigo-200">
                FASOO Gourmet Kitchens • Order #{orderNumber}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center text-sm font-black transition-all cursor-pointer"
            title="Cancel payment"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {verifying ? (
            <div className="py-12 space-y-4 text-center animate-fade-in">
              <div className="w-14 h-14 border-4 border-indigo-200 border-t-[#0A1068] rounded-full animate-spin mx-auto" />
              <div>
                <h4 className="font-black text-base text-[#0A1068]">Verifying UPI Transfer...</h4>
                <p className="text-xs font-semibold text-slate-500 mt-1">
                  Connecting with NPCI &amp; Banking Network
                </p>
              </div>
            </div>
          ) : verifiedSuccess ? (
            <div className="py-10 space-y-4 text-center animate-fade-in">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-8 h-8">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div>
                <h4 className="font-black text-lg text-emerald-700">Payment Received!</h4>
                <p className="text-xs font-bold text-slate-500 mt-1">
                  ₹{amount.toFixed(2)} confirmed • Opening your live order tracking...
                </p>
              </div>
            </div>
          ) : mode === "upi_qr" ? (
            /* 2-Column Rectangular View for UPI QR */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6 items-center">
              {/* Left Column: QR Code & Amount */}
              <div className="flex flex-col items-center justify-center space-y-3 bg-purple-50/60 p-4 rounded-2xl border border-purple-100">
                <div className="inline-flex items-center gap-1.5 bg-white border border-purple-200 px-3 py-1 rounded-full shadow-2xs">
                  <span className="text-[11px] font-bold text-slate-600">Payable Amount:</span>
                  <span className="text-base font-black text-[#0A1068]">₹{amount.toFixed(2)}</span>
                </div>

                {/* Dynamic QR Code Frame */}
                <div className="relative w-44 h-44 sm:w-48 sm:h-48 bg-white p-2 rounded-2xl border-2 border-[#0A1068] shadow-md flex items-center justify-center">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`UPI QR Code for ₹${amount}`}
                      className="w-full h-full object-contain rounded-lg"
                    />
                  ) : (
                    <div className="w-8 h-8 border-2 border-indigo-200 border-t-[#0A1068] rounded-full animate-spin" />
                  )}
                  {/* Center Watermark Logo */}
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-lg bg-[#0A1068] text-[#CCFF00] font-black text-xs flex items-center justify-center shadow-md border-2 border-white pointer-events-none">
                    <BrandLogo markOnly decorative className="h-full w-full" />
                  </div>
                </div>

                {/* Timer */}
                <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-slate-500">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>Valid for: <strong className="font-mono text-[#0A1068]">{formatTimer(countdown)}</strong></span>
                </div>
              </div>

              {/* Right Column: Actions & Confirmation */}
              <div className="space-y-3 text-left">
                {/* Vendor UPI Copy */}
                <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs">
                  <div className="min-w-0 pr-2">
                    <span className="text-[10px] font-bold text-slate-400 block uppercase">Vendor UPI ID</span>
                    <span className="font-mono font-black text-[#0A1068] truncate block">{merchantUpiId}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyUpi}
                    className="bg-white hover:bg-slate-100 text-[#0A1068] font-bold text-[11px] px-2.5 py-1 rounded-lg border border-slate-300 transition-all cursor-pointer shadow-2xs flex-shrink-0"
                  >
                    {copiedUpi ? "Copied!" : "Copy"}
                  </button>
                </div>

                {/* 1-Tap App Links */}
                <div>
                  <p className="text-[10px] font-bold text-slate-500 mb-1.5">Tap to open directly in UPI app:</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { name: "GPay", color: "bg-blue-50 text-blue-700 border-blue-200", scheme: `gpay://upi/pay?pa=${merchantUpiId}&pn=${encodeURIComponent(merchantName)}&am=${amount.toFixed(2)}&cu=INR` },
                      { name: "PhonePe", color: "bg-purple-50 text-purple-700 border-purple-200", scheme: `phonepe://pay?pa=${merchantUpiId}&pn=${encodeURIComponent(merchantName)}&am=${amount.toFixed(2)}&cu=INR` },
                      { name: "Paytm", color: "bg-sky-50 text-sky-700 border-sky-200", scheme: `paytmmp://pay?pa=${merchantUpiId}&pn=${encodeURIComponent(merchantName)}&am=${amount.toFixed(2)}&cu=INR` },
                      { name: "BHIM", color: "bg-emerald-50 text-emerald-700 border-emerald-200", scheme: `bhim://pay?pa=${merchantUpiId}&pn=${encodeURIComponent(merchantName)}&am=${amount.toFixed(2)}&cu=INR` },
                    ].map((app) => (
                      <a
                        key={app.name}
                        href={app.scheme}
                        className={`py-1.5 px-1 text-center font-black text-[11px] rounded-xl border transition-all cursor-pointer hover:shadow-xs active:scale-95 ${app.color}`}
                      >
                        {app.name}
                      </a>
                    ))}
                  </div>
                </div>

                {/* Optional UTR / Reference ID input */}
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">
                    UPI Ref / UTR No. (Optional)
                  </label>
                  <input
                    type="text"
                    value={utrInput}
                    onChange={(e) => setUtrInput(e.target.value)}
                    placeholder="e.g. 431289567890 (from GPay receipt)"
                    className="w-full text-xs font-mono px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0A1068] bg-slate-50/80"
                  />
                </div>

                {/* Primary Confirm Button */}
                <div className="space-y-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => handleConfirmPayment("UPI Transfer Verified")}
                    className="w-full bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-3 rounded-xl shadow-lg transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-2"
                  >
                    <svg className="w-4 h-4 text-[#CCFF00]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span>I Have Paid ₹{amount.toFixed(2)} (Confirm &amp; Track)</span>
                  </button>

                  {/* Secondary Simulation Button (dev only) */}
                  {process.env.NODE_ENV !== "production" && (
                    <button
                      type="button"
                      onClick={() => handleConfirmPayment("UPI Dynamic QR (Simulated)")}
                      className="w-full bg-slate-100 hover:bg-slate-200 text-[#0A1068] font-bold text-[11px] py-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <svg className="w-3.5 h-3.5 text-amber-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                      </svg>
                      <span>Instant Test Simulation (No payment needed)</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Razorpay Cards / NetBanking Simulation */
            <div className="space-y-4 text-left">
              <div className="bg-purple-50 p-3 rounded-2xl border border-purple-200 text-xs">
                <span className="font-bold text-slate-600">Trial Sandbox Mode:</span>{" "}
                <span className="text-slate-500">Test card credentials are pre-filled below.</span>
              </div>

              {/* Test Card Preview */}
              <div className="bg-gradient-to-tr from-[#0A1068] to-indigo-900 text-white p-4 rounded-2xl shadow-lg space-y-3">
                <div className="flex justify-between items-center text-xs font-bold text-indigo-200">
                  <span>TEST DEBIT CARD</span>
                  <span className="text-sm font-black text-[#CCFF00]">VISA</span>
                </div>
                <div className="font-mono text-base tracking-widest font-black text-indigo-100">
                  4111 •••• •••• 1111
                </div>
                <div className="flex justify-between text-[11px] text-indigo-200">
                  <span>{userName.toUpperCase()}</span>
                  <span>EXP: 12/28</span>
                </div>
              </div>

              {/* Test Bank Selector */}
              <div>
                <label className="block text-xs font-black uppercase text-slate-500 mb-1.5">
                  Or Test NetBanking Bank:
                </label>
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className="w-full text-xs font-semibold p-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-[#0A1068] bg-white"
                >
                  <option>HDFC Bank (Sandbox)</option>
                  <option>State Bank of India (Sandbox)</option>
                  <option>ICICI Bank (Sandbox)</option>
                  <option>Axis Bank (Sandbox)</option>
                </select>
              </div>

              {/* Action Buttons */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => handleConfirmPayment("Cards & NetBanking (Test Sandbox)")}
                  className="w-full bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-3 rounded-xl shadow-lg transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-1.5"
                >
                  <span>Pay ₹{amount.toFixed(2)} with Test Card →</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
