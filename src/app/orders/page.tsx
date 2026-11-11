import type { Metadata } from "next";
import UserDashboardPage from "../profile/page";

export const metadata: Metadata = {
  title: "Live Order Tracking & History",
  description: "Track your active gourmet food delivery in real time, view your secure 4-digit doorstep verification OTP, and review past order receipts.",
  alternates: {
    canonical: "/orders",
  },
  openGraph: {
    title: "Live Order Tracking & History | FASOO",
    description: "Track your active gourmet food delivery in real time, view your secure 4-digit doorstep verification OTP, and review past order receipts.",
    url: "/orders",
    type: "website",
    images: [
      {
        url: "/assets/hero-banner-perfect.png",
        width: 1200,
        height: 630,
        alt: "FASOO Live Order Tracking",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Live Order Tracking & History | FASOO",
    description: "Track your active gourmet food delivery in real time, view your secure 4-digit doorstep verification OTP, and review past order receipts.",
    images: ["/assets/hero-banner-perfect.png"],
  },
};

export default function OrdersPage() {
  return <UserDashboardPage initialTab="orders" />;
}
