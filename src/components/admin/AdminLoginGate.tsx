"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Private lock gate rendered on /admin before session verification.
 */
export function AdminLoginGate() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setErrorMessage(data.error || "Access denied. Check your private admin credentials.");
        setIsSubmitting(false);
        return;
      }

      router.refresh();
    } catch {
      setErrorMessage("Network error while verifying session. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#ECE4F9] text-[#0A1068] flex items-center justify-center p-4 sm:p-6">
      <section className="w-full max-w-md bg-white rounded-2xl border border-indigo-200/80 shadow-lg p-6 sm:p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-11 h-11 rounded-xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center flex-shrink-0">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#0A1068]">
              FASOO Private Admin Console
            </h1>
            <p className="text-xs font-semibold text-indigo-900/70 mt-0.5">
              Restricted operations portal — private credentials required
            </p>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-bold flex items-center gap-2"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-4 h-4 text-rose-600 flex-shrink-0">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-username" className="block text-xs font-bold text-[#0A1068] mb-1.5">
              Admin ID
            </label>
            <input
              id="admin-username"
              type="text"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter private admin ID"
              className="w-full px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50/30 text-sm font-semibold text-[#0A1068] placeholder:text-indigo-900/40 focus:outline-none focus:border-[#0A1068] focus:bg-white transition-colors min-h-[44px]"
            />
          </div>

          <div>
            <label htmlFor="admin-password" className="block text-xs font-bold text-[#0A1068] mb-1.5">
              Passcode
            </label>
            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter private passcode"
                className="w-full pl-3.5 pr-12 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50/30 text-sm font-semibold text-[#0A1068] placeholder:text-indigo-900/40 focus:outline-none focus:border-[#0A1068] focus:bg-white transition-colors min-h-[44px]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2 top-1/2 -translate-y-1/2 px-2 py-1.5 text-xs font-bold text-indigo-900/70 hover:text-[#0A1068] cursor-pointer min-h-[36px]"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-[#0A1068] hover:bg-[#141C8A] disabled:opacity-60 text-[#CCFF00] font-extrabold text-sm py-3 rounded-xl transition-colors cursor-pointer min-h-[46px] flex items-center justify-center gap-2"
          >
            {isSubmitting ? "Verifying Session..." : "Unlock Admin Dashboard"}
          </button>
        </form>
      </section>
    </main>
  );
}
