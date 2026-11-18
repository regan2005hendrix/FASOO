import { NextResponse } from 'next/server';
import { client } from '@/sanity/lib/client';
import { DEFAULT_COUPONS } from '@/lib/cms-defaults';

export const revalidate = 60;
export const dynamic = 'force-dynamic';

export interface SanityCoupon {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'percent' | 'flat' | 'free_delivery';
  discountValue: number;
  minOrder: number;
  maxDiscount?: number;
  isActive: boolean;
  validityType?: 'always' | 'duration' | 'date_range';
  durationValue?: number;
  durationUnit?: 'hours' | 'days' | 'weeks' | 'months' | 'years';
  validFrom?: string;
  validUntil?: string;
  badgeText?: string;
  isSingleUsePerUser?: boolean;
  isExpired?: boolean;
  remainingText?: string;
}

function calculateExpiryAndRemaining(item: any): { isExpired: boolean; validUntilDate?: Date; remainingText: string } {
  const now = Date.now();

  // If validFrom is in the future, coupon is not active yet
  if (item.validFrom && new Date(item.validFrom).getTime() > now) {
    return { isExpired: true, remainingText: 'Starts Soon' };
  }

  let validUntilDate: Date | undefined;

  if (item.validUntil) {
    validUntilDate = new Date(item.validUntil);
  } else if (item.validityType === 'duration' && item.durationValue && item.durationUnit) {
    const startMs = item.validFrom ? new Date(item.validFrom).getTime() : new Date(item._createdAt).getTime();
    let msToAdd = 0;
    const count = Number(item.durationValue) || 1;

    switch (item.durationUnit) {
      case 'hours':
        msToAdd = count * 60 * 60 * 1000;
        break;
      case 'days':
        msToAdd = count * 24 * 60 * 60 * 1000;
        break;
      case 'weeks':
        msToAdd = count * 7 * 24 * 60 * 60 * 1000;
        break;
      case 'months':
        msToAdd = count * 30 * 24 * 60 * 60 * 1000;
        break;
      case 'years':
        msToAdd = count * 365 * 24 * 60 * 60 * 1000;
        break;
      default:
        msToAdd = count * 24 * 60 * 60 * 1000;
    }
    validUntilDate = new Date(startMs + msToAdd);
  }

  // If no expiry date is set, the coupon is always active
  if (!validUntilDate) {
    return { isExpired: false, remainingText: 'Ongoing Offer' };
  }

  const diffMs = validUntilDate.getTime() - now;
  if (diffMs <= 0) {
    return { isExpired: true, validUntilDate, remainingText: 'Expired' };
  }

  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  let remainingText = '';
  if (diffDays > 30) {
    const months = Math.floor(diffDays / 30);
    remainingText = `Valid for ${months} month${months > 1 ? 's' : ''}`;
  } else if (diffDays >= 7) {
    const weeks = Math.floor(diffDays / 7);
    remainingText = `Ends in ${weeks} week${weeks > 1 ? 's' : ''}`;
  } else if (diffDays >= 1) {
    remainingText = `Ends in ${diffDays} day${diffDays > 1 ? 's' : ''}`;
  } else {
    remainingText = `Ends in ${Math.max(1, diffHours)} hour${diffHours > 1 ? 's' : ''}`;
  }

  return { isExpired: false, validUntilDate, remainingText };
}

export async function GET() {
  try {
    const groq = `*[_type == "coupon"] | order(_createdAt asc) {
      _id,
      code,
      title,
      description,
      discountType,
      discountValue,
      minOrder,
      maxDiscount,
      isActive,
      validityType,
      durationValue,
      durationUnit,
      validFrom,
      validUntil,
      badgeText,
      isSingleUsePerUser,
      _createdAt
    }`;

    const raw = await client.fetch(groq);

    if (!Array.isArray(raw) || raw.length === 0) {
      return NextResponse.json({ coupons: DEFAULT_COUPONS });
    }

    const coupons: SanityCoupon[] = raw.map((item: any) => {
      const { isExpired, validUntilDate, remainingText } = calculateExpiryAndRemaining(item);
      const cleanCode = (item.code || '').trim().toUpperCase();

      return {
        id: item._id,
        code: cleanCode,
        title: item.title || `${cleanCode} Offer`,
        description: item.description || '',
        discountType: item.discountType || 'percent',
        discountValue: Number(item.discountValue) || 0,
        minOrder: Number(item.minOrder) || 0,
        maxDiscount: item.maxDiscount ? Number(item.maxDiscount) : undefined,
        isActive: item.isActive !== false,
        validityType: item.validityType || 'always',
        durationValue: item.durationValue,
        durationUnit: item.durationUnit,
        validFrom: item.validFrom,
        validUntil: validUntilDate ? validUntilDate.toISOString() : item.validUntil,
        badgeText: item.badgeText || (item.discountType === 'percent' ? `${item.discountValue}% OFF` : item.discountType === 'free_delivery' ? 'FREE DEL' : `₹${item.discountValue} OFF`),
        isSingleUsePerUser: item.isSingleUsePerUser !== false,
        isExpired,
        remainingText,
      };
    });

    return NextResponse.json({ coupons });
  } catch (err) {
    console.error('Failed to load coupons from Sanity:', err);
    return NextResponse.json({ coupons: DEFAULT_COUPONS });
  }
}
