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
      title: 'Dish Photo',
      type: 'image',
      options: {
        hotspot: true,
      },
      validation: (rule) => rule.required(),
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
