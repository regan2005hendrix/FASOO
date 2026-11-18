import { defineField, defineType } from 'sanity';

export const restaurantType = defineType({
  name: 'restaurant',
  title: 'Kitchens & Restaurants ("Restaurants near you")',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Kitchen / Restaurant Brand Name',
      type: 'string',
      description: 'e.g. "Si Nonna\'s", "The Smash House", "Nori & Noodles"',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'URL Slug',
      type: 'slug',
      options: {
        source: 'name',
        maxLength: 96,
      },
    }),
    defineField({
      name: 'dishTitle',
      title: 'Signature Dish Headline',
      type: 'string',
      description: 'e.g. "Neapolitan Wood-Fired Margherita Pizza"',
    }),
    defineField({
      name: 'cuisine',
      title: 'Cuisine',
      type: 'string',
      description: 'e.g. "Pizza", "Asian", "Burgers", "Indian"',
    }),
    defineField({
      name: 'price',
      title: 'Starting Price (₹)',
      type: 'number',
      description: 'e.g. 260 or 380',
    }),
    defineField({
      name: 'rating',
      title: 'Rating (e.g. "4.7")',
      type: 'string',
      initialValue: '4.7',
    }),
    defineField({
      name: 'ratingCount',
      title: 'Rating Count (e.g. "2.5K+")',
      type: 'string',
      initialValue: '2K+',
    }),
    defineField({
      name: 'timing',
      title: 'Delivery Timing',
      type: 'string',
      description: 'e.g. "25–35 min"',
      initialValue: '25–35 min',
    }),
    defineField({
      name: 'pickupTiming',
      title: 'Pickup Timing',
      type: 'string',
      description: 'e.g. "15–20 min"',
      initialValue: '15–20 min',
    }),
    defineField({
      name: 'deliveryFee',
      title: 'Delivery Fee Badge',
      type: 'string',
      description: 'e.g. "₹0 delivery" or "FREE Delivery"',
      initialValue: '₹0 delivery',
    }),
    defineField({
      name: 'discountBadge',
      title: 'Discount Badge (Optional)',
      type: 'string',
      description: 'e.g. "20% off", "40% off", "SAVE ₹100"',
    }),
    defineField({
      name: 'tagType',
      title: 'Highlight Tag',
      type: 'string',
      options: {
        list: [
          { title: 'Popular near you (Orange Badge)', value: 'popular' },
          { title: 'Bestseller (Indigo Badge)', value: 'bestseller' },
          { title: 'Chef Choice (Gold Badge)', value: 'chef' },
          { title: 'None (Standard Card)', value: 'none' },
        ],
      },
      initialValue: 'popular',
    }),

    // MEDIA: DESKTOP & MOBILE
    defineField({
      name: 'image',
      title: 'Desktop Restaurant Banner / Dish Photo',
      type: 'image',
      description: 'Desktop image. Recommended: 800 × 600 px (4:3) or 800 × 450 px (16:9).',
      options: { hotspot: true },
    }),
    defineField({
      name: 'mobileImage',
      title: 'Mobile Restaurant Thumbnail',
      type: 'image',
      description: 'Mobile image. Recommended: 500 × 500 px (1:1 square).',
      options: { hotspot: true },
    }),
    defineField({
      name: 'videoFile',
      title: 'Desktop Video File (.mp4 / .webm)',
      type: 'file',
      options: { accept: 'video/*' },
    }),
    defineField({
      name: 'videoUrl',
      title: 'Desktop Video URL',
      type: 'url',
    }),
    defineField({
      name: 'mobileVideoFile',
      title: 'Mobile Video File (.mp4 / .webm)',
      type: 'file',
      options: { accept: 'video/*' },
    }),
    defineField({
      name: 'mobileVideoUrl',
      title: 'Mobile Video URL',
      type: 'url',
    }),

    defineField({
      name: 'description',
      title: 'Short Description',
      type: 'text',
      rows: 2,
    }),

    // ORDERABLE RESTAURANT MENU DISHES
    defineField({
      name: 'menuItems',
      title: 'Restaurant Menu Dishes (Drag to Reorder: 1st, 2nd, 3rd...)',
      description: 'Add dishes and arrange their exact display order (1, 2, 3...). The order here controls how the menu is displayed on the website.',
      type: 'array',
      of: [
        {
          type: 'reference',
          to: [{ type: 'foodItem' }],
        },
      ],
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
      subtitle: 'cuisine',
      media: 'image',
      menuItems: 'menuItems',
    },
    prepare({ title, subtitle, media, menuItems }) {
      const count = Array.isArray(menuItems) ? menuItems.length : 0;
      return {
        title: title || 'Kitchen / Restaurant',
        subtitle: `${subtitle ? `Cuisine: ${subtitle}` : 'Cloud Kitchen'} • ${count} menu dishes`,
        media,
      };
    },
  },
});
