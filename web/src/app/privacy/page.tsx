import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Privacy Policy & Data Protection",
  description: "Privacy policy, user data handling, and encryption standards for FASOO Food Technologies Pvt Ltd.",
  alternates: {
    canonical: "/privacy",
  },
  openGraph: {
    title: "Privacy Policy & Data Protection | FASOO",
    description: "Privacy policy, user data handling, and encryption standards for FASOO Food Technologies Pvt Ltd.",
    url: "/privacy",
    type: "website",
    images: [
      {
        url: "/assets/hero-banner-perfect.png",
        width: 1200,
        height: 630,
        alt: "FASOO Privacy Policy",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Privacy Policy & Data Protection | FASOO",
    description: "Privacy policy, user data handling, and encryption standards for FASOO Food Technologies Pvt Ltd.",
    images: ["/assets/hero-banner-perfect.png"],
  },
};

const breadcrumbSchema = getBreadcrumbSchema([
  { name: "Home", url: "/" },
  { name: "Privacy Policy", url: "/privacy" },
]);

export default function PrivacyPage() {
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
            Legal & Trust
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-[#0A1068] tracking-tight mb-2">
            Privacy Policy
          </h1>
          <p className="text-xs font-bold text-slate-400 mb-8">
            Last Updated: November 2026 • FASOO Food Technologies Pvt Ltd
          </p>

          <div className="space-y-8 text-slate-700 leading-relaxed text-sm">
            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">1. Introduction</h2>
              <p>
                At FASOO (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;), we are committed to protecting your privacy and ensuring transparency in how your personal data is collected, processed, and safeguarded. This Privacy Policy outlines our practices regarding information collected through our website and digital services.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">2. Information We Collect</h2>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li><strong>Contact Information:</strong> Full name, phone number, and delivery address.</li>
                <li><strong>Geolocation & GPS Data:</strong> Precise GPS coordinates and neighborhood information used exclusively to calculate real-time kitchen distances and delivery ETAs.</li>
                <li><strong>Order & Preference Data:</strong> Saved dietary preferences (e.g., Pure Veg filter), past orders, favorite restaurants, and dish customizations.</li>
                <li><strong>Technical Information:</strong> Device type, browser specifications, and anonymous performance telemetry.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">3. How We Use Your Information</h2>
              <p className="mb-2">We utilize collected data strictly for the following operational objectives:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-slate-600">
                <li>Matching your delivery address with the nearest hyper-local cloud kitchens.</li>
                <li>Processing transactions securely without storing full debit/credit card numbers on our servers.</li>
                <li>Updating live delivery progress and dispatch notifications via SMS/notifications.</li>
                <li>Personalizing your culinary suggestions based on dietary choices such as Pure Veg options.</li>
              </ul>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">4. Data Security & Storage</h2>
              <p>
                We implement bank-grade 256-bit SSL/TLS encryption for all data in transit. Access to personal customer information is strictly gated via role-based authentication and multi-factor verification for our authorized culinary logistics personnel only.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">5. Sharing of Information</h2>
              <p>
                We do not sell, rent, or lease your personal information to third parties. We share only necessary delivery details (name, delivery address, phone number) with our assigned delivery executives solely to complete your order handoff.
              </p>
            </section>

            <section>
              <h2 className="text-lg font-black text-[#0A1068] mb-2">6. User Rights & Contact</h2>
              <p>
                You retain the right to review, rectify, or request deletion of your account information at any moment. For privacy inquiries or data requests, contact our Data Protection Officer at:
              </p>
              <div className="mt-3 p-4 bg-slate-50 rounded-2xl border border-slate-200 font-semibold text-xs text-[#0A1068] space-y-1">
                <p><strong>Official Contact Email:</strong> <a href="mailto:regan2005hendrix@gmail.com" className="text-indigo-600 hover:underline">regan2005hendrix@gmail.com</a></p>
                <p><strong>Registered Office:</strong> FASOO Food Technologies Pvt Ltd, Ground Floor, Trade Star Building, Andheri-Kurla Road, Andheri East, Mumbai, Maharashtra 400069, India</p>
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
            <Link href="/privacy" className="text-white font-bold">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white transition-colors">Terms of Service</Link>
            <Link href="/security" className="hover:text-white transition-colors">Security</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
