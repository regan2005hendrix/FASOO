import { defineField, defineType } from 'sanity';

export const couponType = defineType({
  name: 'coupon',
  title: 'Discount Coupons & Promo Codes',
  type: 'document',
  fields: [
    defineField({
      name: 'code',
      title: 'Coupon Code',
      type: 'string',
      description: 'The promo code entered by customers (e.g., DINNER40, FIRST20, FREEDEL). Will be converted to uppercase automatically.',
      validation: (rule) =>
        rule.required().min(3).max(20).custom((val) => {
          if (!val) return true;
          return /^[A-Za-z0-9_-]+$/.test(val)
            ? true
            : 'Coupon code must only contain letters, numbers, hyphens, and underscores (no spaces or special symbols).';
        }),
    }),
    defineField({
      name: 'title',
      title: 'Offer Title',
      type: 'string',
      description: 'Short headline shown in coupon list (e.g. "Dinner Feast: 40% OFF")',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'description',
      title: 'Offer Description / Terms',
      type: 'text',
      rows: 2,
      description: 'Terms of the coupon (e.g. "Save 40% on dinner orders above ₹499 (up to ₹250)")',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'discountType',
      title: 'Discount Type',
      type: 'string',
      options: {
        list: [
          { title: 'Percentage Discount (% OFF)', value: 'percent' },
          { title: 'Flat Amount (₹ OFF)', value: 'flat' },
          { title: 'Free Delivery Waiver', value: 'free_delivery' },
        ],
        layout: 'radio',
      },
      initialValue: 'percent',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'discountValue',
      title: 'Discount Value',
      type: 'number',
      description: 'Percentage value (e.g. 40 for 40%) or flat amount in ₹ (e.g. 500 for ₹500, or 35 for free delivery)',
      validation: (rule) => rule.required().positive(),
    }),
    defineField({
      name: 'minOrder',
      title: 'Minimum Order Value (₹)',
      type: 'number',
      description: 'Minimum subtotal required to apply this coupon (0 for no minimum, e.g. 499 for DINNER40)',
      initialValue: 0,
      validation: (rule) => rule.required().min(0),
    }),
    defineField({
      name: 'maxDiscount',
      title: 'Maximum Discount Cap (₹)',
      type: 'number',
      description: 'Maximum cash discount allowed for percentage coupons (e.g. ₹250 cap for 40% off)',
    }),
    defineField({
      name: 'isActive',
      title: 'Coupon Active / Enabled',
      type: 'boolean',
      description: 'Toggle OFF to instantly disable this coupon across the website without deleting it.',
      initialValue: true,
    }),
    defineField({
      name: 'badgeText',
      title: 'Highlight Badge (Optional)',
      type: 'string',
      description: 'Visual badge on coupon card (e.g. "LIMITED TIME", "40% OFF", "WEEKEND OFFER")',
    }),

    // DURATION & VALIDITY SETTINGS
    defineField({
      name: 'validityType',
      title: 'Coupon Duration & Validity Mode',
      type: 'string',
      description: 'Choose whether this coupon is ongoing, active for a set duration (hours/days/weeks/months/years), or has a custom date range.',
      options: {
        list: [
          { title: 'Always Active / Ongoing (No Expiry)', value: 'always' },
          { title: 'Set Duration (e.g. 3 Days, 1 Week, 1 Month, 1 Year)', value: 'duration' },
          { title: 'Custom Date Range (Specific Start & Expiry Date/Time)', value: 'date_range' },
        ],
        layout: 'radio',
      },
      initialValue: 'always',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'durationValue',
      title: 'Duration Amount',
      type: 'number',
      description: 'Number of time units (e.g. 1, 3, 7, 14, 30)',
      hidden: ({ parent }) => parent?.validityType !== 'duration',
      validation: (rule) =>
        rule.custom((val, context: any) => {
          if (context.parent?.validityType === 'duration' && (!val || val <= 0)) {
            return 'Please enter a valid positive duration amount (e.g. 1, 3, 7).';
          }
          return true;
        }),
    }),
    defineField({
      name: 'durationUnit',
      title: 'Duration Unit',
      type: 'string',
      description: 'Select the time unit for the coupon duration',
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
      hidden: ({ parent }) => parent?.validityType !== 'duration',
    }),
    defineField({
      name: 'validFrom',
      title: 'Valid From (Start Date & Time)',
      type: 'datetime',
      description: 'When this coupon becomes usable (leave blank to start immediately)',
    }),
    defineField({
      name: 'validUntil',
      title: 'Valid Until (Expiry Date & Time)',
      type: 'datetime',
      description: 'When this coupon expires. If set, the coupon will automatically stop working after this date/time.',
      hidden: ({ parent }) => parent?.validityType === 'always',
    }),
    defineField({
      name: 'isSingleUsePerUser',
      title: 'Single Use Per Customer',
      type: 'boolean',
      description: 'Each customer can only redeem this coupon once on their account.',
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      title: 'code',
      subtitle: 'title',
      isActive: 'isActive',
      validityType: 'validityType',
      validUntil: 'validUntil',
    },
    prepare({ title, subtitle, isActive, validityType, validUntil }) {
      const activeText = isActive === false ? '❌ Inactive' : '✅ Active';
      let timeText = 'Always Active';
      if (validityType === 'duration' || validityType === 'date_range') {
        if (validUntil) {
          const isExpired = new Date(validUntil).getTime() < Date.now();
          timeText = isExpired ? '⚠️ Expired' : `Valid until ${new Date(validUntil).toLocaleDateString()}`;
        } else {
          timeText = 'Set Duration';
        }
      }
      return {
        title: `${title} [${activeText}]`,
        subtitle: `${subtitle} • ${timeText}`,
      };
    },
  },
});
