"use client";

import React, { useState, useEffect } from "react";
import { useAuth, AuthModalView } from "@/context/AuthContext";

function IconClose({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function IconMail({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function IconLock({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function IconUser({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function IconPhone({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function IconEye({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function IconEyeOff({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

function IconCheckCircle({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  );
}

function IconAlertTriangle({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

function IconGoogle({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className}>
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

function IconShieldCheck({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <polyline points="9 12 11 14 15 10" />
    </svg>
  );
}

export function AuthModal() {
  const {
    isAuthModalOpen,
    authModalView,
    authPromptMessage,
    closeAuthModal,
    openAuthModal,
    signIn,
    signInWithGoogle,
    signInWithPhoneOtp,
    verifyPhoneOtp,
    signUp,
    resetPassword,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<AuthModalView>("signin");
  const [authMethod, setAuthMethod] = useState<"email" | "phone">("email");

  // Email form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Phone OTP state
  const [otpPhone, setOtpPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpStep, setOtpStep] = useState<"enter_phone" | "enter_otp">("enter_phone");
  const [resendCooldown, setResendCooldown] = useState(0);

  // General state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState("");

  useEffect(() => {
    if (authModalView) {
      setActiveTab(authModalView);
      if (authModalView === "phone_otp") {
        setAuthMethod("phone");
      }
      setErrorMessage(null);
      setSuccessMessage(null);
    }
  }, [authModalView]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (resendCooldown > 0) {
      timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isAuthModalOpen) {
        closeAuthModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isAuthModalOpen, closeAuthModal]);

  if (!isAuthModalOpen) return null;

  // Handle Google OAuth
  const handleGoogleSignIn = async () => {
    setIsGoogleSubmitting(true);
    setErrorMessage(null);
    const { error } = await signInWithGoogle();
    setIsGoogleSubmitting(false);
    if (error) {
      setErrorMessage(error);
    }
  };

  // Handle Phone OTP Request
  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = otpPhone.replace(/\D/g, "");
    if (clean.length < 10) {
      setErrorMessage("Please enter a valid 10-digit mobile number.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const { error, message } = await signInWithPhoneOtp(otpPhone);
    setIsSubmitting(false);

    if (error) {
      setErrorMessage(error);
    } else {
      setOtpStep("enter_otp");
      setResendCooldown(45);
      if (message) {
        setSuccessMessage(message);
      }
    }
  };

  // Handle Phone OTP Verification
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode || otpCode.trim().length < 6) {
      setErrorMessage("Please enter the complete 6-digit verification code.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const { error } = await verifyPhoneOtp(otpPhone, otpCode);
    setIsSubmitting(false);

    if (error) {
      setErrorMessage(error);
    } else {
      setOtpPhone("");
      setOtpCode("");
      setOtpStep("enter_phone");
    }
  };

  // Handle Email Sign In
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setErrorMessage("Please enter both email and password.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const { error } = await signIn(email, password);

    setIsSubmitting(false);
    if (error) {
      setErrorMessage(error);
    } else {
      setEmail("");
      setPassword("");
    }
  };

  // Handle Email Sign Up
  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setErrorMessage("Please enter your full name.");
      return;
    }
    if (!email.trim()) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const { error, needsEmailVerification } = await signUp({
      email,
      password,
      fullName,
      phone,
    });

    setIsSubmitting(false);

    if (error) {
      setErrorMessage(error);
    } else if (needsEmailVerification) {
      setRegisteredEmail(email);
      setActiveTab("verify_notice");
    } else {
      setEmail("");
      setPassword("");
      setFullName("");
      setPhone("");
    }
  };

  // Handle Forgot Password
  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMessage("Please enter your registered email address.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    const { error } = await resetPassword(email);
    setIsSubmitting(false);

    if (error) {
      setErrorMessage(error);
    } else {
      setSuccessMessage(`Password recovery link has been sent to ${email}. Please check your inbox.`);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeAuthModal();
      }}
    >
      <div className="bg-white rounded-[32px] w-full max-w-md overflow-hidden shadow-2xl border border-purple-100 animate-scale-up text-[#0A1068] relative max-h-[92vh] flex flex-col">
        {/* Header Ribbon */}
        <div className="p-6 bg-gradient-to-r from-[#070CA6] to-[#0A1068] text-white relative flex-shrink-0">
          <button
            type="button"
            aria-label="Close modal"
            onClick={closeAuthModal}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition-colors"
          >
            <IconClose className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#CCFF00] text-[#0A1068] font-black text-xl flex items-center justify-center shadow-lg">
              F
            </div>
            <div>
              <h2 className="text-xl font-black tracking-tight text-white">
                {activeTab === "signin"
                  ? "Welcome to FASOO"
                  : activeTab === "signup"
                  ? "Create FASOO Account"
                  : activeTab === "forgot"
                  ? "Password Recovery"
                  : activeTab === "phone_otp"
                  ? "Phone Verification"
                  : "Verify Your Account"}
              </h2>
              <p className="text-xs text-indigo-200 font-semibold mt-0.5">
                {activeTab === "signin"
                  ? "Sign in to order your favorite gourmet meals"
                  : activeTab === "signup"
                  ? "Unlock exclusive coupons & fast delivery"
                  : activeTab === "forgot"
                  ? "Enter your email to receive a reset link"
                  : activeTab === "phone_otp"
                  ? "Instant sign-in with 6-digit SMS OTP"
                  : "One final step to get started"}
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          {/* Notice or Order Checkout Prompt Banner */}
          {authPromptMessage && (
            <div className={`p-3.5 rounded-2xl flex items-start gap-3 shadow-xs border ${
              authPromptMessage.toLowerCase().includes("error") || authPromptMessage.toLowerCase().includes("failed") || authPromptMessage.toLowerCase().includes("state")
                ? "bg-rose-50 border-rose-200/80 text-rose-900"
                : "bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200/80 text-amber-950"
            }`}>
              <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                authPromptMessage.toLowerCase().includes("error") || authPromptMessage.toLowerCase().includes("failed") || authPromptMessage.toLowerCase().includes("state")
                  ? "bg-rose-600 text-white"
                  : "bg-amber-500 text-white"
              }`}>
                {authPromptMessage.toLowerCase().includes("error") || authPromptMessage.toLowerCase().includes("failed") || authPromptMessage.toLowerCase().includes("state") ? (
                  <IconAlertTriangle className="w-4 h-4" />
                ) : (
                  <IconLock className="w-4 h-4" />
                )}
              </div>
              <div>
                <h4 className="text-xs font-black uppercase tracking-wide">
                  {authPromptMessage.toLowerCase().includes("error") || authPromptMessage.toLowerCase().includes("failed") || authPromptMessage.toLowerCase().includes("state")
                    ? "Authentication Notice"
                    : "Sign In Required to Order"}
                </h4>
                <p className="text-[11px] font-semibold leading-snug mt-0.5">
                  {authPromptMessage}
                </p>
              </div>
            </div>
          )}

          {/* Feedback Messages */}
          {errorMessage && (
            <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-start gap-2.5 animate-shake">
              <IconAlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
              <span className="flex-1 leading-snug">{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-start gap-2.5">
              <IconCheckCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-600" />
              <span className="flex-1 leading-snug">{successMessage}</span>
            </div>
          )}

          {/* Tabs for Sign In / Sign Up */}
          {(activeTab === "signin" || activeTab === "signup") && (
            <>
              {/* Google One-Click OAuth Button */}
              <button
                type="button"
                disabled={isGoogleSubmitting}
                onClick={handleGoogleSignIn}
                className="w-full py-3 px-4 rounded-2xl border-2 border-slate-200 hover:border-slate-300 hover:bg-slate-50 font-black text-xs sm:text-sm text-slate-700 flex items-center justify-center gap-3 transition-all cursor-pointer shadow-xs active:scale-[0.98] disabled:opacity-60"
              >
                {isGoogleSubmitting ? (
                  <div className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <IconGoogle className="w-5 h-5 flex-shrink-0" />
                )}
                <span>Continue with Google</span>
              </button>

              <div className="flex items-center gap-3 my-2">
                <div className="flex-1 h-px bg-slate-200" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">or</span>
                <div className="flex-1 h-px bg-slate-200" />
              </div>

              {/* Method Switch: Email & Password vs Phone OTP */}
              <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-2xl gap-1 text-xs font-black">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod("email");
                    setErrorMessage(null);
                  }}
                  className={`py-2 rounded-xl transition-all cursor-pointer ${
                    authMethod === "email"
                      ? "bg-white text-[#0A1068] shadow-sm"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  Email &amp; Password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMethod("phone");
                    setErrorMessage(null);
                  }}
                  className={`py-2 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    authMethod === "phone"
                      ? "bg-white text-[#0A1068] shadow-sm"
                      : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <IconPhone className="w-3.5 h-3.5" />
                  <span>Phone OTP</span>
                </button>
              </div>
            </>
          )}

          {/* ================================================================= */}
          {/* VIEW 1: PHONE OTP FLOW                                             */}
          {/* ================================================================= */}
          {authMethod === "phone" && (activeTab === "signin" || activeTab === "signup" || activeTab === "phone_otp") && (
            <div className="space-y-4 pt-1">
              {otpStep === "enter_phone" ? (
                <form onSubmit={handleSendPhoneOtp} className="space-y-4">
                  <div>
                    <label className="block text-xs font-black text-[#0A1068] mb-1.5 uppercase tracking-wide">
                      Mobile Number
                    </label>
                    <div className="flex items-center rounded-2xl border border-slate-200 bg-slate-50 focus-within:border-[#0A1068] focus-within:bg-white transition-all overflow-hidden">
                      <div className="px-3.5 py-3 bg-slate-100 border-r border-slate-200 text-xs font-black text-slate-600 flex items-center gap-1">
                        <span>🇮🇳</span>
                        <span>+91</span>
                      </div>
                      <input
                        type="tel"
                        maxLength={10}
                        required
                        value={otpPhone}
                        onChange={(e) => setOtpPhone(e.target.value.replace(/\D/g, ""))}
                        placeholder="Enter 10-digit mobile number"
                        className="w-full px-3.5 py-3 text-xs sm:text-sm font-bold text-[#0A1068] outline-none bg-transparent"
                      />
                    </div>
                    <p className="text-[11px] text-slate-400 font-semibold mt-1.5">
                      We will send a 6-digit verification code via SMS to this number.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || otpPhone.length < 10}
                    className="w-full bg-[#0A1068] hover:bg-[#060B68] text-[#CCFF00] font-black text-xs sm:text-sm py-3.5 rounded-2xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <div className="w-4 h-4 border-2 border-[#CCFF00] border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Get Verification Code</span>
                        <span>→</span>
                      </>
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="p-3 bg-purple-50 rounded-2xl border border-purple-100 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-slate-500">Code sent to: </span>
                      <span className="font-black text-[#0A1068]">+91 {otpPhone}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOtpStep("enter_phone");
                        setOtpCode("");
                        setErrorMessage(null);
                      }}
                      className="text-[11px] font-black text-indigo-700 hover:underline cursor-pointer"
                    >
                      Change
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-[#0A1068] mb-1.5 uppercase tracking-wide">
                      Enter 6-Digit OTP
                    </label>
                    <input
                      type="text"
                      maxLength={6}
                      required
                      autoFocus
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                      placeholder="• • • • • •"
                      className="w-full text-center tracking-[0.5em] font-mono text-lg font-black text-[#0A1068] py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:border-[#0A1068] focus:bg-white outline-none transition-all"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting || otpCode.length < 6}
                    className="w-full bg-[#0A1068] hover:bg-[#060B68] text-[#CCFF00] font-black text-xs sm:text-sm py-3.5 rounded-2xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <div className="w-4 h-4 border-2 border-[#CCFF00] border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <span>Verify &amp; Sign In</span>
                        <span>✓</span>
                      </>
                    )}
                  </button>

                  <div className="text-center text-xs font-bold text-slate-500">
                    {resendCooldown > 0 ? (
                      <span>Resend code in {resendCooldown}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSendPhoneOtp}
                        className="text-indigo-700 hover:underline cursor-pointer"
                      >
                        Resend Code
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          )}

          {/* ================================================================= */}
          {/* VIEW 2: EMAIL SIGN IN                                             */}
          {/* ================================================================= */}
          {authMethod === "email" && activeTab === "signin" && (
            <form onSubmit={handleSignIn} className="space-y-4 pt-1">
              <div>
                <label className="block text-xs font-black text-[#0A1068] mb-1.5 uppercase tracking-wide">
                  Email Address
                </label>
                <div className="relative">
                  <IconMail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="foodie@fasoo.gourmet"
                    className="w-full bg-slate-50 text-xs sm:text-sm font-bold text-[#0A1068] pl-10 pr-3.5 py-3 rounded-2xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-black text-[#0A1068] uppercase tracking-wide">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("forgot");
                      setErrorMessage(null);
                    }}
                    className="text-[11px] font-bold text-indigo-700 hover:underline cursor-pointer"
                  >
                    Forgot?
                  </button>
                </div>
                <div className="relative">
                  <IconLock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your secure password"
                    className="w-full bg-slate-50 text-xs sm:text-sm font-bold text-[#0A1068] pl-10 pr-10 py-3 rounded-2xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <IconEyeOff className="w-4 h-4" /> : <IconEye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-[#0A1068] hover:bg-[#060B68] text-[#CCFF00] font-black text-xs sm:text-sm py-3.5 rounded-2xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-[#CCFF00] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Sign In &amp; Continue</span>
                    <span>→</span>
                  </>
                )}
              </button>

              <div className="pt-2 text-center text-xs font-semibold text-slate-500">
                New to FASOO?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("signup");
                    setErrorMessage(null);
                  }}
                  className="font-black text-[#0A1068] hover:underline cursor-pointer"
                >
                  Create an account
                </button>
              </div>
            </form>
          )}

          {/* ================================================================= */}
          {/* VIEW 3: EMAIL SIGN UP                                             */}
          {/* ================================================================= */}
          {authMethod === "email" && activeTab === "signup" && (
            <form onSubmit={handleSignUp} className="space-y-3.5 pt-1">
              <div>
                <label className="block text-xs font-black text-[#0A1068] mb-1.5 uppercase tracking-wide">
                  Full Name
                </label>
                <div className="relative">
                  <IconUser className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Chef Gordon"
                    className="w-full bg-slate-50 text-xs sm:text-sm font-bold text-[#0A1068] pl-10 pr-3.5 py-2.5 rounded-2xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-[#0A1068] mb-1.5 uppercase tracking-wide">
                  Email Address
                </label>
                <div className="relative">
                  <IconMail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="foodie@fasoo.gourmet"
                    className="w-full bg-slate-50 text-xs sm:text-sm font-bold text-[#0A1068] pl-10 pr-3.5 py-2.5 rounded-2xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-[#0A1068] mb-1.5 uppercase tracking-wide">
                  Phone Number
                </label>
                <div className="relative">
                  <IconPhone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full bg-slate-50 text-xs sm:text-sm font-bold text-[#0A1068] pl-10 pr-3.5 py-2.5 rounded-2xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-[#0A1068] mb-1.5 uppercase tracking-wide">
                  Create Password (min. 6 characters)
                </label>
                <div className="relative">
                  <IconLock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Choose a strong password"
                    className="w-full bg-slate-50 text-xs sm:text-sm font-bold text-[#0A1068] pl-10 pr-10 py-2.5 rounded-2xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <IconEyeOff className="w-4 h-4" /> : <IconEye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-[#0A1068] hover:bg-[#060B68] text-[#CCFF00] font-black text-xs sm:text-sm py-3.5 rounded-2xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-[#CCFF00] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Create Free Account</span>
                    <span>→</span>
                  </>
                )}
              </button>

              <div className="pt-1 text-center text-xs font-semibold text-slate-500">
                Already have an account?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("signin");
                    setErrorMessage(null);
                  }}
                  className="font-black text-[#0A1068] hover:underline cursor-pointer"
                >
                  Sign in
                </button>
              </div>
            </form>
          )}

          {/* ================================================================= */}
          {/* VIEW 4: FORGOT PASSWORD                                           */}
          {/* ================================================================= */}
          {activeTab === "forgot" && (
            <form onSubmit={handleForgotPassword} className="space-y-4 pt-1">
              <div>
                <label className="block text-xs font-black text-[#0A1068] mb-1.5 uppercase tracking-wide">
                  Registered Email Address
                </label>
                <div className="relative">
                  <IconMail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your registered email"
                    className="w-full bg-slate-50 text-xs sm:text-sm font-bold text-[#0A1068] pl-10 pr-3.5 py-3 rounded-2xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white transition-all"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-[#0A1068] hover:bg-[#060B68] text-[#CCFF00] font-black text-xs sm:text-sm py-3.5 rounded-2xl shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? (
                  <div className="w-4 h-4 border-2 border-[#CCFF00] border-t-transparent rounded-full animate-spin" />
                ) : (
                  <span>Send Recovery Link</span>
                )}
              </button>

              <div className="text-center text-xs font-semibold text-slate-500">
                Remember your password?{" "}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("signin");
                    setErrorMessage(null);
                  }}
                  className="font-black text-[#0A1068] hover:underline cursor-pointer"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          )}

          {/* ================================================================= */}
          {/* VIEW 5: EMAIL VERIFICATION NOTICE                                 */}
          {/* ================================================================= */}
          {activeTab === "verify_notice" && (
            <div className="py-4 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <IconMail className="w-7 h-7" />
              </div>
              <h3 className="text-base font-black text-[#0A1068]">Check Your Inbox</h3>
              <p className="text-xs text-slate-500 leading-relaxed font-semibold max-w-xs mx-auto">
                We sent a confirmation link to <span className="font-black text-[#0A1068]">{registeredEmail}</span>. Click the link to verify your email and activate your account.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveTab("signin");
                  setErrorMessage(null);
                }}
                className="mt-2 w-full bg-[#0A1068] text-[#CCFF00] font-black text-xs py-3 rounded-xl transition-all cursor-pointer"
              >
                Return to Sign In
              </button>
            </div>
          )}
        </div>

        {/* Footer info ribbon */}
        <div className="p-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400 font-semibold flex-shrink-0">
          <span className="flex items-center gap-1.5">
            <IconShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>256-Bit SSL Encrypted</span>
          </span>
          <span>FASOO Privacy Guaranteed</span>
        </div>
      </div>
    </div>
  );
}
