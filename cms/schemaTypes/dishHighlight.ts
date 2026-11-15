import { defineField, defineType } from 'sanity';

export const dishHighlightType = defineType({
  name: 'dishHighlight',
  title: 'Curated Gourmet Dishes',
  type: 'document',
  fields: [
    defineField({
      name: 'dishTitle',
      title: 'Dish Name',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'restaurantName',
      title: 'Kitchen / Restaurant Brand',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'price',
      title: 'Price (₹)',
      type: 'number',
      validation: (rule) => rule.required().positive(),
    }),
    defineField({
      name: 'originalPrice',
      title: 'Original Strikethrough Price (₹)',
      type: 'number',
    }),
    defineField({
      name: 'isVeg',
      title: 'Vegetarian Dish',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'image',
      title: 'Dish Photo',
      type: 'image',
      options: {
        hotspot: true,
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'badgeText',
      title: 'Badge (e.g. CHEF SPECIAL, BESTSELLER)',
      type: 'string',
    }),
    defineField({
      name: 'description',
      title: 'Culinary Description',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'isAvailable',
      title: 'In Stock & Available',
      type: 'boolean',
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      title: 'dishTitle',
      subtitle: 'restaurantName',
      media: 'image',
    },
  },
});
