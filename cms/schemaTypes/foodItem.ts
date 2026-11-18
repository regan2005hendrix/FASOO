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
      description: 'When this discount expires (leave blank for ongoing discount). After this datetime, the website automatically reverts to originalPrice.',
    }),

    defineField({
      name: 'badgeText',
      title: 'Discount / Promotional Badge',
      type: 'string',
      description: 'Special badge (e.g. "SAVE ₹60", "LIMITED TIME", "BESTSELLER")',
    }),

    // MEDIA: DESKTOP & MOBILE
    defineField({
      name: 'image',
      title: 'Desktop Dish Image / Card Banner',
      type: 'image',
      description: 'Desktop image. Recommended: 800 × 600 px (4:3) or 800 × 450 px (16:9).',
      options: { hotspot: true },
    }),
    defineField({
      name: 'mobileImage',
      title: 'Mobile Dish Image / Square Thumbnail',
      type: 'image',
      description: 'Dedicated mobile image. Recommended: 500 × 500 px (1:1 square).',
      options: { hotspot: true },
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
    },
    prepare({ title, subtitle, price, originalPrice, discountEndsAt }) {
      const priceText = originalPrice && originalPrice > price
        ? `₹${price} (was ₹${originalPrice})`
        : `₹${price}`;

      let expiryText = '';
      if (discountEndsAt) {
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
