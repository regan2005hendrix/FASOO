import { NextResponse } from 'next/server';
import { client } from '@/sanity/lib/client';

export const revalidate = 60;
export const dynamic = 'force-dynamic';

export interface FoodPriceOverride {
  id: string;
  dishId: string;
  name: string;
  restaurantName: string;
  price: number;
  originalPrice?: number;
  hasActiveDiscount: boolean;
  discountDurationType?: 'always' | 'duration' | 'date_range';
  discountEndsAt?: string;
  isExpired?: boolean;
  remainingText?: string;
  badgeText?: string;
  isAvailable: boolean;
  imageUrl?: string;
  mobileImageUrl?: string;
  videoUrl?: string;
  mobileVideoUrl?: string;
}

function computeDiscountExpiry(item: any): {
  activePrice: number;
  originalPrice?: number;
  hasActiveDiscount: boolean;
  discountEndsAt?: string;
  isExpired: boolean;
  remainingText: string;
} {
  const now = Date.now();
  const sellingPrice = Number(item.price) || 0;
  const originalPrice = item.originalPrice ? Number(item.originalPrice) : undefined;
  const isManuallyActive = item.isDiscountActive !== false;

  // If there's no original price or selling price is >= original price, it's just regular price
  if (!originalPrice || sellingPrice >= originalPrice) {
    return {
      activePrice: sellingPrice,
      originalPrice,
      hasActiveDiscount: false,
      isExpired: false,
      remainingText: '',
    };
  }

  // If manual switch is OFF, revert immediately to original price
  if (!isManuallyActive) {
    return {
      activePrice: originalPrice,
      originalPrice,
      hasActiveDiscount: false,
      isExpired: true,
      remainingText: 'Discount disabled',
    };
  }

  // If discount starts in the future, price is originalPrice
  if (item.discountStartsAt && new Date(item.discountStartsAt).getTime() > now) {
    return {
      activePrice: originalPrice,
      originalPrice,
      hasActiveDiscount: false,
      isExpired: false,
      remainingText: 'Upcoming offer',
    };
  }

  // Check timed duration
  let discountEndsAtDate: Date | undefined;

  if (item.discountEndsAt) {
    discountEndsAtDate = new Date(item.discountEndsAt);
  } else if (item.discountDurationType === 'duration' && item.durationValue && item.durationUnit) {
    const startMs = item.discountStartsAt ? new Date(item.discountStartsAt).getTime() : new Date(item._createdAt).getTime();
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
    discountEndsAtDate = new Date(startMs + msToAdd);
  }

  // Always active discount if no end date
  if (!discountEndsAtDate) {
    return {
      activePrice: sellingPrice,
      originalPrice,
      hasActiveDiscount: true,
      isExpired: false,
      remainingText: 'Ongoing Offer',
    };
  }

  const diffMs = discountEndsAtDate.getTime() - now;
  // Expired discount: REVERT to original price!
  if (diffMs <= 0) {
    return {
      activePrice: originalPrice,
      originalPrice,
      hasActiveDiscount: false,
      discountEndsAt: discountEndsAtDate.toISOString(),
      isExpired: true,
      remainingText: 'Special Price Ended',
    };
  }

  // Active timed discount
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  let remainingText = '';
  if (diffDays > 30) {
    const months = Math.floor(diffDays / 30);
    remainingText = `Special price for ${months} month${months > 1 ? 's' : ''}`;
  } else if (diffDays >= 7) {
    const weeks = Math.floor(diffDays / 7);
    remainingText = `Special price for ${weeks} week${weeks > 1 ? 's' : ''}`;
  } else if (diffDays >= 1) {
    remainingText = `Ends in ${diffDays} day${diffDays > 1 ? 's' : ''}`;
  } else {
    remainingText = `Ends in ${Math.max(1, diffHours)} hour${diffHours > 1 ? 's' : ''}`;
  }

  return {
    activePrice: sellingPrice,
    originalPrice,
    hasActiveDiscount: true,
    discountEndsAt: discountEndsAtDate.toISOString(),
    isExpired: false,
    remainingText,
  };
}

export async function GET() {
  try {
    const groq = `*[_type in ["foodItem", "dishHighlight"]] | order(_createdAt asc) {
      _id,
      _type,
      name,
      dishTitle,
      dishId,
      restaurantName,
      price,
      originalPrice,
      isDiscountActive,
      discountDurationType,
      durationValue,
      durationUnit,
      discountStartsAt,
      discountEndsAt,
      badgeText,
      isAvailable,
      "imageUrl": image.asset->url,
      "mobileImageUrl": mobileImage.asset->url,
      "videoFileUrl": videoFile.asset->url,
      videoUrl,
      "mobileVideoFileUrl": mobileVideoFile.asset->url,
      mobileVideoUrl,
      _createdAt
    }`;

    const raw = await client.fetch(groq);

    if (!Array.isArray(raw)) {
      return NextResponse.json({ overrides: {}, items: [] });
    }

    const overrides: Record<string, FoodPriceOverride> = {};
    const items: FoodPriceOverride[] = [];

    for (const d of raw) {
      const computed = computeDiscountExpiry(d);
      const dishIdentifier = d.dishId || d._id;
      const title = d.name || d.dishTitle || '';

      const overrideItem: FoodPriceOverride = {
        id: d._id,
        dishId: dishIdentifier,
        name: title,
        restaurantName: d.restaurantName || '',
        price: computed.activePrice,
        originalPrice: computed.originalPrice,
        hasActiveDiscount: computed.hasActiveDiscount,
        discountDurationType: d.discountDurationType || 'always',
        discountEndsAt: computed.discountEndsAt,
        isExpired: computed.isExpired,
        remainingText: computed.remainingText,
        badgeText: d.badgeText || (computed.hasActiveDiscount && computed.originalPrice ? `SAVE ₹${computed.originalPrice - computed.activePrice}` : ''),
        isAvailable: d.isAvailable !== false,
        imageUrl: d.imageUrl || undefined,
        mobileImageUrl: d.mobileImageUrl || d.imageUrl || undefined,
        videoUrl: d.videoFileUrl || d.videoUrl || undefined,
        mobileVideoUrl: d.mobileVideoFileUrl || d.mobileVideoUrl || d.videoFileUrl || d.videoUrl || undefined,
      };

      items.push(overrideItem);
      // Map by exact dishId
      if (dishIdentifier) {
        overrides[dishIdentifier] = overrideItem;
      }
      // Also map by lowercase slugified name for flexible matching across components
      if (title) {
        const slugKey = title.toLowerCase().replace(/[^a-z0-9]/g, '-');
        overrides[slugKey] = overrideItem;
      }
    }

    return NextResponse.json({ overrides, items });
  } catch (err) {
    console.error('Failed to load food prices from Sanity:', err);
    return NextResponse.json({ overrides: {}, items: [] });
  }
}
