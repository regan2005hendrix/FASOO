import type { Metadata } from "next";
import { getBreadcrumbSchema } from "@/lib/schema";

export const metadata: Metadata = {
  title: "My Account & Saved Addresses",
  description: "Manage your profile details, culinary avatar, saved delivery addresses, active coupons, and account preferences on FASOO.",
  alternates: {
    canonical: "/profile",
  },
  openGraph: {
    title: "My Account & Saved Addresses | FASOO",
    description: "Manage your profile details, culinary avatar, saved delivery addresses, active coupons, and account preferences on FASOO.",
    url: "/profile",
    type: "website",
    images: [
      {
        url: "/assets/hero-banner-perfect.png",
        width: 1200,
        height: 630,
        alt: "FASOO Member Account",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "My Account & Saved Addresses | FASOO",
    description: "Manage your profile details, culinary avatar, saved delivery addresses, active coupons, and account preferences on FASOO.",
    images: ["/assets/hero-banner-perfect.png"],
  },
};

const breadcrumbSchema = getBreadcrumbSchema([
  { name: "Home", url: "/" },
  { name: "My Account", url: "/profile" },
]);

export default function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {children}
    </>
  );
}

