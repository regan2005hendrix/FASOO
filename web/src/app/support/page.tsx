import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Live Order Assistance & Customer Support",
  description: "Need help with your FASOO food delivery? Access live order assistance, dispatch tracking, rider communication, and direct customer care support.",
  alternates: {
    canonical: "/support",
  },
  openGraph: {
    title: "Live Order Assistance | FASOO Customer Care",
    description: "Need help with your FASOO food delivery? Access live order assistance, dispatch tracking, rider communication, and direct customer care support.",
    url: "/support",
    type: "website",
    images: [
      {
        url: "/assets/hero-banner-perfect.png",
        width: 1200,
        height: 630,
        alt: "FASOO Live Order Assistance",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Live Order Assistance | FASOO",
    description: "Need help with your FASOO food delivery? Access live order assistance, dispatch tracking, rider communication, and direct customer care support.",
    images: ["/assets/hero-banner-perfect.png"],
  },
};

const breadcrumbSchema = getBreadcrumbSchema([
  { name: "Home", url: "/" },
  { name: "Live Order Assistance", url: "/support" },
]);

export default function SupportPage() {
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
            Customer Care Desk
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-[#0A1068] tracking-tight mb-2">
            Live Order Assistance
          </h1>
          <p className="text-xs font-bold text-slate-400 mb-8">
            Real-Time Kitchen Dispatch Support • Rider Coordination • Dedicated Culinary Help
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black mb-2">
                <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
                  <path fillRule="evenodd" d="M11.54 22.351A24.25 24.25 0 0112 22.5c.166 0 .332-.05.46-.149 2.167-1.674 7.54-6.326 7.54-12.351C20 4.477 16.418 1 12 1S4 4.477 4 10c0 6.025 5.373 10.677 7.54 12.351zM12 13a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
                </svg>
              </div>
              <h3 className="font-black text-[#0A1068] text-sm">Real-Time Tracking</h3>
              <p className="text-xs text-slate-600 mt-1">Live order dispatch status from kitchen preparation to doorstep arrival.</p>
            </div>

            <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-200">
              <div className="w-8 h-8 rounded-xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center font-black mb-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-4 h-4">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                  <polyline points="22,6 12,13 2,6" />
                </svg>
              </div>
              <h3 className="font-black text-[#0A1068] text-sm">Direct Support Email</h3>
              <p className="text-xs text-slate-600 mt-1">Priority ticket resolution via regan2005hendrix@gmail.com.</p>
            </div>

            <div className="p-4 bg-purple-50 rounded-2xl border border-purple-200">
              <div className="w-8 h-8 rounded-xl bg-[#0A1068] text-white flex items-center justify-center font-black mb-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-4 h-4">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              </div>
              <h3 className="font-black text-[#0A1068] text-sm">Operating Hours</h3>
              <p className="text-xs text-slate-600 mt-1">Culinary support active 9:00 AM to 1:00 AM IST, 7 days a week.</p>
            </div>
          </div>

          <div className="space-y-8 text-slate-700 leading-relaxed text-sm">
            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">1. How to Track an Active Order</h2>
              <p>
                To check the live preparation and delivery status of your order, navigate to your <Link href="/orders" className="text-indigo-600 hover:underline font-bold">Order History &amp; Tracking page</Link>. You will see your order progress through four verified stages: Order Placed, Kitchen Preparing, Out with Delivery Partner, and Delivered.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">2. Need to Update Delivery Instructions?</h2>
              <p>
                If you need to adjust your gate code, delivery landmarks, or request contactless drop-off after ordering, you can do so directly from your active order summary, or email our dispatch team immediately with your Order ID.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">3. Frequently Asked Questions</h2>
              <div className="space-y-3 mt-3">
                <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100">
                  <h4 className="font-black text-xs text-[#0A1068]">What is the typical delivery timeline?</h4>
                  <p className="text-xs text-slate-600 mt-1">Most cloud kitchen orders are prepared fresh and delivered hot within 20 to 30 minutes, depending on your distance from our local culinary hub.</p>
                </div>

                <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100">
                  <h4 className="font-black text-xs text-[#0A1068]">Are vegetarian orders completely segregated?</h4>
                  <p className="text-xs text-slate-600 mt-1">Yes, 100%. All vegetarian items are prepared in isolated green-certified cooking lines with dedicated utensils and tamper-evident packaging.</p>
                </div>

                <div className="p-3 bg-purple-50/50 rounded-xl border border-purple-100">
                  <h4 className="font-black text-xs text-[#0A1068]">How do I report a missing dish or delivery delay?</h4>
                  <p className="text-xs text-slate-600 mt-1">Email <a href="mailto:regan2005hendrix@gmail.com" className="text-indigo-600 underline font-bold">regan2005hendrix@gmail.com</a> with your Order ID and photo evidence if applicable. Our support desk responds promptly.</p>
                </div>
              </div>
            </section>

            <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-slate-500">Corporate Headquarters</p>
                <p className="text-xs font-black text-[#0A1068]">Highrise Royale, Sector 9, Bandra West, Mumbai — 400050</p>
              </div>
              <Link
                href="/orders"
                className="bg-[#0A1068] hover:bg-[#070CA6] text-white px-5 py-2.5 rounded-xl font-black text-xs transition-all shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
              >
                Go to Live Orders →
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
