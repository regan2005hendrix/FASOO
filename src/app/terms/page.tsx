import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Terms of Service & Ordering Guidelines",
  description: "Terms and conditions of ordering, delivery fulfillment, cancellations, and refund guidelines for FASOO Food Technologies Pvt Ltd.",
  alternates: {
    canonical: "/terms",
  },
  openGraph: {
    title: "Terms of Service & Ordering Guidelines | FASOO",
    description: "Terms and conditions of ordering, delivery fulfillment, cancellations, and refund guidelines for FASOO Food Technologies Pvt Ltd.",
    url: "/terms",
    type: "website",
    images: [
      {
        url: "/assets/hero-banner-perfect.png",
        width: 1200,
        height: 630,
        alt: "FASOO Terms of Service",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Terms of Service & Ordering Guidelines | FASOO",
    description: "Terms and conditions of ordering, delivery fulfillment, cancellations, and refund guidelines for FASOO Food Technologies Pvt Ltd.",
    images: ["/assets/hero-banner-perfect.png"],
  },
};

const breadcrumbSchema = getBreadcrumbSchema([
  { name: "Home", url: "/" },
  { name: "Terms of Service", url: "/terms" },
]);

export default function TermsPage() {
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
            Legal & Compliance
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-[#0A1068] tracking-tight mb-2">
            Terms of Service
          </h1>
          <p className="text-xs font-bold text-slate-400 mb-8">
            Last Updated: November 2026 • FASOO Food Technologies Pvt Ltd
          </p>

          <div className="space-y-8 text-slate-700 leading-relaxed text-sm">
            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">1. Agreement to Terms</h2>
              <p>
                By accessing or placing an order through the FASOO platform, you agree to be bound by these Terms of Service. If you do not agree with any part of these terms, please refrain from using our digital services.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">2. Placing Orders & Fulfillment</h2>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>All orders are freshly prepared upon receipt by our certified culinary partner kitchens.</li>
                <li>Estimated delivery times (typically 20–35 minutes) are calculated in real time based on distance, traffic, and kitchen queue volume.</li>
                <li>Both Delivery and Takeaway/Self-Pickup options are supported across authorized operational zones.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">3. Pricing, Taxes & Discounts</h2>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>All menu item prices are displayed in Indian Rupees (₹) and are inclusive of packaging fees where specified.</li>
                <li>Government taxes (GST @ 5%) and nominal platform convenience charges are itemized transparently in the bill summary before checkout.</li>
                <li>Promotional discounts (e.g. DINNER40, FIRST20) are subject to specific minimum cart thresholds and validity windows.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">4. Cancellations & Refunds</h2>
              <p>
                Because food items are prepared fresh immediately upon order confirmation, cancellation is permitted only prior to kitchen prep commencement. In the rare event of food spillage, missing items, or delivery delays exceeding guaranteed SLAs, our 24/7 Live Support will initiate an instant refund or replacement credit.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">5. Dietary & Allergen Declarations</h2>
              <p>
                We provide clear Pure Veg and allergen tagging. While our kitchens exercise stringent cross-contamination controls, customers with severe medical allergies are advised to review ingredient lists carefully and include special preparation instructions in their order notes.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">6. Contact & Legal Notices</h2>
              <div className="mt-3 p-4 bg-slate-50 rounded-2xl border border-slate-200 font-semibold text-xs text-[#0A1068] space-y-1">
                <p><strong>Official Legal & Support Email:</strong> <a href="mailto:regan2005hendrix@gmail.com" className="text-indigo-600 hover:underline">regan2005hendrix@gmail.com</a></p>
                <p><strong>Corporate Address:</strong> FASOO Food Technologies Pvt Ltd, Ground Floor, Trade Star Building, Andheri-Kurla Road, Andheri East, Mumbai, Maharashtra 400069, India</p>
                <p><strong>Customer Helpline:</strong> 1800-FASOO-FOOD (24x7 Toll Free)</p>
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
            <Link href="/terms" className="text-white font-bold">Terms of Service</Link>
            <Link href="/security" className="hover:text-white transition-colors">Security</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
