import { getCliClient } from 'sanity/cli';

const client = getCliClient({ apiVersion: '2026-11-01' });

async function main() {
  await client.createIfNotExists({
    _id: 'homepage-video-banner',
    _type: 'videoBanner',
    title: 'Homepage Food Video',
    isActive: false,
  });
  // Keep both published and existing draft layouts in sync without replacing other sections.
  const layouts = await client.fetch<Array<{ _id: string; _rev: string; sections?: Array<{ _key: string; sectionId: string }> }>>(
    '*[_type == "homepageLayout"]{_id,_rev,sections}', {}, { perspective: 'raw' }
  );
  for (const layout of layouts) {
    if (layout.sections?.some(section => section.sectionId === 'videoBanner')) continue;
    const section = { _key: 'sec_video_banner', _type: 'homeSection', sectionId: 'videoBanner', enabled: true };
    const restaurant = layout.sections?.find(item => item.sectionId === 'restaurants');
    const patch = client.patch(layout._id).ifRevisionId(layout._rev).setIfMissing({ sections: [] });
    if (restaurant) patch.insert('after', `sections[_key=="${restaurant._key}"]`, [section]);
    else patch.append('sections', [section]);
    await patch.commit();
  }
  console.log('Video banner entry is ready; homepage layouts include the video section.');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
