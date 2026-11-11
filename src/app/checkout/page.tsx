import type { Metadata } from "next";
import CartPage from "../cart/page";
import { getBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "Secure Order Checkout",
  description: "Confirm delivery address, select doorstep instructions, view live order bill breakdown, and place your order with FASOO express kitchens.",
  alternates: {
    canonical: "/checkout",
  },
  openGraph: {
    title: "Secure Order Checkout | FASOO",
    description: "Confirm delivery address, select doorstep instructions, view live order bill breakdown, and place your order with FASOO express kitchens.",
    url: "/checkout",
    type: "website",
    images: [
      {
        url: "/assets/hero-banner-perfect.png",
        width: 1200,
        height: 630,
        alt: "FASOO Secure Checkout",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Secure Order Checkout | FASOO",
    description: "Confirm delivery address, select doorstep instructions, view live order bill breakdown, and place your order with FASOO express kitchens.",
    images: ["/assets/hero-banner-perfect.png"],
  },
};

const breadcrumbSchema = getBreadcrumbSchema([
  { name: "Home", url: "/" },
  { name: "Cart", url: "/cart" },
  { name: "Checkout", url: "/checkout" },
]);

export default function CheckoutPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <CartPage />
    </>
  );
}
