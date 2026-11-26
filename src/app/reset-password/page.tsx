"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { useAuth } from "@/context/AuthContext";
import { extractAuthRedirectError } from "@/lib/redirects";
import { createClient } from "@/lib/supabase/client";

type RecoveryVerifyResult = {
  error: string | null;
  email: string | null;
};

// Deduplicate token_hash verification across React StrictMode remounts so single-use OTPs are not spent twice.
const pendingOtpVerifications = new Map<string, Promise<RecoveryVerifyResult>>();

function verifyRecoveryTokenOnce(
  supabase: ReturnType<typeof createClient>,
  tokenHash: string
): Promise<RecoveryVerifyResult> {
  const existing = pendingOtpVerifications.get(tokenHash);
  if (existing) return existing;

  const task = supabase.auth
    .verifyOtp({ token_hash: tokenHash, type: "recovery" })
    .then(({ data, error }) => ({
      error: error ? error.message : null,
      email: data.session?.user?.email ?? data.user?.email ?? null,
    }))
    .catch(() => ({
      error: "Unable to verify recovery token. Please request a new reset email.",
      email: null,
    }));

  pendingOtpVerifications.set(tokenHash, task);
  return task;
}

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { resetPassword } = useAuth();
  const [supabase] = useState(() => createClient());

  const [checkingSession, setCheckingSession] = useState(true);
  const [hasRecoverySession, setHasRecoverySession] = useState(false);
  const [sessionEmail, setSessionEmail] = useState<string | null>(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Inline request-new-link state when no active recovery session exists
  const [resendEmail, setResendEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resendError, setResendError] = useState<string | null>(null);
  const [resendSuccess, setResendSuccess] = useState<string | null>(null);

  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if ((event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") && session?.user) {
        setHasRecoverySession(true);
        setSessionEmail(session.user.email ?? null);
        setErrorMsg(null);
        setCheckingSession(false);
      }
    });

    async function verifyRecoveryContext() {
      const hasCodeParam = Boolean(searchParams.get("code"));
      const tokenHash = searchParams.get("token_hash");
      const otpType = searchParams.get("type");
      const redirectError =
        typeof window !== "undefined"
          ? extractAuthRedirectError(window.location.search, window.location.hash)
          : null;

      try {
        // Cross-device recovery flow: ?token_hash=...&type=recovery (does not rely on PKCE browser cookie)
        if (tokenHash && otpType === "recovery") {
          const otpResult = await verifyRecoveryTokenOnce(supabase, tokenHash);
          if (typeof window !== "undefined") {
            window.history.replaceState({}, document.title, "/reset-password");
          }
          if (!active) return;

          if (otpResult.error) {
            setErrorMsg(otpResult.error);
          } else if (otpResult.email) {
            setSessionEmail(otpResult.email);
          }
        }

        // Wait for Supabase client initialization (which already auto-exchanges any PKCE ?code= param once)
        const { data } = await supabase.auth.getSession();
        if (!active) return;

        if (data.session?.user) {
          setHasRecoverySession(true);
          setSessionEmail(data.session.user.email ?? null);
          setErrorMsg(null);
          return;
        }

        setHasRecoverySession(false);
        if (redirectError) {
          setErrorMsg(redirectError);
          if (typeof window !== "undefined") {
            window.history.replaceState({}, document.title, "/reset-password");
          }
        } else if (hasCodeParam) {
          setErrorMsg(
            "This password reset link is invalid, expired, or was opened in a different browser than where you requested it. Request a new reset link below."
          );
        }
      } catch {
        if (active) {
          setErrorMsg("Unable to verify your password reset session.");
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    void verifyRecoveryContext();

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, [supabase, searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match. Please re-enter both fields.");
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(error.message);
        return;
      }
      setSuccessMsg("Your password has been updated successfully.");
      redirectTimerRef.current = setTimeout(() => {
        router.replace("/");
      }, 1800);
    } catch {
      setErrorMsg("An unexpected error occurred while updating your password.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestNewLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = resendEmail.trim().toLowerCase();
    if (!normalized) {
      setResendError("Please enter your registered email address.");
      return;
    }

    setResending(true);
    setResendError(null);
    setResendSuccess(null);

    const { error } = await resetPassword(normalized);
    setResending(false);

    if (error) {
      setResendError(error);
    } else {
      setResendSuccess(
        `If an account exists for ${normalized}, a fresh password reset link has been sent. Check your inbox and spam folder.`
      );
    }
  };

  return (
    <main id="main-content" className="min-h-screen bg-[#ECE4F9] flex items-center justify-center p-6 text-[#0A1068]">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 border border-[#0A1068]/15 shadow-sm">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center mb-4">
          <BrandLogo markOnly decorative className="h-full w-full" />
        </div>

        <h1 className="text-2xl font-black text-center text-[#0A1068]">Reset Your Password</h1>
        <p className="mt-1.5 text-center text-xs font-semibold text-slate-500">
          {sessionEmail
            ? `Choose a new password for ${sessionEmail}.`
            : "Verify your recovery email link or request a new reset link for your FASOO account."}
        </p>

        {checkingSession ? (
          <div className="mt-6 py-8 text-center">
            <div className="w-8 h-8 mx-auto rounded-full border-4 border-[#0A1068]/20 border-t-[#0A1068] animate-spin mb-3" />
            <p className="text-xs font-bold text-slate-600">Verifying recovery link...</p>
          </div>
        ) : successMsg ? (
          <div className="mt-6 space-y-4 text-center">
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
              {successMsg}
            </div>
            <Link
              href="/"
              className="block w-full rounded-xl bg-[#0A1068] text-[#CCFF00] py-3.5 font-black text-sm hover:bg-[#0d1582] transition-colors"
            >
              Continue to FASOO
            </Link>
          </div>
        ) : !hasRecoverySession ? (
          <div className="mt-6 space-y-4">
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold leading-relaxed text-center">
              {errorMsg || "Open the password reset link sent to your email, or request a new reset link below."}
            </div>

            {resendError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                {resendError}
              </div>
            )}

            {resendSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                {resendSuccess}
              </div>
            )}

            <form onSubmit={handleRequestNewLink} className="space-y-3">
              <div>
                <label
                  htmlFor="reset-request-email"
                  className="block text-xs font-black text-[#0A1068] mb-1.5 uppercase tracking-wide"
                >
                  Registered Email Address
                </label>
                <input
                  id="reset-request-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  placeholder="foodie@fasoo.gourmet"
                  className="w-full bg-slate-50 text-sm font-bold text-[#0A1068] px-4 py-3 rounded-2xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white transition-all"
                />
              </div>
              <button
                type="submit"
                disabled={resending}
                className="w-full rounded-xl bg-[#0A1068] text-[#CCFF00] py-3.5 font-black text-sm hover:bg-[#0d1582] transition-colors cursor-pointer disabled:opacity-50"
              >
                {resending ? "Sending Reset Link..." : "Send Password Reset Link"}
              </button>
            </form>

            <div className="flex flex-col gap-2 pt-1 text-center">
              <Link
                href="/login"
                className="block w-full rounded-xl bg-[#ECE4F9]/60 text-[#0A1068] py-3 font-bold text-xs hover:bg-[#ECE4F9] transition-colors"
              >
                Return to Sign In
              </Link>
              <Link
                href="/"
                className="block w-full rounded-xl bg-slate-100 text-slate-700 py-3 font-bold text-xs hover:bg-slate-200 transition-colors"
              >
                Back to Storefront
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                {errorMsg}
              </div>
            )}

            <div>
              <label htmlFor="reset-new-password" className="block text-xs font-black text-[#0A1068] mb-1.5 uppercase tracking-wide">
                New Password
              </label>
              <div className="relative">
                <input
                  id="reset-new-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full bg-slate-50 text-sm font-bold text-[#0A1068] px-4 pr-16 py-3 rounded-2xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? "Hide new password" : "Show new password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-slate-500 hover:text-[#0A1068] cursor-pointer"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reset-confirm-password" className="block text-xs font-black text-[#0A1068] mb-1.5 uppercase tracking-wide">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="reset-confirm-password"
                  type={showConfirm ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your new password"
                  className="w-full bg-slate-50 text-sm font-bold text-[#0A1068] px-4 pr-16 py-3 rounded-2xl border border-slate-200 outline-none focus:border-[#0A1068] focus:bg-white transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((p) => !p)}
                  aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-slate-500 hover:text-[#0A1068] cursor-pointer"
                >
                  {showConfirm ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-[#0A1068] hover:bg-[#060B68] text-[#CCFF00] font-black text-sm py-3.5 shadow-lg transition-all cursor-pointer disabled:opacity-50"
            >
              {submitting ? "Updating Password..." : "Update Password"}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main id="main-content" className="min-h-screen bg-[#ECE4F9] flex items-center justify-center p-6">
          <p className="text-sm font-black text-[#0A1068]">Loading Password Recovery...</p>
        </main>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
