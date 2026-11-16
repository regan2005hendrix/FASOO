import { NextResponse } from 'next/server';
import { client } from '@/sanity/lib/client';
import { urlForImage } from '@/sanity/lib/image';

export const revalidate = 30; // ISR cache for 30 seconds
export const dynamic = 'force-dynamic'; // Ensure fresh fetch on each request if needed

export interface SanityBannerSlide {
  _id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  ratingText?: string;
  mediaType: 'image' | 'video';
  imageUrl: string | null;
  videoUrl: string | null;
  theme: 'gold' | 'navy' | 'emerald' | 'crimson' | 'dark' | 'custom';
  customBgColor?: string;
  textColor: 'dark' | 'white';
  ctaText: string;
  ctaLink: string;
  displayOrder: number;
}

const DEFAULT_BANNER: SanityBannerSlide = {
  _id: 'default-hero-spaghetti',
  title: 'Up to 40% off dinner!',
  subtitle: "Handpicked offers from Bandra West's top kitchens delivered in under 35 minutes.",
  badgeText: 'LIMITED-TIME OFFER',
  ratingText: "4.9 Rated Chef's Special Dish",
  mediaType: 'image',
  imageUrl: '/assets/hero-dish-clean.webp',
  videoUrl: null,
  theme: 'gold',
  textColor: 'dark',
  ctaText: "Order Chef's Spaghetti Special",
  ctaLink: '/?dish=spaghetti',
  displayOrder: 99,
};

export async function GET() {
  try {
    const groq = `*[_type == "banner" && (isActive == true || !defined(isActive))] | order(displayOrder asc) {
      _id,
      title,
      subtitle,
      badgeText,
      ratingText,
      mediaType,
      image,
      "videoFileUrl": videoFile.asset->url,
      videoUrl,
      theme,
      customBgColor,
      textColor,
      ctaText,
      ctaLink,
      displayOrder,
      isActive
    }`;

    const rawDocs = await client.fetch(groq);

    const formatted: SanityBannerSlide[] = (rawDocs || []).map((doc: any, idx: number) => {
      let resolvedImageUrl: string | null = null;
      if (doc.image) {
        try {
          resolvedImageUrl = urlForImage(doc.image).url();
        } catch {
          resolvedImageUrl = null;
        }
      }

      return {
        _id: doc._id || `banner-${idx}`,
        title: doc.title || 'Special Promotion',
        subtitle: doc.subtitle || '',
        badgeText: doc.badgeText || 'LIMITED-TIME OFFER',
        ratingText: doc.ratingText || undefined,
        mediaType: doc.mediaType === 'video' ? 'video' : 'image',
        imageUrl: resolvedImageUrl,
        videoUrl: doc.videoFileUrl || doc.videoUrl || null,
        theme: doc.theme || 'gold',
        customBgColor: doc.customBgColor || undefined,
        textColor: doc.textColor || 'dark',
        ctaText: doc.ctaText || 'Order Now',
        ctaLink: doc.ctaLink || '/',
        displayOrder: typeof doc.displayOrder === 'number' ? doc.displayOrder : idx + 1,
      };
    });

    const slides = formatted.length > 0 ? formatted : [DEFAULT_BANNER];
    if (slides.length === 1) {
      slides.push(DEFAULT_BANNER);
    }

    return NextResponse.json({ banners: slides }, { status: 200 });
  } catch (error) {
    console.error('Failed to fetch banners from Sanity:', error);
    return NextResponse.json(
      { banners: [DEFAULT_BANNER] },
      { status: 200 }
    );
  }
}
