"use client";

import { BrandLogo } from "@/components/BrandLogo";
import React, { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { sanitizeInternalRedirect } from "@/lib/redirects";

function LoginContent() {
  const { user, isLoading, openAuthModal } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const safeNext = sanitizeInternalRedirect(searchParams.get("next"));

  useEffect(() => {
    if (!isLoading && user) {
      router.replace(safeNext);
    } else if (!isLoading && !user) {
      openAuthModal("signin", "Sign in to continue to your FASOO account");
    }
  }, [isLoading, user, safeNext, router, openAuthModal]);

  return (
    <main id="main-content" className="min-h-screen bg-[#ECE4F9] flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-3xl bg-white p-8 border border-[#0A1068]/15 shadow-sm text-center">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center font-black text-xl mb-4">
          <BrandLogo markOnly decorative className="h-full w-full" />
        </div>
        <h1 className="text-2xl font-black text-[#0A1068]">Sign In to FASOO</h1>
        <p className="mt-2 text-sm text-[#0A1068]/70">
          Sign in with Email, Password, or Google to access orders, gourmet menus, and delivery tools.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => openAuthModal("signin", "Sign in to continue to your FASOO account")}
            className="w-full rounded-xl bg-[#0A1068] text-[#CCFF00] py-3.5 font-extrabold text-sm hover:bg-[#0d1582] transition-colors cursor-pointer"
          >
            Open Sign In Modal
          </button>
          <Link
            href="/"
            className="w-full rounded-xl bg-[#ECE4F9]/60 text-[#0A1068] py-3 font-bold text-xs hover:bg-[#ECE4F9] transition-colors"
          >
            Back to Storefront
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#ECE4F9] flex items-center justify-center p-6 text-sm font-bold text-[#0A1068]">
          <h1 className="text-xl font-black text-[#0A1068]">Sign In to FASOO</h1>
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
