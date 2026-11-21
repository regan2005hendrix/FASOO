import 'server-only';
import { unstable_cache } from 'next/cache';
import { GET as banners } from '@/app/api/banners/route';
import { GET as categories } from '@/app/api/categories/route';
import { GET as restaurants } from '@/app/api/restaurants/route';
import { GET as layout } from '@/app/api/layout/route';
import { GET as dishes } from '@/app/api/dishes/route';
import { GET as video } from '@/app/api/video-banner/route';
import { GET as coupons } from '@/app/api/coupons/route';
import { GET as prices } from '@/app/api/prices/route';
import { projectId, dataset, apiVersion } from '@/sanity/env';
import type { HomepageContent } from './homepage-content-types';

// Reuse the public API serializers directly: no loopback HTTP requests, credentials,
// customer data, or duplicated Sanity queries. Cache each public result for 30s.
function cachedPublicData<K extends keyof HomepageContent>(
  key: K, resolve: () => Promise<Response>, field: string,
) {
  return unstable_cache(async (): Promise<HomepageContent[K]> => {
    const response = await resolve();
    if (!response.ok) throw new Error(`Public homepage content unavailable: ${key}`);
    const data = await response.json();
    return data[field];
  }, ['homepage-public-v2', projectId, dataset, apiVersion, key], { revalidate: 30 });
}

const loaders = {
  banners: cachedPublicData('banners', banners, 'banners'),
  categories: cachedPublicData('categories', categories, 'categories'),
  restaurants: cachedPublicData('restaurants', restaurants, 'restaurants'),
  sections: cachedPublicData('sections', layout, 'sections'),
  dishes: cachedPublicData('dishes', dishes, 'dishes'),
  video: cachedPublicData('video', video, 'banner'),
  coupons: cachedPublicData('coupons', coupons, 'coupons'),
  prices: cachedPublicData('prices', prices, 'overrides'),
};

export async function getHomepageContent(): Promise<HomepageContent> {
  const entries = await Promise.all(Object.entries(loaders).map(async ([key, load]) => {
    try { return [key, await load()] as const; }
    catch { return [key, undefined] as const; } // Keep existing client retry/fallback.
  }));
  return Object.fromEntries(entries);
}
