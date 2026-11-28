import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { AuthModal } from "@/components/auth/AuthModalClient";
import { getRootGraphSchema, BASE_URL } from "@/lib/schema";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
  preload: true,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#0A1068",
};

export const metadata: Metadata = {
  metadataBase: new URL(BASE_URL),
  title: {
    default: "FASOO — Food Delivery & Gourmet Kitchens",
    template: "%s | FASOO",
  },
  description: "Delicious food delivered hot from handpicked gourmet cloud kitchens and restaurants in Mumbai. Pure veg options, live order tracking, and express doorstep delivery.",
  keywords: [
    "FASOO",
    "food delivery",
    "gourmet kitchen",
    "cloud kitchen Mumbai",
    "order food online",
    "pure veg delivery",
    "Bandra food delivery",
    "biryani delivery",
    "artisanal pizza",
    "live order tracking",
  ],
  authors: [{ name: "FASOO Food Technologies Pvt Ltd" }],
  creator: "FASOO",
  publisher: "FASOO",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: BASE_URL,
    siteName: "FASOO Gourmet Kitchens",
    title: "FASOO — Food Delivery & Gourmet Kitchens",
    description: "Delicious food delivered hot from handpicked gourmet cloud kitchens and restaurants in Mumbai. Pure veg options, live order tracking, and express doorstep delivery.",
    images: [
      {
        url: "/assets/hero-banner-perfect.png",
        width: 1200,
        height: 630,
        alt: "FASOO Gourmet Kitchens — Handcrafted Food Delivery",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "FASOO — Food Delivery & Gourmet Kitchens",
    description: "Delicious food delivered hot from handpicked gourmet cloud kitchens and restaurants in Mumbai. Pure veg options, live order tracking, and express doorstep delivery.",
    images: ["/assets/hero-banner-perfect.png"],
    creator: "@fasoofood",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const rootSchema = getRootGraphSchema();

  return (
    <html lang="en" className={`${jakarta.variable} font-sans`}>
      <head>
        <link rel="preconnect" href="https://cdn.sanity.io" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://cdn.sanity.io" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
(function(){
  var loaded = false;
  function loadGtm(){
    if(loaded) return;
    loaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtm.js?id=GTM-NMGCV5KD';
    document.head.appendChild(s);
  }
  if (typeof window !== 'undefined' && window.innerWidth >= 768) {
    loadGtm();
  } else if (typeof window !== 'undefined') {
    var evs = ['pointerdown','keydown','scroll','touchstart'];
    var trigger = function(){
      evs.forEach(function(e){ window.removeEventListener(e, trigger); });
      loadGtm();
    };
    evs.forEach(function(e){ window.addEventListener(e, trigger, { once: true, passive: true }); });
    setTimeout(trigger, 12000);
  }
})();`,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(rootSchema) }}
        />
      </head>
      <body className="min-h-screen bg-[#ECE4F9] text-[#0A1068] antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:bg-[#0A1068] focus:text-[#CCFF00] focus:px-4 focus:py-2 focus:rounded-xl focus:font-black focus:text-sm focus:shadow-lg"
        >
          Skip to main content
        </a>
        <AuthProvider>
          {children}
          <AuthModal />
          {process.env.VERCEL ? <Analytics /> : null}
        </AuthProvider>
      </body>
    </html>
  );
}
