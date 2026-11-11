import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { AuthModal } from "@/components/auth/AuthModal";
import { getRootGraphSchema, BASE_URL } from "@/lib/schema";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "optional",
  preload: true,
});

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
        <link
          rel="preload"
          as="image"
          href="/assets/hero-dish-clean.png"
          type="image/png"
          fetchPriority="high"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(rootSchema) }}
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
