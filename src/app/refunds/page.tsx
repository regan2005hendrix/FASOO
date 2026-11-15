import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Refund & Order Cancellation Policy",
  description: "FASOO's transparent refund, return, and cancellation policy. Instant pre-kitchen cancellation, meal spill protection, and prompt customer support.",
  alternates: {
    canonical: "/refunds",
  },
  openGraph: {
    title: "Refund & Order Cancellation Policy | FASOO",
    description: "FASOO's transparent refund, return, and cancellation policy. Instant pre-kitchen cancellation, meal spill protection, and prompt customer support.",
    url: "/refunds",
    type: "website",
    images: [
      {
        url: "/assets/hero-banner-perfect.png",
        width: 1200,
        height: 630,
        alt: "FASOO Refund & Order Cancellation Policy",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Refund & Order Cancellation Policy | FASOO",
    description: "FASOO's transparent refund, return, and cancellation policy. Instant pre-kitchen cancellation, meal spill protection, and prompt customer support.",
    images: ["/assets/hero-banner-perfect.png"],
  },
};

const breadcrumbSchema = getBreadcrumbSchema([
  { name: "Home", url: "/" },
  { name: "Refund & Cancellation Policy", url: "/refunds" },
]);

export default function RefundsPage() {
  return (
    <div className="min-h-screen bg-[#ECE4F9] text-[#0A1068] flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {/* Top Navigation */}
      <header className="sticky top-0 z-40 bg-[#070CA6] text-white shadow-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-2xl bg-[#CCFF00] flex items-center justify-center text-[#0A1068] font-black text-xl shadow-lg group-hover:scale-105 transition-transform">
              F
            </div>
            <div>
              <span className="text-xl font-black tracking-tight text-white">FASOO.</span>
              <span className="block text-[8px] font-extrabold tracking-widest text-[#CCFF00] uppercase">
                Gourmet Kitchens
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-full text-xs font-black transition-all flex items-center gap-1.5 border border-white/15 cursor-pointer"
          >
            <span>← Back to Home</span>
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white rounded-[32px] p-6 sm:p-10 shadow-[0_12px_36px_rgba(10,16,104,0.06)] border border-purple-100">
          <div className="inline-flex items-center gap-2 bg-[#0A1068] text-[#CCFF00] px-3.5 py-1.5 rounded-full text-xs font-black tracking-wider uppercase mb-4">
            Customer Guarantee
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-[#0A1068] tracking-tight mb-2">
            Refund &amp; Cancellation Policy
          </h1>
          <p className="text-xs font-bold text-slate-400 mb-8">
            Instant Pre-Prep Cancellation • Spill Protection Guarantee • Transparent Resolution
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black mb-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className="w-4 h-4">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                </svg>
              </div>
              <h3 className="font-black text-[#0A1068] text-sm">60-Second Window</h3>
              <p className="text-xs text-slate-600 mt-1">Instant 1-click cancellation right after order placement before kitchen prep starts.</p>
            </div>

            <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-200">
              <div className="w-8 h-8 rounded-xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center font-black mb-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-4 h-4">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                </svg>
              </div>
              <h3 className="font-black text-[#0A1068] text-sm">Spill Protection</h3>
              <p className="text-xs text-slate-600 mt-1">Damaged food containers or breached tamper seals qualify for 100% full refund.</p>
            </div>

            <div className="p-4 bg-purple-50 rounded-2xl border border-purple-200">
              <div className="w-8 h-8 rounded-xl bg-[#0A1068] text-white flex items-center justify-center font-black mb-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className="w-4 h-4">
                  <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2" />
                </svg>
              </div>
              <h3 className="font-black text-[#0A1068] text-sm">Fast Resolution</h3>
              <p className="text-xs text-slate-600 mt-1">Approved refunds processed promptly with dedicated customer care ticket resolution.</p>
            </div>
          </div>

          <div className="space-y-8 text-slate-700 leading-relaxed text-sm">
            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">1. Order Cancellation Policy</h2>
              <p>
                Because our culinary partner kitchens start preparing gourmet meals from fresh ingredients within minutes of receiving an order, orders can be cancelled free of charge within <strong>60 seconds</strong> of placement directly from your active Order Status screen.
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Once the partner kitchen has accepted and initiated preparation of your fresh meal, cancellations are non-refundable as fresh perishables cannot be recovered or re-served.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">2. Missing or Incorrect Items</h2>
              <p>
                If your delivered order is missing an item or contains an incorrect dish, report it immediately to our customer care team via email at <a href="mailto:regan2005hendrix@gmail.com" className="text-indigo-600 hover:underline font-bold">regan2005hendrix@gmail.com</a>. We will either dispatch an express replacement immediately or provide a full credit/refund for the impacted dish.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">3. Transit Damage &amp; Tamper Seal Guarantee</h2>
              <p>
                Every FASOO delivery is packaged with non-peel serialized safety seals. If a container arrives spilled, cold, crushed, or with a breached seal, please take a quick photo and contact us within 2 hours of delivery for a 100% full refund.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">4. Refund Methods and Timelines</h2>
              <p>
                Approved refunds are initiated immediately by our support desk. The credit will reflect in your original payment mode or bank account within 3 to 5 business days, depending on your banking institution.
              </p>
            </section>

            <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-slate-500">Have an issue with your active order?</p>
                <p className="text-xs font-black text-[#0A1068]">Email Customer Support: <a href="mailto:regan2005hendrix@gmail.com" className="text-indigo-600 hover:underline">regan2005hendrix@gmail.com</a></p>
              </div>
              <Link
                href="/orders"
                className="bg-[#0A1068] hover:bg-[#070CA6] text-white px-5 py-2.5 rounded-xl font-black text-xs transition-all shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
              >
                Track Your Orders →
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[#070CA6] text-indigo-300 py-6 border-t border-indigo-900/60 text-xs text-center">
        <div className="max-w-6xl mx-auto px-4">
          <p>© {new Date().getFullYear()} FASOO Food Technologies Pvt Ltd. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
