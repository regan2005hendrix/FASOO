import { NextResponse } from 'next/server';
import { client } from '@/sanity/lib/client';

export const revalidate = 30; // ISR cache for 30 seconds
export const dynamic = 'force-dynamic';

export type HomeSectionId = 'banners' | 'categories' | 'restaurants' | 'curatedDishes' | 'referral';

export interface HomeSectionConfig {
  sectionId: HomeSectionId;
  enabled: boolean;
  customTitle?: string;
}

export const DEFAULT_HOME_SECTIONS: HomeSectionConfig[] = [
  { sectionId: 'banners', enabled: true },
  { sectionId: 'categories', enabled: true },
  { sectionId: 'restaurants', enabled: true },
  { sectionId: 'curatedDishes', enabled: true },
  { sectionId: 'referral', enabled: true },
];

export async function GET() {
  try {
    const groq = `*[_type == "homepageLayout"] | order(_updatedAt desc)[0] {
      _id,
      title,
      sections[] {
        sectionId,
        enabled,
        customTitle
      }
    }`;

    const doc = await client.fetch(groq);

    if (doc?.sections && Array.isArray(doc.sections) && doc.sections.length > 0) {
      const validSections: HomeSectionConfig[] = doc.sections.map((sec: any) => ({
        sectionId: sec.sectionId,
        enabled: sec.enabled !== false,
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
