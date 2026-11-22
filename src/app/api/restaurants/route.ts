import { NextResponse } from 'next/server';
import { client } from '@/sanity/lib/client';
import { urlForImage } from '@/sanity/lib/image';

export const revalidate = 60;
export const dynamic = 'force-dynamic';

export interface SanityRestaurantDish {
  id: string;
  name: string;
  dishTitle?: string;
  restaurantId: string;
  restaurantName: string;
  cuisine?: string;
  price: number;
  originalPrice?: number;
  stockCount?: number;
  rating?: string;
  ratingCount?: string;
  timing?: string;
  deliveryFee?: string;
  discountBadge?: string;
  isVeg: boolean;
  hasEgg?: boolean;
  description: string;
  image: string;
  mobileImage?: string;
  videoUrl?: string;
  displayOrder: number;
}

export interface SanityRestaurantItem {
  id: string;
  name: string;
  dishTitle?: string;
  restaurantId: string;
  restaurantName: string;
  cuisine: string;
  price: number;
  rating: string;
  ratingCount: string;
  timing: string;
  pickupTiming?: string;
  deliveryFee?: string;
  discountBadge?: string;
  tagType?: 'popular' | 'bestseller' | 'chef';
  tagLabel?: string;
  image: string;
  mobileImage?: string;
  videoUrl?: string;
  mobileVideoUrl?: string;
  description: string;
  displayOrder: number;
  menuItems?: SanityRestaurantDish[];
}

export async function GET() {
  try {
    const groq = `*[_type == "restaurant" && (isActive == true || !defined(isActive))] | order(displayOrder asc) {
      _id,
      name,
      slug,
      cuisine,
      price,
      rating,
      ratingCount,
      timing,
      pickupTiming,
      deliveryFee,
      discountBadge,
      tagType,
      image,
      mobileImage,
      "videoFileUrl": videoFile.asset->url,
      videoUrl,
      "mobileVideoFileUrl": mobileVideoFile.asset->url,
      mobileVideoUrl,
      description,
      displayOrder,
      "menuItems": *[_type == "foodItem" && (restaurantRef._ref == ^._id || restaurantName == ^.name) && (isAvailable == true || !defined(isAvailable))] | order(displayOrder asc) {
        _id,
        name,
        dishId,
        restaurantName,
        category,
        price,
        originalPrice,
        stockCount,
        isDiscountActive,
        discountStartsAt,
        discountEndsAt,
        badgeText,
        isVeg,
        hasEgg,
        description,
        image,
        mobileImage,
        "videoFileUrl": videoFile.asset->url,
        videoUrl,
        displayOrder,
        isAvailable
      }
    }`;

    const raw = await client.fetch(groq);

    if (!Array.isArray(raw) || raw.length === 0) {
      return NextResponse.json({ restaurants: [], source: 'empty' });
    }

    const restaurants: SanityRestaurantItem[] = raw.map((r: any, idx: number) => {
      let imageUrl = '';
      if (r.image?.asset) {
        try {
          imageUrl = urlForImage(r.image)?.width(600)?.height(450)?.fit('crop')?.auto('format')?.quality(80)?.url() || '';
        } catch { }
      }
      let mobileImageUrl = '';
      if (r.mobileImage?.asset) {
        try {
          mobileImageUrl = urlForImage(r.mobileImage)?.width(200)?.height(200)?.fit('crop')?.auto('format')?.quality(80)?.url() || '';
        } catch { }
      }

      const restId = r.slug?.current || r.name.toLowerCase().replace(/[^a-z0-9]/g, '-');

      const mappedMenuItems: SanityRestaurantDish[] = Array.isArray(r.menuItems)
        ? r.menuItems
            .filter((item: any) => item && (item.isAvailable === undefined || item.isAvailable === true))
            .map((item: any, itemIdx: number) => {
              let dishImg = '';
              if (item.image?.asset) {
                try {
                  dishImg = urlForImage(item.image)?.width(600)?.height(500)?.fit('crop')?.url() || '';
                } catch { }
              }
              let dishMobileImg = '';
              if (item.mobileImage?.asset) {
                try {
                  dishMobileImg = urlForImage(item.mobileImage)?.width(500)?.height(500)?.fit('crop')?.url() || '';
                } catch { }
              }
              const dishId = item.dishId || item._id;
              return {
                id: dishId,
                name: item.name || '',
                dishTitle: item.name || '',
                restaurantId: restId,
                restaurantName: item.restaurantName || r.name || 'Kitchen Brand',
                cuisine: item.category || r.cuisine || 'Gourmet',
                price: typeof item.price === 'number' ? item.price : 0,
                originalPrice: typeof item.originalPrice === 'number' ? item.originalPrice : undefined,
                stockCount: typeof item.stockCount === 'number' ? item.stockCount : 89,
                discountBadge: item.badgeText || undefined,
                isVeg: Boolean(item.isVeg),
                hasEgg: Boolean(item.hasEgg),
                description: item.description || '',
                image: dishImg || imageUrl || '/assets/dish-nori-clean.png',
                mobileImage: dishMobileImg || dishImg || mobileImageUrl || imageUrl || '/assets/dish-nori-clean.png',
                videoUrl: item.videoFileUrl || item.videoUrl || undefined,
                displayOrder: typeof item.displayOrder === 'number' ? item.displayOrder : itemIdx + 1,
              };
            })
        : [];

      return {
        id: restId,
        restaurantId: restId,
        name: r.name || 'Kitchen Brand',
        restaurantName: r.name || 'Kitchen Brand',
        dishTitle: r.dishTitle || undefined,
        cuisine: r.cuisine || 'Gourmet',
        price: typeof r.price === 'number' ? r.price : 250,
        rating: r.rating || '4.5',
        ratingCount: r.ratingCount || '1.5K+',
        timing: r.timing || '25–35 min',
        pickupTiming: r.pickupTiming || '15–20 min',
        deliveryFee: r.deliveryFee || '₹0 delivery',
        discountBadge: r.discountBadge || undefined,
        tagType: r.tagType === 'none' ? undefined : (r.tagType || 'popular'),
        tagLabel: r.tagType === 'bestseller' ? 'Bestseller' : r.tagType === 'chef' ? 'Chef Choice' : 'Popular near you',
        image: imageUrl || '/assets/restaurants/architecture-v2/nori-noodles-desktop.webp',
        mobileImage: mobileImageUrl || imageUrl || '/assets/restaurants/architecture-v2/nori-noodles-mobile.webp',
        videoUrl: r.videoFileUrl || r.videoUrl || undefined,
        mobileVideoUrl: r.mobileVideoFileUrl || r.mobileVideoUrl || r.videoFileUrl || r.videoUrl || undefined,
        description: r.description || '',
        displayOrder: typeof r.displayOrder === 'number' ? r.displayOrder : idx + 1,
        menuItems: mappedMenuItems,
      };
    });

    return NextResponse.json({ restaurants, source: 'sanity' });
  } catch (err) {
    console.error('Failed to fetch restaurants from Sanity:', err);
    return NextResponse.json({ restaurants: [], source: 'fallback', error: String(err) }, { status: 500 });
  }
}
