import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Food Hygiene Charter & Culinary Safety",
  description: "Learn about FASOO's rigorous FSSAI-compliant Food Hygiene Charter, sterile cloud kitchen protocols, tamper-proof seals, and thermal transport safety.",
  alternates: {
    canonical: "/hygiene",
  },
  openGraph: {
    title: "Food Hygiene Charter | FASOO Gourmet Kitchens",
    description: "Learn about FASOO's rigorous FSSAI-compliant Food Hygiene Charter, sterile cloud kitchen protocols, tamper-proof seals, and thermal transport safety.",
    url: "/hygiene",
    type: "website",
    images: [
      {
        url: "/assets/hero-banner-perfect.png",
        width: 1200,
        height: 630,
        alt: "FASOO Food Hygiene Charter",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Food Hygiene Charter | FASOO",
    description: "Learn about FASOO's rigorous FSSAI-compliant Food Hygiene Charter, sterile cloud kitchen protocols, tamper-proof seals, and thermal transport safety.",
    images: ["/assets/hero-banner-perfect.png"],
  },
};

const breadcrumbSchema = getBreadcrumbSchema([
  { name: "Home", url: "/" },
  { name: "Food Hygiene Charter", url: "/hygiene" },
]);

export default function HygienePage() {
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
            Culinary Excellence &amp; Trust
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-[#0A1068] tracking-tight mb-2">
            Food Hygiene Charter
          </h1>
          <p className="text-xs font-bold text-slate-400 mb-8">
            FSSAI Certified Cloud Kitchens • 100% Sanitized Fleet • Tamper-Evident Packaging
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black mb-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-4 h-4">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h3 className="font-black text-[#0A1068] text-sm">FSSAI Certified</h3>
              <p className="text-xs text-slate-600 mt-1">100% compliance with Food Safety and Standards Authority of India hygiene mandates.</p>
            </div>

            <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-200">
              <div className="w-8 h-8 rounded-xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center font-black mb-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-4 h-4">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </div>
              <h3 className="font-black text-[#0A1068] text-sm">Sterile Double Seal</h3>
              <p className="text-xs text-slate-600 mt-1">Tamper-evident food boxes sealed immediately after culinary plating.</p>
            </div>

            <div className="p-4 bg-purple-50 rounded-2xl border border-purple-200">
              <div className="w-8 h-8 rounded-xl bg-[#0A1068] text-white flex items-center justify-center font-black mb-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-4 h-4">
                  <path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" />
                </svg>
              </div>
              <h3 className="font-black text-[#0A1068] text-sm">Thermal Transit</h3>
              <p className="text-xs text-slate-600 mt-1">Dispatched hot at &gt;65°C in heat-insulated delivery carrier pods.</p>
            </div>
          </div>

          <div className="space-y-8 text-slate-700 leading-relaxed text-sm">
            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">1. Kitchen Sanitation &amp; Chef Protocols</h2>
              <p>
                Every cloud kitchen operating under FASOO undergoes strict daily sanitization routines. Cooking surfaces, cutting boards, and cutlery are sanitized every two hours. All culinary personnel are required to wear medical-grade nitrile gloves, sterilized chef coats, and disposable hairnets during preparation and packing.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">2. Daily Ingredient Quality &amp; Organic Sourcing</h2>
              <p>
                We source fresh vegetables, artisanal dairy, and premium spices every morning from verified organic farms and temperature-controlled cold-chain distributors. We maintain a zero-preservative rule: sauces, stocks, and doughs are crafted fresh each day with zero artificial colorants or chemical enhancers.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">3. 100% Segregated Pure Veg Stations</h2>
              <p>
                For our pure vegetarian clientele, all vegetarian culinary offerings are prepared on dedicated, isolated workstations utilizing color-coded green utensils, separate fryers, and sealed packaging to ensure zero cross-contact.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">4. Verified Delivery Partner Hygiene</h2>
              <p>
                Our delivery partner fleet is equipped with insulated thermal bags that are steam-cleaned and sanitized every morning. Delivery partners undergo mandatory daily temperature screenings before their dispatch shifts.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">5. Tamper-Proof Packaging Assurance</h2>
              <p>
                Your food never leaves our kitchens unsealed. Every carton is secured with serialized, non-peel safety tape. If your delivery package arrives with a broken or breached seal, do not accept it — contact us immediately for an instant re-cook or full refund.
              </p>
            </section>

            <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-slate-500">Need to report a culinary hygiene concern?</p>
                <p className="text-xs font-black text-[#0A1068]">Contact our Quality Assurance Desk: <a href="mailto:regan2005hendrix@gmail.com" className="text-indigo-600 hover:underline">regan2005hendrix@gmail.com</a></p>
              </div>
              <Link
                href="/refunds"
                className="bg-[#0A1068] hover:bg-[#070CA6] text-white px-5 py-2.5 rounded-xl font-black text-xs transition-all shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
              >
                View Refund Policy →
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
