import { NextResponse } from 'next/server';
import { client } from '@/sanity/lib/client';
import { urlForImage } from '@/sanity/lib/image';

export const revalidate = 60;
export const dynamic = 'force-dynamic';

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
}

export async function GET() {
  try {
    const groq = `*[_type == "restaurant" && (isActive == true || !defined(isActive))] | order(displayOrder asc) {
      _id,
      name,
      slug,
      dishTitle,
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
      displayOrder
    }`;

    const raw = await client.fetch(groq);

    if (!Array.isArray(raw) || raw.length === 0) {
      return NextResponse.json({ restaurants: [], source: 'empty' });
    }

    const restaurants: SanityRestaurantItem[] = raw.map((r: any, idx: number) => {
      let imageUrl = '';
      if (r.image?.asset) {
        try {
          imageUrl = urlForImage(r.image)?.width(800)?.height(600)?.fit('crop')?.url() || '';
        } catch { }
      }
      let mobileImageUrl = '';
      if (r.mobileImage?.asset) {
        try {
          mobileImageUrl = urlForImage(r.mobileImage)?.width(500)?.height(500)?.fit('crop')?.url() || '';
        } catch { }
      }

      const restId = r.slug?.current || r.name.toLowerCase().replace(/[^a-z0-9]/g, '-');

      return {
        id: restId,
        restaurantId: restId,
        name: r.name || 'Kitchen Brand',
        restaurantName: r.name || 'Kitchen Brand',
        dishTitle: r.dishTitle || r.name,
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
        image: imageUrl || '/assets/dish-nori-clean.png',
        mobileImage: mobileImageUrl || imageUrl || '/assets/dish-nori-clean.png',
        videoUrl: r.videoFileUrl || r.videoUrl || undefined,
        mobileVideoUrl: r.mobileVideoFileUrl || r.mobileVideoUrl || r.videoFileUrl || r.videoUrl || undefined,
        description: r.description || '',
        displayOrder: typeof r.displayOrder === 'number' ? r.displayOrder : idx + 1,
      };
    });

    return NextResponse.json({ restaurants, source: 'sanity' });
  } catch (err) {
    console.error('Failed to fetch restaurants from Sanity:', err);
    return NextResponse.json({ restaurants: [], source: 'fallback', error: String(err) }, { status: 500 });
  }
}
