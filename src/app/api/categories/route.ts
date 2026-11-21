import { NextResponse } from 'next/server';
import { client } from '@/sanity/lib/client';
import { urlForImage } from '@/sanity/lib/image';

export const revalidate = 60; // ISR cache for 60 seconds
export const dynamic = 'force-dynamic';

export interface SanityCategoryItem {
  id: string;
  name: string;
  slug: string;
  placeCount: string;
  imageUrl: string;
  mobileImageUrl?: string;
  displayOrder: number;
}

export async function GET() {
  try {
    const groq = `*[_type == "category" && (isActive == true || !defined(isActive))] | order(displayOrder asc) {
      _id,
      name,
      slug,
      placeCount,
      image,
      mobileImage,
      displayOrder
    }`;

    const raw = await client.fetch(groq);

    if (!Array.isArray(raw) || raw.length === 0) {
      return NextResponse.json({ categories: [], source: 'empty' });
    }

    const categories: SanityCategoryItem[] = raw.map((cat: any) => {
      let imageUrl = '';
      if (cat.image?.asset) {
        try {
          imageUrl = urlForImage(cat.image)?.width(160)?.height(128)?.fit('crop')?.auto('format')?.quality(80)?.url() || '';
        } catch { }
      }
      let mobileImageUrl = '';
      if (cat.mobileImage?.asset) {
        try {
          mobileImageUrl = urlForImage(cat.mobileImage)?.width(122)?.height(102)?.fit('crop')?.auto('format')?.quality(80)?.url() || '';
        } catch { }
      }
      const rawCount = typeof cat.placeCount === 'string' ? cat.placeCount.trim() : '';
      return {
        id: cat._id,
        name: cat.name,
        slug: cat.slug?.current || cat.name.toLowerCase().replace(/\s+/g, '-'),
        placeCount: rawCount,
        imageUrl,
        mobileImageUrl: mobileImageUrl || imageUrl,
        displayOrder: cat.displayOrder ?? 99,
      };
    });

    return NextResponse.json({ categories, source: 'sanity' });
  } catch (error) {
    console.error('Failed to fetch categories from Sanity:', error);
    return NextResponse.json({ categories: [], source: 'fallback', error: String(error) }, { status: 500 });
  }
}
