import { NextResponse } from 'next/server';
import { client } from '@/sanity/lib/client';
import { urlForImage } from '@/sanity/lib/image';
import type { HomepageVideo } from '@/lib/homepageVideo';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const doc = await client.withConfig({ useCdn: false }).fetch(`*[_type == "videoBanner" && isActive == true] | order(_updatedAt desc)[0] {
      title, headline, subtitle, ctaText, ctaLink, desktopPoster, mobilePoster,
      "desktopVideoUrl": desktopVideo.asset->url,
      "mobileVideoUrl": mobileVideo.asset->url
    }`);
    const banner: HomepageVideo | null = doc && (doc.desktopVideoUrl || doc.mobileVideoUrl) ? {
      title: doc.title || 'Featured video',
      desktopVideoUrl: doc.desktopVideoUrl || null,
      mobileVideoUrl: doc.mobileVideoUrl || null,
      desktopPosterUrl: doc.desktopPoster ? urlForImage(doc.desktopPoster).width(1920).url() : null,
      mobilePosterUrl: doc.mobilePoster ? urlForImage(doc.mobilePoster).width(1080).url() : null,
      headline: doc.headline, subtitle: doc.subtitle, ctaText: doc.ctaText,
      ctaLink: typeof doc.ctaLink === 'string' && (/^\/(?!\/)/.test(doc.ctaLink) || /^https:\/\//.test(doc.ctaLink)) ? doc.ctaLink : undefined,
    } : null;
    return NextResponse.json({ banner, source: 'sanity' }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Failed to load homepage video:', error);
    return NextResponse.json({ banner: null, source: 'unavailable' }, { status: 503 });
  }
}
