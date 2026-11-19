import { NextResponse } from 'next/server';
import { client } from '@/sanity/lib/client';
import { DEFAULT_HOME_SECTIONS } from '@/lib/cms-defaults';

export const revalidate = 30; // ISR cache for 30 seconds
export const dynamic = 'force-dynamic';

export type HomeSectionId = 'banners' | 'videoBanner' | 'categories' | 'restaurants' | 'curatedDishes' | 'referral';

export interface HomeSectionConfig {
  sectionId: HomeSectionId;
  enabled: boolean;
  customTitle?: string;
  mobileOrder?: number;
  desktopOrder?: number;
}

export async function GET() {
  try {
    const groq = `*[_type == "homepageLayout"] | order(_updatedAt desc)[0] {
      _id,
      title,
      sections[] {
        sectionId,
        enabled,
        mobileOrder,
        desktopOrder,
        customTitle
      }
    }`;

    const doc = await client.withConfig({ useCdn: false }).fetch(groq);

    if (doc?.sections && Array.isArray(doc.sections) && doc.sections.length > 0) {
      const validSections: HomeSectionConfig[] = doc.sections.map((sec: any) => ({
        sectionId: sec.sectionId,
        enabled: sec.enabled !== false,
        mobileOrder: typeof sec.mobileOrder === 'number' ? sec.mobileOrder : undefined,
        desktopOrder: typeof sec.desktopOrder === 'number' ? sec.desktopOrder : undefined,
        customTitle: sec.customTitle || undefined,
      }));
      return NextResponse.json({ sections: validSections, source: 'sanity' });
    }

    return NextResponse.json({ sections: DEFAULT_HOME_SECTIONS, source: 'default' });
  } catch (error) {
    console.error('Failed to fetch homepage layout from Sanity:', error);
    return NextResponse.json({ sections: DEFAULT_HOME_SECTIONS, source: 'fallback' });
  }
}
