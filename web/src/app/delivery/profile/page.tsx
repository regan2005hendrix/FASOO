import type { Metadata } from "next";
import { DeliveryProfileClient } from "@/components/delivery/DeliveryProfileClient";

export const metadata: Metadata = {
  title: "Delivery Partner Profile | FASOO",
  robots: { index: false, follow: false },
};

export default function DeliveryProfilePage() {
  return <DeliveryProfileClient />;
}
