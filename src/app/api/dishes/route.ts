import { NextResponse } from 'next/server';
import { client } from '@/sanity/lib/client';
import { urlForImage } from '@/sanity/lib/image';

export const revalidate = 60;
export const dynamic = 'force-dynamic';

export interface SanityDishItem {
  id: string;
  dishTitle: string;
  restaurantName: string;
  price: number;
  originalPrice?: number;
  stockCount?: number;
  isVeg: boolean;
  badgeText: string;
  description: string;
  imageUrl: string;
  mobileImageUrl?: string;
  videoUrl?: string;
  mobileVideoUrl?: string;
}

export async function GET() {
  try {
    const groq = `*[_type == "dishHighlight" && (isAvailable == true || !defined(isAvailable))] | order(_createdAt asc) {
      _id,
      dishTitle,
      restaurantName,
      price,
      originalPrice,
      stockCount,
      isVeg,
      badgeText,
      description,
      image,
      mobileImage,
      "videoFileUrl": videoFile.asset->url,
      videoUrl,
      "mobileVideoFileUrl": mobileVideoFile.asset->url,
      mobileVideoUrl
    }`;

    const raw = await client.fetch(groq);
    if (!Array.isArray(raw)) {
      return NextResponse.json({ dishes: [] });
    }

    const dishes: SanityDishItem[] = raw.map((d: any) => {
      let imageUrl = '';
      if (d.image?.asset) {
        try {
          imageUrl = urlForImage(d.image)?.width(400)?.height(300)?.fit('crop')?.auto('format')?.quality(80)?.url() || '';
        } catch { }
      }
      let mobileImageUrl = '';
      if (d.mobileImage?.asset) {
        try {
          mobileImageUrl = urlForImage(d.mobileImage)?.width(250)?.height(250)?.fit('crop')?.auto('format')?.quality(80)?.url() || '';
        } catch { }
      }
      return {
        id: d._id,
        dishTitle: d.dishTitle || '',
        restaurantName: d.restaurantName || '',
        price: typeof d.price === 'number' ? d.price : 250,
        originalPrice: d.originalPrice,
        stockCount: typeof d.stockCount === 'number' ? d.stockCount : 89,
        isVeg: d.isVeg !== false,
        badgeText: d.badgeText || '',
        description: d.description || '',
        imageUrl,
        mobileImageUrl: mobileImageUrl || imageUrl,
        videoUrl: d.videoFileUrl || d.videoUrl || undefined,
        mobileVideoUrl: d.mobileVideoFileUrl || d.mobileVideoUrl || d.videoFileUrl || d.videoUrl || undefined,
      };
    });

    return NextResponse.json({ dishes });
  } catch (err) {
    console.error('Failed to fetch dishes from Sanity:', err);
    return NextResponse.json({ dishes: [] }, { status: 500 });
  }
}
