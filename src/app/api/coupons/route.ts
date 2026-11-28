import { NextResponse } from 'next/server';
import { DEFAULT_COUPONS } from '@/lib/cms-defaults';
import { fetchSanityCouponsWithExpiry, type SanityCoupon } from '@/lib/coupons';

export const revalidate = 60;
export const dynamic = 'force-dynamic';

export type { SanityCoupon };

export async function GET() {
  try {
    const coupons = await fetchSanityCouponsWithExpiry();

    if (coupons.length === 0) {
      return NextResponse.json({ coupons: DEFAULT_COUPONS });
    }

    return NextResponse.json({ coupons });
  } catch (err) {
    console.error('Failed to load coupons from Sanity:', err);
    return NextResponse.json({ coupons: DEFAULT_COUPONS });
  }
}
