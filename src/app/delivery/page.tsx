import type { Metadata } from "next";
import { DeliveryDashboardClient } from "@/components/delivery/DeliveryDashboardClient";

export const metadata: Metadata = {
  title: "Delivery Partner Portal | FASOO",
  description:
    "Mobile-first FASOO Delivery Partner operations portal: active deliveries, 7-stage dispatch workflow, COD ledger, live ratings, and performance analytics.",
};

export default function DeliveryDashboardPage() {
  return <DeliveryDashboardClient />;
}
