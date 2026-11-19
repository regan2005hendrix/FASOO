import { defineField, defineType } from 'sanity';

export const videoBannerType = defineType({
  name: 'videoBanner',
  title: 'Homepage Video Banner',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Video Description / Accessible Label', type: 'string', validation: rule => rule.required() }),
    defineField({ name: 'isActive', title: 'Show on Homepage', type: 'boolean', initialValue: false,
      description: 'Upload a video before enabling. Position this component in Homepage Layout & Component Order.' }),
    defineField({ name: 'desktopVideo', title: 'Desktop Video — 1920 × 1080 px (16:9)', type: 'file', options: { accept: 'video/mp4,video/webm' },
      description: 'MP4 (H.264) recommended. Use a short 6–15 second loop, ideally under 8 MB.' }),
    defineField({ name: 'mobileVideo', title: 'Mobile Video — 1080 × 1080 px (Square)', type: 'file', options: { accept: 'video/mp4,video/webm' },
      description: 'Square mobile version, ideally under 4 MB. Desktop video is cropped to square if this is empty.' }),
    defineField({ name: 'desktopPoster', title: 'Desktop Poster — 1920 × 1080 px', type: 'image', options: { hotspot: true }, description: 'Shown before playback, if playback fails, or when reduced motion is enabled.' }),
    defineField({ name: 'mobilePoster', title: 'Mobile Poster — 1080 × 1080 px', type: 'image', options: { hotspot: true } }),
    defineField({ name: 'headline', title: 'Optional Headline Overlay', type: 'string' }),
    defineField({ name: 'subtitle', title: 'Optional Subtitle', type: 'text', rows: 2 }),
    defineField({ name: 'ctaText', title: 'Optional Button Label', type: 'string' }),
    defineField({ name: 'ctaLink', title: 'Button Destination', type: 'string', description: 'A site path such as /?category=Pasta, or an https:// URL.',
      validation: rule => rule.custom(value => !value || /^\/(?!\/)/.test(value) || /^https:\/\//.test(value) ? true : 'Use a site path starting with / or an https:// URL.') }),
  ],
  validation: rule => rule.custom(doc => doc?.isActive && !(doc.desktopVideo as { asset?: unknown } | undefined)?.asset && !(doc.mobileVideo as { asset?: unknown } | undefined)?.asset ? 'Upload a desktop or mobile video before enabling the banner.' : true),
  preview: { select: { title: 'title', media: 'desktopPoster', active: 'isActive' }, prepare: ({ title, media, active }) => ({ title, media, subtitle: active ? 'Enabled on homepage' : 'Hidden — ready for video upload' }) },
});
