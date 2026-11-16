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
  isVeg: boolean;
  badgeText: string;
  description: string;
  imageUrl: string;
}

export async function GET() {
  try {
    const groq = `*[_type == "dishHighlight" && (isAvailable == true || !defined(isAvailable))] | order(_createdAt asc) {
      _id,
      dishTitle,
      restaurantName,
      price,
      originalPrice,
      isVeg,
      badgeText,
      description,
      image
    }`;

    const raw = await client.fetch(groq);
    if (!Array.isArray(raw)) {
      return NextResponse.json({ dishes: [] });
    }

    const dishes: SanityDishItem[] = raw.map((d: any) => {
      let imageUrl = '';
      if (d.image?.asset) {
        try {
          imageUrl = urlForImage(d.image)?.width(400)?.height(300)?.fit('crop')?.url() || '';
        } catch { }
      }
      return {
        id: d._id,
        dishTitle: d.dishTitle || '',
        restaurantName: d.restaurantName || '',
        price: typeof d.price === 'number' ? d.price : 250,
        originalPrice: d.originalPrice,
        isVeg: d.isVeg !== false,
        badgeText: d.badgeText || '',
        description: d.description || '',
        imageUrl,
      };
    });

    return NextResponse.json({ dishes });
  } catch (err) {
    console.error('Failed to fetch dishes from Sanity:', err);
    return NextResponse.json({ dishes: [] }, { status: 500 });
  }
}
