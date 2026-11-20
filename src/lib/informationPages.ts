import { cache } from 'react';
import type { Metadata } from 'next';
import { client } from '@/sanity/lib/client';
import savedPages from '@/content/information-pages.json';
import savedChrome from '@/content/information-chrome.json';

export type InformationPageKey = 'privacy' | 'terms' | 'refunds' | 'hygiene' | 'security' | 'support' | 'partner';
export interface PageTextBlock {
  _key: string; _type: 'block'; style?: string; listItem?: 'bullet' | 'number'; level?: number;
  children: Array<{_key:string; text:string; marks?:string[]}>;
  markDefs?: Array<{_key:string; _type:string; href?:string}>;
}
export interface PageComponent {
  _key:string; _type:'textSection'|'featureGrid'|'faqSection'|'contactSection'|'partnerApplication'; enabled?:boolean;
  title?:string; body?:PageTextBlock[]; buttonLabel?:string; buttonLink?:string;
  cards?:Array<{_key:string;title:string;description:string;tone?:string;icon?:string}>;
  items?:Array<{_key:string;question:string;answer:PageTextBlock[]}>;
  copy?:Array<{_key:string;key:string;label:string;value:string}>;
}
export interface InformationPageData {
  _id:string; pageKey:InformationPageKey; title:string; badge?:string; subtitle?:string;
  seoTitle?:string;seoDescription?:string;showFooterLinks?:boolean;components:PageComponent[];
}
export interface InformationChrome {
  brandName:string;brandTagline:string;homeLabel:string;copyright:string;
  footerLinks:Array<{_key:string;label:string;href:string}>;
}
export const DEFAULT_INFORMATION_CHROME: InformationChrome = savedChrome;
const defaults = savedPages as unknown as Record<InformationPageKey, InformationPageData>;

// React cache shares this lookup between page rendering and metadata in one request.
// Published content is fetched fresh, so a Studio publish needs no website deployment.
export const getInformationPage = cache(async (key:InformationPageKey):Promise<InformationPageData> => {
  try {
    const doc = await client.withConfig({useCdn:false,perspective:'published'}).fetch<InformationPageData|null>(
      '*[_id == $id && _type == "informationPage"][0]',{id:`site-page-${key}`},{cache:'no-store'}
    );
    return doc ? {...defaults[key],...doc} : defaults[key];
  } catch(error) { console.error('Could not load information page', key, error);return defaults[key]; }
});
export const getInformationChrome = cache(async ():Promise<InformationChrome> => {
  try {
    const doc = await client.withConfig({useCdn:false,perspective:'published'}).fetch<InformationChrome|null>(
      '*[_id == "information-page-chrome"][0]',{},{cache:'no-store'}
    );
    return {...DEFAULT_INFORMATION_CHROME,...doc};
  } catch(error) {console.error('Could not load information page header/footer',error);return DEFAULT_INFORMATION_CHROME;}
});

export async function informationMetadata(key:InformationPageKey):Promise<Metadata> {
  const page = await getInformationPage(key);
  const title = page.seoTitle || page.title;
  const description = page.seoDescription || page.subtitle || page.title;
  return {title,description,alternates:{canonical:`/${key}`},
    openGraph:{title:`${title} | FASOO`,description,url:`/${key}`,type:'website',images:[{url:'/assets/hero-banner-perfect.png',width:1200,height:630,alt:page.title}]},
    twitter:{card:'summary_large_image',title:`${title} | FASOO`,description,images:['/assets/hero-banner-perfect.png']},
  };
}

export function safePageHref(href?:string):string {
  return href && /^(\/(?![\/\\])|https?:\/\/|mailto:|tel:|#)/.test(href) ? href : '#';
}
