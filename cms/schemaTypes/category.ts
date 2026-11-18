import { defineField, defineType } from 'sanity';

export const categoryType = defineType({
  name: 'category',
  title: 'Food Categories ("What are you hungry for?")',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Category Name',
      type: 'string',
      description: 'e.g. "Pizza", "Burgers", "Biryani", "Healthy", "Dessert"',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Category Identifier / URL Slug',
      type: 'slug',
      options: {
        source: 'name',
        maxLength: 96,
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'placeCount',
      title: 'Place / Kitchen Count Subtitle (Optional)',
      type: 'string',
      description: 'e.g. "42 Places" or "34 Kitchens". Leave empty to show only the category title.',
    }),
    defineField({
      name: 'image',
      title: 'Desktop Category Photo / Icon',
      type: 'image',
      options: {
        hotspot: true,
      },
      description: 'Desktop category image, 5:4 ratio (160 × 128 px for an 80 × 64 px tile)',
    }),
    defineField({
      name: 'mobileImage',
      title: 'Mobile Category Photo / Icon',
      type: 'image',
      options: {
        hotspot: true,
      },
      description: 'Mobile category image, approximately 6:5 ratio (122 × 102 px for a 61 × 51 px tile)',
    }),
    defineField({
      name: 'displayOrder',
      title: 'Display Sequence (1 = first, 2 = second, etc.)',
      type: 'number',
      initialValue: 1,
    }),
    defineField({
      name: 'isActive',
      title: 'Visible on Live Website',
      type: 'boolean',
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      title: 'name',
      subtitle: 'placeCount',
      media: 'image',
    },
  },
});
