import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Checkout & Cart | FASOO Gourmet Kitchens",
  description: "Review your dishes, apply coupons, select tips, and securely place your FASOO order.",
};

export default function CartLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
