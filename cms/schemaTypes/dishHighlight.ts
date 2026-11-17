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

    // TIMED DISCOUNT SCHEDULE
    defineField({
      name: 'discountDurationType',
      title: 'Discount Duration & Expiry Mode',
      type: 'string',
      description: 'Set how long this promotional discount lasts (hours, days, weeks, months, or years).',
      options: {
        list: [
          { title: 'Always Active (No Expiration)', value: 'always' },
          { title: 'Preset Duration (e.g. 3 Days, 1 Week, 1 Month, 1 Year)', value: 'duration' },
          { title: 'Custom Date Range (Specific Start & End Date/Time)', value: 'date_range' },
        ],
        layout: 'radio',
      },
      initialValue: 'always',
    }),
    defineField({
      name: 'durationValue',
      title: 'Duration Amount',
      type: 'number',
      description: 'Number of time units (e.g. 1, 3, 7, 30)',
      hidden: ({ parent }) => parent?.discountDurationType !== 'duration',
    }),
    defineField({
      name: 'durationUnit',
      title: 'Duration Unit',
      type: 'string',
      description: 'Select time unit for the discount duration',
      options: {
        list: [
          { title: 'Hours', value: 'hours' },
          { title: 'Days', value: 'days' },
          { title: 'Weeks', value: 'weeks' },
          { title: 'Months', value: 'months' },
          { title: 'Years', value: 'years' },
        ],
      },
      initialValue: 'days',
      hidden: ({ parent }) => parent?.discountDurationType !== 'duration',
    }),
    defineField({
      name: 'discountStartsAt',
      title: 'Discount Starts At',
      type: 'datetime',
      description: 'When the discount begins (leave empty to start immediately)',
    }),
    defineField({
      name: 'discountEndsAt',
      title: 'Discount Ends At',
      type: 'datetime',
      description: 'When this discount expires. After this datetime, the website automatically displays the originalPrice.',
      hidden: ({ parent }) => parent?.discountDurationType === 'always',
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
