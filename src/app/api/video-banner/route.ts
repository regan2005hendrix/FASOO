import { NextResponse } from 'next/server';
import { client } from '@/sanity/lib/client';
import { urlForImage } from '@/sanity/lib/image';
import type { HomepageVideo } from '@/lib/homepageVideo';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const doc = await client.withConfig({ useCdn: false }).fetch(`*[_type == "videoBanner" && isActive == true] | order(_updatedAt desc)[0] {
      title, mediaType, desktopImage, mobileImage, headline, subtitle, ctaText, ctaLink, desktopPoster, mobilePoster,
      textPlacement, borderWidth, borderColor, customBorderColor,
      "desktopVideoUrl": desktopVideo.asset->url,
      "mobileVideoUrl": mobileVideo.asset->url
    }`);
    const hasMedia = doc && (doc.mediaType === 'image' ? doc.desktopImage || doc.mobileImage : doc.desktopVideoUrl || doc.mobileVideoUrl);
    const banner: HomepageVideo | null = hasMedia ? {
      mediaType: doc.mediaType === 'image' ? 'image' : 'video',
      desktopImageUrl: doc.desktopImage ? urlForImage(doc.desktopImage).width(1920).auto('format').quality(80).url() : null,
      mobileImageUrl: doc.mobileImage ? urlForImage(doc.mobileImage).width(640).auto('format').quality(75).url() : null,
      title: doc.title || 'Featured video',
      textPlacement: doc.textPlacement === 'below' ? 'below' : 'inside',
      borderWidth: typeof doc.borderWidth === 'number' ? Math.min(12, Math.max(0, Math.round(doc.borderWidth))) : 0,
      borderColor: /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(doc.borderColor === 'custom' ? doc.customBorderColor || '' : doc.borderColor || '') ? (doc.borderColor === 'custom' ? doc.customBorderColor : doc.borderColor) : '#0A1068',
      desktopVideoUrl: doc.desktopVideoUrl || null,
      mobileVideoUrl: doc.mobileVideoUrl || null,
      desktopPosterUrl: doc.desktopPoster ? urlForImage(doc.desktopPoster).width(1920).auto('format').quality(80).url() : null,
      mobilePosterUrl: doc.mobilePoster ? urlForImage(doc.mobilePoster).width(480).auto('format').quality(75).url() : null,
      headline: doc.headline, subtitle: doc.subtitle, ctaText: doc.ctaText,
      ctaLink: typeof doc.ctaLink === 'string' && (/^\/(?!\/)/.test(doc.ctaLink) || /^https:\/\//.test(doc.ctaLink)) ? doc.ctaLink : undefined,
    } : null;
    return NextResponse.json({ banner, source: 'sanity' }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Failed to load homepage video:', error);
    return NextResponse.json({ banner: null, source: 'unavailable' }, { status: 503 });
  }
}
