"use client";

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
        width: 260,
        margin: 2,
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

  // Simulate or process UPI Payment Success
  const handleSimulatePayment = async (methodLabel = "UPI Instant Transfer") => {
    setVerifying(true);
    // Simulate real bank network latency
    setTimeout(async () => {
      setVerifying(false);
      setVerifiedSuccess(true);
      setTimeout(async () => {
        const dummyPaymentId = `pay_upi_${Date.now()}`;
        await onSuccess({
          paymentGateway: "razorpay",
          paymentStatus: "captured",
          razorpayOrderId: `order_trial_${Date.now()}`,
          razorpayPaymentId: dummyPaymentId,
          razorpaySignature: "sig_trial_verified_hmac256",
          paymentMethodName: methodLabel,
        });
      }, 900);
    }, 1400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
      <div className="bg-white rounded-[32px] max-w-md w-full shadow-2xl border border-purple-100 overflow-hidden text-[#0A1068] relative animate-pop">
        {/* Header */}
        <div className="bg-[#0A1068] text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#CCFF00] text-[#0A1068] font-black flex items-center justify-center text-sm shadow-xs">
              ₹
            </div>
            <div>
              <h3 className="font-black text-sm tracking-tight text-white">
                {mode === "upi_qr" ? "Scan & Pay with UPI" : "Razorpay Test Gateway"}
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
            ✕
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 text-center space-y-4">
          {verifying ? (
            <div className="py-12 space-y-4 animate-fade-in">
              <div className="w-16 h-16 border-4 border-indigo-200 border-t-[#0A1068] rounded-full animate-spin mx-auto" />
              <div>
                <h4 className="font-black text-base text-[#0A1068]">Verifying Payment...</h4>
                <p className="text-xs font-semibold text-slate-500 mt-1">
                  Connecting with NPCI &amp; Banking Network
                </p>
              </div>
            </div>
          ) : verifiedSuccess ? (
            <div className="py-10 space-y-4 animate-fade-in">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-8 h-8">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div>
                <h4 className="font-black text-lg text-emerald-700">Payment Received!</h4>
                <p className="text-xs font-bold text-slate-500 mt-1">
                  ₹{amount.toFixed(2)} confirmed • Redirecting to order...
                </p>
              </div>
            </div>
          ) : mode === "upi_qr" ? (
            <>
              {/* Amount Pill */}
              <div className="inline-flex items-center gap-2 bg-purple-50 border border-purple-200 px-4 py-1.5 rounded-full">
                <span className="text-xs font-bold text-slate-600">Exact Payable Amount:</span>
                <span className="text-sm font-black text-[#0A1068]">₹{amount.toFixed(2)}</span>
              </div>

              {/* Dynamic QR Code Frame */}
              <div className="relative mx-auto w-56 h-56 bg-white p-3 rounded-2xl border-2 border-[#0A1068] shadow-md flex items-center justify-center">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt={`UPI QR Code for ${amount}`}
                    className="w-full h-full object-contain rounded-lg"
                  />
                ) : (
                  <div className="w-8 h-8 border-2 border-indigo-200 border-t-[#0A1068] rounded-full animate-spin" />
                )}
                {/* Center Logo watermark */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-[#0A1068] text-[#CCFF00] font-black text-xs flex items-center justify-center shadow-md border-2 border-white pointer-events-none">
                  F
                </div>
              </div>

              {/* Timer & Security notice */}
              <div className="flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Expires in <strong className="font-mono text-[#0A1068]">{formatTimer(countdown)}</strong></span>
              </div>

              {/* Merchant UPI ID Copy Pill */}
              <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs">
                <div className="text-left">
                  <span className="text-[10px] font-bold text-slate-400 block uppercase">Vendor UPI ID</span>
                  <span className="font-mono font-black text-[#0A1068]">{merchantUpiId}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="bg-white hover:bg-slate-100 text-[#0A1068] font-bold text-[11px] px-3 py-1 rounded-lg border border-slate-300 transition-all cursor-pointer shadow-2xs"
                >
                  {copiedUpi ? "Copied ✓" : "Copy"}
                </button>
              </div>

              {/* One-Tap App Buttons (Mobile & Desktop) */}
              <div>
                <p className="text-[11px] font-bold text-slate-500 mb-2">Or open directly in UPI app:</p>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { name: "GPay", color: "bg-blue-50 text-blue-700 border-blue-200", scheme: `gpay://upi/pay?pa=${merchantUpiId}&pn=${encodeURIComponent(merchantName)}&am=${amount.toFixed(2)}&cu=INR` },
                    { name: "PhonePe", color: "bg-purple-50 text-purple-700 border-purple-200", scheme: `phonepe://pay?pa=${merchantUpiId}&pn=${encodeURIComponent(merchantName)}&am=${amount.toFixed(2)}&cu=INR` },
                    { name: "Paytm", color: "bg-sky-50 text-sky-700 border-sky-200", scheme: `paytmmp://pay?pa=${merchantUpiId}&pn=${encodeURIComponent(merchantName)}&am=${amount.toFixed(2)}&cu=INR` },
                    { name: "BHIM", color: "bg-emerald-50 text-emerald-700 border-emerald-200", scheme: `bhim://pay?pa=${merchantUpiId}&pn=${encodeURIComponent(merchantName)}&am=${amount.toFixed(2)}&cu=INR` },
                  ].map((app) => (
                    <a
                      key={app.name}
                      href={app.scheme}
                      onClick={() => handleSimulatePayment(`UPI (${app.name})`)}
                      className={`py-2 px-1 text-center font-black text-xs rounded-xl border transition-all cursor-pointer hover:shadow-xs active:scale-95 ${app.color}`}
                    >
                      {app.name}
                    </a>
                  ))}
                </div>
              </div>

              {/* Trial Sandbox Instant Verification Trigger */}
              <div className="pt-2 border-t border-purple-100 space-y-2">
                <button
                  type="button"
                  onClick={() => handleSimulatePayment("UPI Dynamic QR")}
                  className="w-full bg-[#CCFF00] hover:bg-[#b8e600] text-[#0A1068] font-black text-xs py-3 rounded-xl shadow-md transition-all cursor-pointer active:scale-95 border border-[#0A1068]/20 flex items-center justify-center gap-1.5"
                >
                  <span>⚡ Simulate Successful Payment (Trial Mode)</span>
                </button>
                <p className="text-[10px] font-semibold text-slate-400">
                  Instant trial verification without deducting real funds
                </p>
              </div>
            </>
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

              {/* NetBanking Test Selector */}
              <div>
                <label className="block text-xs font-black text-[#0A1068] mb-1 uppercase">Or select test bank</label>
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs font-bold text-[#0A1068] outline-none"
                >
                  <option>HDFC Bank</option>
                  <option>ICICI Bank</option>
                  <option>State Bank of India (SBI)</option>
                  <option>Axis Bank</option>
                  <option>Kotak Mahindra Bank</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => handleSimulatePayment(`Razorpay Card / ${selectedBank}`)}
                className="w-full bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-sm py-3.5 rounded-2xl shadow-xl transition-all cursor-pointer active:scale-95 flex items-center justify-center gap-2"
              >
                <span>Pay ₹{amount.toFixed(2)} (Test Sandbox)</span>
                <span>→</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
