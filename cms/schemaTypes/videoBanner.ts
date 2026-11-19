import { defineField, defineType } from 'sanity';

export const videoBannerType = defineType({
  name: 'videoBanner',
  title: 'Homepage Media Banner (Video / Image)',
  type: 'document',
  fields: [
    defineField({ name: 'title', title: 'Media Description / Accessible Label', type: 'string', validation: rule => rule.required() }),
    defineField({ name: 'mediaType', title: 'Display Image or Video', type: 'string', initialValue: 'video', options: { list: [{title: 'Video', value: 'video'}, {title: 'Image', value: 'image'}], layout: 'radio' } }),
    defineField({ name: 'desktopImage', title: 'Desktop Image — 1920 × 1080 px', type: 'image', options: {hotspot: true}, hidden: ({parent}) => parent?.mediaType !== 'image' }),
    defineField({ name: 'mobileImage', title: 'Mobile Image — 1080 × 1080 px', type: 'image', options: {hotspot: true}, hidden: ({parent}) => parent?.mediaType !== 'image' }),
    defineField({ name: 'isActive', title: 'Show on Homepage', type: 'boolean', initialValue: false,
      description: 'Upload the selected image or video before enabling. Position this component in Homepage Layout & Component Order.' }),
    defineField({ name: 'desktopVideo', title: 'Desktop Video — 1920 × 1080 px (16:9)', type: 'file', options: { accept: 'video/mp4,video/webm' },
      description: 'MP4 (H.264) recommended. Use a short 6–15 second loop, ideally under 8 MB.' }),
    defineField({ name: 'mobileVideo', title: 'Mobile Video — 1080 × 1080 px (Square)', type: 'file', options: { accept: 'video/mp4,video/webm' },
      description: 'Square mobile version, ideally under 4 MB. Desktop video is cropped to square if this is empty.' }),
    defineField({ name: 'desktopPoster', title: 'Desktop Poster — 1920 × 1080 px', type: 'image', options: { hotspot: true }, description: 'Shown before playback, if playback fails, or when reduced motion is enabled.' }),
    defineField({ name: 'mobilePoster', title: 'Mobile Poster — 1080 × 1080 px', type: 'image', options: { hotspot: true } }),
    defineField({ name: 'textPlacement', title: 'Text & Button Position', type: 'string', initialValue: 'inside', options: { list: [{title: 'Inside the video / image', value: 'inside'}, {title: 'Below the video / image', value: 'below'}], layout: 'radio' } }),
    defineField({ name: 'borderWidth', title: 'Border Thickness', type: 'number', initialValue: 0, options: { list: [{title: 'None', value: 0}, {title: 'Thin — 1 px', value: 1}, {title: 'Light — 2 px', value: 2}, {title: 'Medium — 4 px', value: 4}, {title: 'Thick — 8 px', value: 8}] }, validation: rule => rule.integer().min(0).max(12) }),
    defineField({ name: 'borderColor', title: 'Border Colour', type: 'string', initialValue: '#0A1068', options: { list: [{title: 'FASOO Navy', value: '#0A1068'}, {title: 'Electric Lime', value: '#CCFF00'}, {title: 'White', value: '#FFFFFF'}, {title: 'Black', value: '#111827'}, {title: 'Purple', value: '#6D28D9'}, {title: 'Orange', value: '#F97316'}, {title: 'Red', value: '#DC2626'}, {title: 'Custom colour', value: 'custom'}] } }),
    defineField({ name: 'customBorderColor', title: 'Custom Border Colour (Hex)', type: 'string', hidden: ({parent}) => parent?.borderColor !== 'custom', description: 'For example #FF6600.', validation: rule => rule.regex(/^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, {name: 'hex colour'}) }),
    defineField({ name: 'headline', title: 'Optional Headline', type: 'string' }),
    defineField({ name: 'subtitle', title: 'Optional Subtitle', type: 'text', rows: 2 }),
    defineField({ name: 'ctaText', title: 'Optional Button Label', type: 'string' }),
    defineField({ name: 'ctaLink', title: 'Button Destination', type: 'string', description: 'A site path such as /?category=Pasta, or an https:// URL.',
      validation: rule => rule.custom(value => !value || /^\/(?!\/)/.test(value) || /^https:\/\//.test(value) ? true : 'Use a site path starting with / or an https:// URL.') }),
  ],
  validation: rule => rule.custom(doc => {
    if (!doc?.isActive) return true;
    const fields = doc.mediaType === 'image' ? [doc.desktopImage, doc.mobileImage] : [doc.desktopVideo, doc.mobileVideo];
    return fields.some(field => (field as { asset?: unknown } | undefined)?.asset) ? true : 'Upload the selected media before enabling the banner.';
  }),
  preview: { select: { title: 'title', media: 'desktopPoster', active: 'isActive' }, prepare: ({ title, media, active }) => ({ title, media, subtitle: active ? 'Enabled on homepage' : 'Hidden — ready for video upload' }) },
});
