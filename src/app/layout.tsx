import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { AuthModal } from "@/components/auth/AuthModal";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
});

const BASE_URL = "https://fasoofood.vercel.app";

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

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://fasoofood.vercel.app/#organization",
      name: "FASOO Food Technologies Pvt Ltd",
      url: "https://fasoofood.vercel.app",
      logo: "https://fasoofood.vercel.app/assets/hero-banner-perfect.png",
      description: "FASOO delivers handcrafted gourmet cuisines, artisanal burgers, stone-baked pizzas, and authentic biryanis straight from master cloud kitchens to your doorstep.",
    },
    {
      "@type": "FoodEstablishment",
      "@id": "https://fasoofood.vercel.app/#restaurant",
      name: "FASOO Gourmet Kitchens",
      url: "https://fasoofood.vercel.app",
      image: "https://fasoofood.vercel.app/assets/hero-banner-perfect.png",
      description: "Premium multi-cuisine cloud kitchen network offering artisanal stone-baked pizzas, slow-cooked royal biryanis, smash burgers, and handcrafted desserts.",
      servesCuisine: ["Italian", "Indian", "American", "Asian", "Desserts", "Healthy"],
      priceRange: "₹₹",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Mumbai",
        addressRegion: "Maharashtra",
        addressCountry: "IN",
      },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} font-sans`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-[#ECE4F9] text-[#0A1068] antialiased">
        <AuthProvider>
          {children}
          <AuthModal />
        </AuthProvider>
      </body>
    </html>
  );
}
