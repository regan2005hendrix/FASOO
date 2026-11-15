import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/adminAuth";
import { computeAdminAnalytics } from "@/lib/adminAnalytics";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const authenticated = await isAdminAuthenticated();
    if (!authenticated) {
      return NextResponse.json(
        { success: false, error: "Unauthorized. Admin login required." },
        {
          status: 401,
          headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
        }
      );
    }

    const analytics = await computeAdminAnalytics();
    return NextResponse.json(
      {
        success: true,
        data: analytics,
        analytics,
        totalOrders: analytics?.summary?.orders?.allTime ?? 0,
        total_orders: analytics?.summary?.orders?.allTime ?? 0,
        allTimeRevenue: analytics?.summary?.revenue?.allTime ?? 0,
        all_time_revenue: analytics?.summary?.revenue?.allTime ?? 0,
        activeCustomers: analytics?.customers?.length ?? 0,
        recentOrders: analytics?.recentOrders ?? [],
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load admin analytics";
    return NextResponse.json(
      { success: false, error: message },
      {
        status: 500,
        headers: { "Cache-Control": "no-store" },
      }
    );
  }
}
