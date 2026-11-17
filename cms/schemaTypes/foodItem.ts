import { defineField, defineType } from 'sanity';

export const foodItemType = defineType({
  name: 'foodItem',
  title: 'Menu Dishes & Price Management',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Dish / Item Name',
      type: 'string',
      description: 'The name of the dish (e.g. Double Truffle Smash Cheeseburger, Si Nonna Margherita Pizza)',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'dishId',
      title: 'Item / Dish Identifier',
      type: 'string',
      description: 'Unique internal ID linking to website item (e.g. smash-house-2, nori-noodles, si-nonnas-1)',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'restaurantName',
      title: 'Kitchen / Restaurant Brand',
      type: 'string',
      description: 'Kitchen brand name (e.g. The Smash House, Si Nonna\'s, Curry Leaf & Co.)',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'category',
      title: 'Food Category',
      type: 'string',
      description: 'Category slug (e.g. burgers, pizza, indian, healthy, dessert, pasta, biryani)',
    }),

    // PRICING CONTROLS
    defineField({
      name: 'price',
      title: 'Selling / Discounted Price (₹)',
      type: 'number',
      description: 'Active selling price of the dish (e.g. ₹290)',
      validation: (rule) => rule.required().positive(),
    }),
    defineField({
      name: 'originalPrice',
      title: 'Original Strikethrough Price / MRP (₹)',
      type: 'number',
      description: 'Original price (e.g. ₹350). Displayed with a strikethrough when higher than the selling price.',
    }),
    defineField({
      name: 'isDiscountActive',
      title: 'Discount Active',
      type: 'boolean',
      description: 'Toggle OFF to instantly remove the discount and sell at originalPrice.',
      initialValue: true,
    }),

    // TIMED DISCOUNT CONTROLS
    defineField({
      name: 'discountDurationType',
      title: 'Discount Duration & Expiry Mode',
      type: 'string',
      description: 'Set whether this discounted price is ongoing or active for a specific duration (hours/days/weeks/months/years).',
      options: {
        list: [
          { title: 'Always Active (No Expiry)', value: 'always' },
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
      description: 'Number of time units (e.g. 1, 3, 7, 14, 30)',
      hidden: ({ parent }) => parent?.discountDurationType !== 'duration',
    }),
    defineField({
      name: 'durationUnit',
      title: 'Duration Unit',
      type: 'string',
      description: 'Select the time unit for this discount',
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
      description: 'When this discount expires. After this datetime, the website automatically reverts to the originalPrice.',
      hidden: ({ parent }) => parent?.discountDurationType === 'always',
    }),

    defineField({
      name: 'badgeText',
      title: 'Discount / Promotional Badge',
      type: 'string',
      description: 'Special badge (e.g. "SAVE ₹60", "LIMITED TIME", "BESTSELLER")',
    }),
    defineField({
      name: 'isAvailable',
      title: 'Item In Stock',
      type: 'boolean',
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      title: 'name',
      subtitle: 'restaurantName',
      price: 'price',
      originalPrice: 'originalPrice',
      discountEndsAt: 'discountEndsAt',
      discountDurationType: 'discountDurationType',
    },
    prepare({ title, subtitle, price, originalPrice, discountEndsAt, discountDurationType }) {
      const priceText = originalPrice && originalPrice > price
        ? `₹${price} (was ₹${originalPrice})`
        : `₹${price}`;

      let expiryText = '';
      if (discountDurationType !== 'always' && discountEndsAt) {
        const isExpired = new Date(discountEndsAt).getTime() < Date.now();
        expiryText = isExpired ? ' • [Expired]' : ` • [Ends ${new Date(discountEndsAt).toLocaleDateString()}]`;
      }

      return {
        title: title || 'Menu Item',
        subtitle: `${subtitle || 'Kitchen'} • ${priceText}${expiryText}`,
      };
    },
  },
});
