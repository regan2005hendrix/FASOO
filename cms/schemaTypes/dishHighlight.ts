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
      title: 'Selling / Discounted Price (₹)',
      type: 'number',
      description: 'Active selling price of the dish (e.g. ₹290)',
      validation: (rule) => rule.required().positive(),
    }),
    defineField({
      name: 'originalPrice',
      title: 'Original Strikethrough Price (₹)',
      type: 'number',
      description: 'Original MRP or non-discounted price (e.g. ₹350). Displayed as strikethrough if higher than selling price.',
    }),
    defineField({
      name: 'isDiscountActive',
      title: 'Discount Active',
      type: 'boolean',
      description: 'Toggle OFF to revert dish immediately to originalPrice.',
      initialValue: true,
    }),

    // DISCOUNT VALIDITY PERIOD
    defineField({
      name: 'discountStartsAt',
      title: 'Valid From (Start Date & Time)',
      type: 'datetime',
      description: 'When the discount begins (leave empty to start immediately)',
    }),
    defineField({
      name: 'discountEndsAt',
      title: 'Valid Until (Expiry Date & Time)',
      type: 'datetime',
      description: 'When this discount expires (leave blank for ongoing discount). After this datetime, the website automatically displays originalPrice.',
    }),

    defineField({
      name: 'isVeg',
      title: 'Vegetarian Dish',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'image',
      title: 'Desktop Dish Photo',
      type: 'image',
      description: 'Desktop image. Recommended: 800 × 600 px (4:3) or 800 × 450 px (16:9).',
      options: {
        hotspot: true,
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'mobileImage',
      title: 'Mobile Dish Photo',
      type: 'image',
      description: 'Dedicated mobile image. Recommended: 500 × 500 px (1:1 square) or 400 × 500 px (4:5).',
      options: {
        hotspot: true,
      },
    }),
    defineField({
      name: 'videoFile',
      title: 'Desktop Video File (.mp4 / .webm)',
      type: 'file',
      description: 'Optional desktop video file (16:9 landscape).',
      options: { accept: 'video/*' },
    }),
    defineField({
      name: 'videoUrl',
      title: 'Desktop Video URL',
      type: 'url',
      description: 'Direct link to desktop MP4 video.',
    }),
    defineField({
      name: 'mobileVideoFile',
      title: 'Mobile Video File (.mp4 / .webm)',
      type: 'file',
      description: 'Optional mobile video file (vertical 9:16 or square 1:1).',
      options: { accept: 'video/*' },
    }),
    defineField({
      name: 'mobileVideoUrl',
      title: 'Mobile Video URL',
      type: 'url',
      description: 'Direct link to mobile MP4 video.',
    }),
    defineField({
      name: 'badgeText',
      title: 'Badge (e.g. CHEF SPECIAL, BESTSELLER, 20% OFF)',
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
    defineField({
      name: 'stockCount',
      title: 'Stock Quantity / Portions Available',
      type: 'number',
      description: 'Current available portions (e.g. 89). When <= 10, shows urgency alert: "Few left! Hurry order now".',
      initialValue: 50,
      validation: (rule) => rule.min(0),
    }),
  ],
  preview: {
    select: {
      title: 'dishTitle',
      subtitle: 'restaurantName',
      price: 'price',
      originalPrice: 'originalPrice',
      media: 'image',
    },
    prepare({ title, subtitle, price, originalPrice, media }) {
      const priceTag = originalPrice && originalPrice > price
        ? `₹${price} (was ₹${originalPrice})`
        : `₹${price}`;
      return {
        title,
        subtitle: `${subtitle} • ${priceTag}`,
        media,
      };
    },
  },
});
