import { createReadStream } from 'node:fs';
import { resolve } from 'node:path';
import { getCliClient } from 'sanity/cli';

const client = getCliClient({ apiVersion: '2026-11-01' });
const mediaDir = resolve(process.cwd(), '../audit-output/homepage-media');

async function main() {
  const desktop = await client.assets.upload('file', createReadStream(resolve(mediaDir, 'desktop.mp4')), { filename: 'fasoo-homepage-desktop-1280x720.mp4', contentType: 'video/mp4' });
  const mobile = await client.assets.upload('file', createReadStream(resolve(mediaDir, 'mobile.mp4')), { filename: 'fasoo-homepage-mobile-720x720.mp4', contentType: 'video/mp4' });
  const desktopPoster = await client.assets.upload('image', createReadStream(resolve(mediaDir, 'desktop-poster.webp')), { filename: 'fasoo-homepage-desktop-poster.webp' });
  const mobilePoster = await client.assets.upload('image', createReadStream(resolve(mediaDir, 'mobile-poster.webp')), { filename: 'fasoo-homepage-mobile-poster.webp' });
  await client.patch('homepage-video-banner').set({
    title: 'Order food with FASOO', mediaType: 'video', isActive: true,
    desktopVideo: { _type: 'file', asset: { _type: 'reference', _ref: desktop._id } },
    mobileVideo: { _type: 'file', asset: { _type: 'reference', _ref: mobile._id } },
    desktopPoster: { _type: 'image', asset: { _type: 'reference', _ref: desktopPoster._id } },
    mobilePoster: { _type: 'image', asset: { _type: 'reference', _ref: mobilePoster._id } },
  }).commit();

  const layouts = await client.fetch<Array<{ _id: string; _rev: string; sections: Array<{ _key: string; sectionId: string; enabled?: boolean }> }>>('*[_type == "homepageLayout"]{_id,_rev,sections}', {}, { perspective: 'raw' });
  for (const layout of layouts) {
    const section = layout.sections.find(row => row.sectionId === 'videoBanner') || { _key: 'sec_video_banner', _type: 'homeSection', sectionId: 'videoBanner', enabled: true };
    const sections = layout.sections.filter(row => row.sectionId !== 'videoBanner');
    const restaurantIndex = sections.findIndex(row => row.sectionId === 'restaurants');
    const curatedIndex = sections.findIndex(row => row.sectionId === 'curatedDishes');
    sections.splice(restaurantIndex >= 0 ? restaurantIndex + 1 : curatedIndex >= 0 ? curatedIndex : sections.length, 0, { ...section, enabled: true });
    await client.patch(layout._id).ifRevisionId(layout._rev).set({ sections }).commit();
  }
  console.log(JSON.stringify({ desktopBytes: desktop.size, mobileBytes: mobile.size, placement: 'restaurants → media banner → curated dishes' }));
}

main().catch(error => { console.error(error); process.exitCode = 1; });
