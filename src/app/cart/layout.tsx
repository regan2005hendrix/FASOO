import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your Cart & Order Review",
  description: "Review your handcrafted dishes, customize recipe items, apply discount coupons, and review your order bill summary before checkout.",
  alternates: {
    canonical: "/cart",
  },
  openGraph: {
    title: "Your Cart & Order Review | FASOO",
    description: "Review your handcrafted dishes, customize recipe items, apply discount coupons, and review your order bill summary before checkout.",
    url: "/cart",
    type: "website",
    images: [
      {
        url: "/assets/hero-banner-perfect.png",
        width: 1200,
        height: 630,
        alt: "FASOO Gourmet Kitchens Cart",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Your Cart & Order Review | FASOO",
    description: "Review your handcrafted dishes, customize recipe items, apply discount coupons, and review your order bill summary before checkout.",
    images: ["/assets/hero-banner-perfect.png"],
  },
};

export default function CartLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
