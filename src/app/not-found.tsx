import { BrandLogo } from "@/components/BrandLogo";
import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Page Not Found (404) | FASOO Gourmet Kitchens",
  description: "The requested dish, kitchen, or page could not be found on FASOO.",
};

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#ECE4F9] text-[#0A1068] flex flex-col justify-between">
      {/* Header */}
      <header className="bg-gradient-to-r from-[#0204BD] via-[#0306CA] to-[#0A0FD7] text-white shadow-xl py-4 px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#CCFF00] text-[#0A1068] font-black text-xl flex items-center justify-center shadow-md">
              <BrandLogo markOnly decorative className="h-full w-full" />
            </div>
            <div>
              <span className="font-black text-lg tracking-tight">FASOO.</span>
              <span className="block text-[10px] font-bold text-indigo-200 tracking-wider uppercase">GOURMET KITCHENS</span>
            </div>
          </Link>
          <Link
            href="/"
            className="bg-[#CCFF00] hover:bg-[#d8ff33] text-[#0A1068] font-black text-xs px-4 py-2 rounded-full transition-all shadow-sm"
          >
            Explore Menus →
          </Link>
        </div>
      </header>

      {/* Main 404 Content */}
      <main className="flex-1 flex items-center justify-center p-6 text-center">
        <div className="bg-white rounded-[36px] p-8 sm:p-14 max-w-lg w-full shadow-2xl border border-purple-100 flex flex-col items-center animate-fade-in">
          <div className="w-24 h-24 rounded-full bg-indigo-50 border-2 border-indigo-100 text-[#070CA6] flex items-center justify-center mb-6 shadow-inner">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="w-10 h-10 text-[#070CA6]">
              <path d="M12 2a9 9 0 0 0-9 9v1h18v-1a9 9 0 0 0-9-9z" />
              <path d="M2 12v3a7 7 0 0 0 14 0v-3" />
              <path d="M12 2v-1" />
              <path d="M2 19h20" />
            </svg>
          </div>
          <div className="inline-flex items-center gap-1.5 bg-[#0A1068] text-white px-3 py-1 rounded-full text-xs font-black tracking-widest uppercase mb-3">
            <span>404 Error</span>
            <span className="text-[#CCFF00]">•</span>
            <span>Dish Missing</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-[#0A1068] tracking-tight">
            Oops! This plate is empty
          </h1>
          <p className="text-sm font-bold text-slate-500 mt-3 leading-relaxed max-w-sm">
            We couldn&apos;t find the page or gourmet menu you were looking for. It might have been moved or devoured!
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center gap-3 w-full">
            <Link
              href="/"
              className="w-full bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-sm py-4 rounded-2xl shadow-xl transition-all text-center cursor-pointer active:scale-95"
            >
              Back to Explore Menus
            </Link>
            <Link
              href="/cart"
              className="w-full bg-slate-100 hover:bg-slate-200 text-[#0A1068] font-black text-sm py-4 rounded-2xl transition-all text-center cursor-pointer active:scale-95 border border-slate-200"
            >
              View Your Cart
            </Link>
          </div>
        </div>
      </main>

      {/* Mini Footer */}
      <footer className="py-6 text-center text-xs font-bold text-slate-500">
        © 2026 FASOO Gourmet Kitchens • Delivering Fresh &amp; Hot Across India
      </footer>
    </div>
  );
}
