import { createReadStream } from 'node:fs';
import { resolve } from 'node:path';
import { getCliClient } from 'sanity/cli';

const client = getCliClient({ apiVersion: '2026-11-01' });

async function main() {
  const mediaDir = resolve(process.cwd(), '../audit-output/homepage-media');
  const video = await client.assets.upload('file', createReadStream(resolve(mediaDir, 'desktop-clean.mp4')), { filename: 'fasoo-desktop-clean-1280x720.mp4', contentType: 'video/mp4' });
  const poster = await client.assets.upload('image', createReadStream(resolve(mediaDir, 'desktop-clean-poster.webp')), { filename: 'fasoo-desktop-clean-poster.webp' });
  await client.patch('homepage-video-banner').set({
    desktopVideo: { _type: 'file', asset: { _type: 'reference', _ref: video._id } },
    desktopPoster: { _type: 'image', asset: { _type: 'reference', _ref: poster._id } },
  }).setIfMissing({ textPlacement: 'inside', borderWidth: 0, borderColor: '#0A1068' }).commit();
  console.log(JSON.stringify({ desktopBytes: video.size, presentationControls: 'ready' }));
}

main().catch(error => { console.error(error); process.exitCode = 1; });
