import { defineField, defineType } from 'sanity';

export const bannerType = defineType({
  name: 'banner',
  title: 'Promotional Banners',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Banner Headline',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'subtitle',
      title: 'Subtext / Tagline',
      type: 'string',
    }),
    defineField({
      name: 'badgeText',
      title: 'Pill / Badge (e.g. 40% OFF, LIMITED TIME)',
      type: 'string',
    }),
    defineField({
      name: 'image',
      title: 'Banner Image',
      type: 'image',
      options: {
        hotspot: true,
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'ctaText',
      title: 'Button Text',
      type: 'string',
      initialValue: 'Order Now',
    }),
    defineField({
      name: 'ctaLink',
      title: 'Target Link',
      type: 'string',
      initialValue: '/',
    }),
    defineField({
      name: 'isActive',
      title: 'Active on Live Site',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'displayOrder',
      title: 'Display Order',
      type: 'number',
      initialValue: 0,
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
