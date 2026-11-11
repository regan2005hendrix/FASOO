import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Kitchen & Delivery Partner Program",
  description: "Join FASOO as a culinary cloud kitchen partner or verified delivery partner. Scale your food brand with gourmet culinary logistics and premium reach.",
  alternates: {
    canonical: "/partner",
  },
  openGraph: {
    title: "Kitchen & Delivery Partner Program | FASOO",
    description: "Join FASOO as a culinary cloud kitchen partner or verified delivery partner. Scale your food brand with gourmet culinary logistics and premium reach.",
    url: "/partner",
    type: "website",
    images: [
      {
        url: "/assets/hero-banner-perfect.png",
        width: 1200,
        height: 630,
        alt: "FASOO Kitchen & Delivery Partner Program",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kitchen & Delivery Partner Program | FASOO",
    description: "Join FASOO as a culinary cloud kitchen partner or verified delivery partner. Scale your food brand with gourmet culinary logistics and premium reach.",
    images: ["/assets/hero-banner-perfect.png"],
  },
};

const breadcrumbSchema = getBreadcrumbSchema([
  { name: "Home", url: "/" },
  { name: "Kitchen & Delivery Partner Program", url: "/partner" },
]);

export default function PartnerPage() {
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
            Partnership &amp; Growth
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-[#0A1068] tracking-tight mb-2">
            Kitchen &amp; Delivery Partner Program
          </h1>
          <p className="text-xs font-bold text-slate-400 mb-8">
            Empowering Artisanal Cloud Kitchens &amp; Professional Delivery Fleets Across Mumbai
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="p-6 bg-purple-50/70 rounded-3xl border border-purple-100 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-2xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center font-black text-lg mb-3">
                  🍳
                </div>
                <h3 className="font-black text-[#0A1068] text-base mb-1">For Cloud Kitchen Operators</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Join our curated network of gourmet cloud kitchens. Gain access to premium customer demand, end-to-end order dispatch logistics, and dedicated brand placement without exorbitant commission structures.
                </p>
                <ul className="mt-3 space-y-1.5 text-xs font-bold text-[#0A1068]">
                  <li className="flex items-center gap-2"><span>✓</span> Zero onboarding fees for verified kitchens</li>
                  <li className="flex items-center gap-2"><span>✓</span> FSSAI hygiene audit support &amp; packaging supply</li>
                  <li className="flex items-center gap-2"><span>✓</span> Weekly direct settlement payouts</li>
                </ul>
              </div>
            </div>

            <div className="p-6 bg-indigo-50/70 rounded-3xl border border-indigo-100 flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-2xl bg-[#0A1068] text-white flex items-center justify-center font-black text-lg mb-3">
                  🛵
                </div>
                <h3 className="font-black text-[#0A1068] text-base mb-1">For Delivery Partners</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Deliver with pride as a verified FASOO delivery professional. Benefit from competitive per-delivery payouts, 100% of customer tips passed directly to you, and insulated thermal equipment.
                </p>
                <ul className="mt-3 space-y-1.5 text-xs font-bold text-[#0A1068]">
                  <li className="flex items-center gap-2"><span>✓</span> 100% direct tip retention (zero deductions)</li>
                  <li className="flex items-center gap-2"><span>✓</span> Flexible shift scheduling &amp; local routing</li>
                  <li className="flex items-center gap-2"><span>✓</span> Free sanitized thermal delivery bag &amp; uniform</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="space-y-8 text-slate-700 leading-relaxed text-sm">
            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">1. Kitchen Partner Eligibility Criteria</h2>
              <p>
                To maintain our quality standards, all applicant cloud kitchens must hold an active FSSAI registration, follow commercial cleanroom hygiene guidelines, pass our unannounced on-site kitchen inspection, and agree to use FASOO serialized tamper-proof safety packaging for all dispatched orders.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">2. Delivery Fleet Standards &amp; Rider Safety</h2>
              <p>
                FASOO delivery partners represent our brand at customer doorsteps. Riders must have a valid commercial two-wheeler license, complete hygiene orientation, adhere to daily temperature logs, and practice contactless delivery protocols.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">3. How to Apply for Partnership</h2>
              <p>
                To onboard your kitchen or apply as a delivery courier partner, email our partnership acquisition team with your business name, kitchen location, FSSAI number (for kitchens), or vehicle details (for riders):
              </p>
              <div className="mt-3 p-4 bg-purple-50 rounded-2xl border border-purple-200">
                <p className="font-black text-sm text-[#0A1068]">Partner Onboarding Desk</p>
                <p className="text-xs text-slate-600 mt-0.5">Email: <a href="mailto:regan2005hendrix@gmail.com" className="text-indigo-600 underline font-bold">regan2005hendrix@gmail.com</a></p>
                <p className="text-xs text-slate-600">Address: Highrise Royale, Sector 9, Bandra West, Mumbai — 400050</p>
              </div>
            </section>

            <div className="pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-slate-500">Learn more about our hygiene standards</p>
                <p className="text-xs font-black text-[#0A1068]">Read our <Link href="/hygiene" className="text-indigo-600 hover:underline">Food Hygiene Charter</Link></p>
              </div>
              <Link
                href="/"
                className="bg-[#0A1068] hover:bg-[#070CA6] text-white px-5 py-2.5 rounded-xl font-black text-xs transition-all shadow-md active:scale-95 cursor-pointer whitespace-nowrap"
              >
                Back to Home Menu →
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
