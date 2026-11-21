import { NextResponse } from 'next/server';
import { client } from '@/sanity/lib/client';
import { urlForImage } from '@/sanity/lib/image';
import { DEFAULT_BANNER } from '@/lib/cms-defaults';

export const revalidate = 30; // ISR cache for 30 seconds
export const dynamic = 'force-dynamic';

export interface SanityBannerSlide {
  _id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  ratingText?: string;
  bannerLayout?: 'split' | 'full';
  hideText?: boolean;
  textPosition?: 'center-left' | 'top-left' | 'bottom-left' | 'center' | 'top-center' | 'bottom-center' | 'center-right' | 'top-right' | 'bottom-right';
  btnStyle?: 'pill' | 'rounded' | 'square' | 'textOnly';
  btnSize?: 'sm' | 'md' | 'lg';
  btnColor?: 'auto' | 'lime' | 'navy' | 'white' | 'dark' | 'red' | 'orange' | 'custom';
  btnCustomBgColor?: string;
  btnCustomTextColor?: string;
  imageBlendMode?: 'feather' | 'ambient' | 'screen' | 'multiply' | 'framed' | 'none';
  mediaType: 'image' | 'video';
  imageUrl: string | null;
  mobileImageUrl?: string | null;
  videoUrl: string | null;
  mobileVideoUrl?: string | null;
  theme: 'black' | 'gold' | 'navy' | 'emerald' | 'crimson' | 'orange' | 'purple' | 'dark' | 'custom';
  customBgColor?: string;
  textColor: 'dark' | 'white';
  ctaText: string;
  ctaLink: string;
  displayOrder: number;
}

export async function GET() {
  try {
    const groq = `*[_type == "banner" && (isActive == true || !defined(isActive))] | order(displayOrder asc) {
      _id,
      title,
      subtitle,
      badgeText,
      ratingText,
      bannerLayout,
      hideText,
      textPosition,
      btnStyle,
      btnSize,
      btnColor,
      btnCustomBgColor,
      btnCustomTextColor,
      imageBlendMode,
      mediaType,
      image,
      mobileImage,
      "videoFileUrl": videoFile.asset->url,
      videoUrl,
      "mobileVideoFileUrl": mobileVideoFile.asset->url,
      mobileVideoUrl,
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
          resolvedImageUrl = urlForImage(doc.image).width(800).auto('format').quality(80).url();
        } catch {
          resolvedImageUrl = null;
        }
      }

      let resolvedMobileImageUrl: string | null = null;
      if (doc.mobileImage) {
        try {
          resolvedMobileImageUrl = urlForImage(doc.mobileImage).width(450).auto('format').quality(80).url();
        } catch {
          resolvedMobileImageUrl = null;
        }
      } else if (doc.image) {
        try {
          resolvedMobileImageUrl = urlForImage(doc.image).width(450).auto('format').quality(80).url();
        } catch {
          resolvedMobileImageUrl = null;
        }
      }

      const effectiveTheme = doc.customBgColor ? 'custom' : (doc.theme || 'black');
      const effectiveTextColor = doc.textColor || (effectiveTheme === 'gold' ? 'dark' : 'white');

      return {
        _id: doc._id || `banner-${idx}`,
        title: doc.title || '',
        subtitle: doc.subtitle || '',
        badgeText: doc.badgeText || '',
        ratingText: doc.ratingText && doc.ratingText.trim() ? doc.ratingText.trim() : undefined,
        bannerLayout: doc.bannerLayout || 'split',
        hideText: Boolean(doc.hideText),
        textPosition: doc.textPosition || 'center-left',
        btnStyle: doc.btnStyle || 'pill',
        btnSize: doc.btnSize || 'md',
        btnColor: doc.btnColor || 'auto',
        btnCustomBgColor: doc.btnCustomBgColor || undefined,
        btnCustomTextColor: doc.btnCustomTextColor || undefined,
        imageBlendMode: doc.imageBlendMode || 'feather',
        mediaType: doc.mediaType === 'video' ? 'video' : 'image',
        imageUrl: resolvedImageUrl,
        mobileImageUrl: resolvedMobileImageUrl,
        videoUrl: doc.videoFileUrl || doc.videoUrl || null,
        mobileVideoUrl: doc.mobileVideoFileUrl || doc.mobileVideoUrl || null,
        theme: effectiveTheme,
        customBgColor: doc.customBgColor || undefined,
        textColor: effectiveTextColor,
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
