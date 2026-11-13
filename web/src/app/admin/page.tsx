import type { Metadata } from "next";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { computeAdminAnalytics } from "@/lib/adminAnalytics";
import { AdminLoginGate } from "@/components/admin/AdminLoginGate";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Private Admin Console",
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Server-gated private admin operations route; ships zero data unless cookie session verifies.
 */
export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();

  if (!authenticated) {
    return <AdminLoginGate />;
  }

  try {
    const initialData = await computeAdminAnalytics();
    return <AdminDashboardClient initialData={initialData} />;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to initialize analytics.";
    return (
      <main className="min-h-screen bg-[#ECE4F9] text-[#0A1068] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-2xl border border-rose-200 p-6">
          <h1 className="text-lg font-extrabold text-rose-900">Admin Telemetry Error</h1>
          <p className="text-xs font-semibold text-rose-800 mt-2">{message}</p>
        </div>
      </main>
    );
  }
}
