import { defineField, defineType } from 'sanity';

export const bannerType = defineType({
  name: 'banner',
  title: 'Promotional Banners (Carousel Slides)',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Banner Headline',
      type: 'string',
      description: 'e.g. "Up to 40% off dinner!" or "Artisanal Truffle Smash Burger"',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'subtitle',
      title: 'Tagline / Subtext',
      type: 'text',
      rows: 2,
      description: 'e.g. "Handpicked offers from Bandra West top kitchens delivered in under 35 minutes."',
    }),
    defineField({
      name: 'badgeText',
      title: 'Top Badge / Pill Text',
      type: 'string',
      description: 'e.g. "LIMITED-TIME OFFER" or "WEEKEND SPECIAL"',
      initialValue: 'LIMITED-TIME OFFER',
    }),
    defineField({
      name: 'ratingText',
      title: 'Secondary Pill / Rating Text',
      type: 'string',
      description: 'e.g. "★ 4.9 Rated Chef\'s Special Dish" or "🔥 3,000+ Ordered Today"',
    }),

    // --- MEDIA: IMAGE OR VIDEO ---
    defineField({
      name: 'mediaType',
      title: 'Media Type',
      type: 'string',
      options: {
        list: [
          { title: 'Image (PNG / WebP / JPG)', value: 'image' },
          { title: 'Video (MP4 / WebM Upload or URL)', value: 'video' },
        ],
        layout: 'radio',
      },
      initialValue: 'image',
    }),
    defineField({
      name: 'image',
      title: 'Banner Image',
      type: 'image',
      options: {
        hotspot: true,
      },
      hidden: ({ parent }) => parent?.mediaType === 'video',
    }),
    defineField({
      name: 'videoFile',
      title: 'Upload Video File (.mp4 / .webm)',
      type: 'file',
      options: {
        accept: 'video/*',
      },
      hidden: ({ parent }) => parent?.mediaType !== 'video',
    }),
    defineField({
      name: 'videoUrl',
      title: 'Or Video URL (e.g. Cloudinary, YouTube, or direct MP4 link)',
      type: 'url',
      hidden: ({ parent }) => parent?.mediaType !== 'video',
    }),

    // --- STYLING & COLORS ---
    defineField({
      name: 'theme',
      title: 'Background Style / Theme',
      type: 'string',
      options: {
        list: [
          { title: 'Golden Yellow Gradient (Classic Spaghetti Theme)', value: 'gold' },
          { title: 'Deep Royal Navy Gradient', value: 'navy' },
          { title: 'Vibrant Emerald Green (Fresh & Healthy)', value: 'emerald' },
          { title: 'Fiery Crimson Red (Spicy & Sizzling)', value: 'crimson' },
          { title: 'Midnight Slate (Premium Gourmet)', value: 'dark' },
          { title: 'Custom Hex Color', value: 'custom' },
        ],
      },
      initialValue: 'gold',
    }),
    defineField({
      name: 'customBgColor',
      title: 'Custom Hex Background Color',
      type: 'string',
      description: 'e.g. "#FF5722"',
      hidden: ({ parent }) => parent?.theme !== 'custom',
    }),
    defineField({
      name: 'textColor',
      title: 'Text Color Theme',
      type: 'string',
      options: {
        list: [
          { title: 'Dark Indigo Text (Best for Yellow / Light themes)', value: 'dark' },
          { title: 'White Text (Best for Navy / Dark / Red themes)', value: 'white' },
        ],
        layout: 'radio',
      },
      initialValue: 'dark',
    }),

    // --- CLICKABLE ACTION & LINK ---
    defineField({
      name: 'ctaText',
      title: 'Button Label',
      type: 'string',
      initialValue: "Order Chef's Special",
    }),
    defineField({
      name: 'ctaLink',
      title: 'Target Click Link / Action',
      type: 'string',
      description: 'e.g. "/" or "/?category=pizza" or "/cart"',
      initialValue: '/',
    }),

    // --- VISIBILITY & ORDER ---
    defineField({
      name: 'isActive',
      title: 'Active on Live Site',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'displayOrder',
      title: 'Slide Order (1 = first, 2 = second, etc.)',
      type: 'number',
      initialValue: 1,
    }),
  ],
  preview: {
    select: {
      title: 'title',
      subtitle: 'badgeText',
      media: 'image',
    },
  },
});
