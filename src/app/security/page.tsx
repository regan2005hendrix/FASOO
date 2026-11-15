import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Hygiene & Food Security Standards",
  description: "Learn about FASOO's 100% hygienic kitchen certifications, temperature-controlled transit, tamper-proof packaging, and rider safety protocols.",
  alternates: {
    canonical: "/security",
  },
  openGraph: {
    title: "Hygiene & Food Security Standards | FASOO",
    description: "Learn about FASOO's 100% hygienic kitchen certifications, temperature-controlled transit, tamper-proof packaging, and rider safety protocols.",
    url: "/security",
    type: "website",
    images: [
      {
        url: "/assets/hero-banner-perfect.png",
        width: 1200,
        height: 630,
        alt: "FASOO Hygiene & Food Security Standards",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Hygiene & Food Security Standards | FASOO",
    description: "Learn about FASOO's 100% hygienic kitchen certifications, temperature-controlled transit, tamper-proof packaging, and rider safety protocols.",
    images: ["/assets/hero-banner-perfect.png"],
  },
};

const breadcrumbSchema = getBreadcrumbSchema([
  { name: "Home", url: "/" },
  { name: "Hygiene & Food Security", url: "/security" },
]);

export default function SecurityPage() {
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
            className="bg-white/10 hover:bg-white/20 text-white px-4 py-2 rounded-full text-xs font-black transition-all flex items-center gap-1.5 border border-white/15"
          >
            <span>← Back to Home</span>
          </Link>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-10">
        <div className="bg-white rounded-[32px] p-6 sm:p-10 shadow-[0_12px_36px_rgba(10,16,104,0.06)] border border-purple-100">
          <div className="inline-flex items-center gap-2 bg-[#0A1068] text-[#CCFF00] px-3.5 py-1.5 rounded-full text-xs font-black tracking-wider uppercase mb-4">
            Safety & Trust Guarantee
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-[#0A1068] tracking-tight mb-2">
            Security & Hygiene Policy
          </h1>
          <p className="text-xs font-bold text-slate-400 mb-8">
            FSSAI Certified Cloud Kitchens • Verified Delivery Partner Fleet
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-200">
              <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black mb-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="w-4 h-4">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h3 className="font-black text-[#0A1068] text-sm">100% Hygienic Kitchens</h3>
              <p className="text-xs text-slate-600 mt-1">Daily sanitized prep stations & temperature-logged storage.</p>
            </div>

            <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-200">
              <div className="w-8 h-8 rounded-xl bg-[#0A1068] text-[#CCFF00] flex items-center justify-center font-black mb-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-4 h-4">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
              </div>
              <h3 className="font-black text-[#0A1068] text-sm">Tamper-Evident Seals</h3>
              <p className="text-xs text-slate-600 mt-1">Every meal boxed with serialized non-peel tamper safety tape.</p>
            </div>

            <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200">
              <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black mb-2">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-4 h-4">
                  <circle cx="5.5" cy="17.5" r="3.5" />
                  <circle cx="18.5" cy="17.5" r="3.5" />
                  <path d="M15 6a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm-3 11.5V14l-3-3 4-3 2 3h3" />
                </svg>
              </div>
              <h3 className="font-black text-[#0A1068] text-sm">Verified Delivery Partners</h3>
              <p className="text-xs text-slate-600 mt-1">Sanitized thermal bags & daily rider temperature logs.</p>
            </div>
          </div>

          <div className="space-y-8 text-slate-700 leading-relaxed text-sm">
            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">1. Food Preparation Safety Protocols</h2>
              <p>
                Every kitchen listed on FASOO undergoes weekly hygiene audits. All chefs and prep staff wear sterile headwear, nitrile gloves, and aprons. Raw ingredients are sourced daily from certified organic farms and temperature-controlled dairies.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">2. Pure Veg Kitchen Segregation</h2>
              <p>
                For our vegetarian customers, kitchens operating Pure Veg lines feature entirely separate utensils, cooking surfaces, and frying vats to guarantee zero animal-product contact.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">3. Digital Platform & Cloud Infrastructure</h2>
              <p>
                Our digital infrastructure runs on modern serverless cloud environments with automated DDoS mitigation, rate limiting, and continuous vulnerability scans. Customer passwords and sensitive session tokens are salted and hashed using bcrypt.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">4. Report a Security Concern</h2>
              <p>
                If you believe you have discovered a security or safety anomaly, please report it immediately to our security response team:
              </p>
              <div className="mt-3 p-4 bg-slate-50 rounded-2xl border border-slate-200 font-semibold text-xs text-[#0A1068] space-y-1">
                <p><strong>Security Response Email:</strong> <a href="mailto:regan2005hendrix@gmail.com" className="text-indigo-600 hover:underline">regan2005hendrix@gmail.com</a></p>
                <p><strong>Headquarters:</strong> Mumbai, Maharashtra, India</p>
                <p><strong>PGP Key Fingerprint:</strong> 4A89 2F10 9E34 77BC</p>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[#05084D] text-indigo-200 text-xs py-6 mt-12 border-t border-indigo-900/40">
        <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 FASOO Food Technologies Pvt Ltd. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
            <Link href="/security" className="text-white font-bold">Security</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
