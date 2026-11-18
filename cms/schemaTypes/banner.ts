import { defineField, defineType } from 'sanity';

export const bannerType = defineType({
  name: 'banner',
  title: 'Promotional Banners (Carousel Slides)',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Banner Headline',
      type: 'string',
      description: 'e.g. "Weekend Smash Burgers" or "Up to 40% off dinner!"',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'subtitle',
      title: 'Tagline / Subtext',
      type: 'text',
      rows: 2,
      description: 'e.g. "Double smashed patties with molten cheddar delivered in under 35 minutes."',
    }),
    defineField({
      name: 'badgeText',
      title: 'Top Badge / Pill Text',
      type: 'string',
      description: 'e.g. "NEW ARRIVAL", "LIMITED-TIME OFFER", "CHEF\'S CHOICE"',
      initialValue: 'LIMITED-TIME OFFER',
    }),
    defineField({
      name: 'ratingText',
      title: 'Secondary Pill / Rating Text (Optional)',
      type: 'string',
      description: 'Optional highlight pill, e.g. "★ 4.9 Chef Special" or "🔥 5,000+ Orders". Leave completely blank to hide.',
    }),

    // --- BANNER LAYOUT & DISPLAY MODE ---
    defineField({
      name: 'bannerLayout',
      title: 'Banner Layout Style',
      type: 'string',
      options: {
        list: [
          { title: 'Side-by-Side (Headline on Left, Big Appetizing Media on Right — Zero Wasted Space)', value: 'split' },
          { title: 'Full-Bleed Graphic Card (Image covers the entire banner card edge-to-edge — Ideal for Canva / Photoshop banners)', value: 'full' },
        ],
        layout: 'radio',
      },
      initialValue: 'split',
      description: 'Choose "Full-Bleed" if you upload a wide graphic with graphics/text designed into the image itself.',
    }),
    defineField({
      name: 'textPosition',
      title: 'Text & Button Position / Alignment',
      type: 'string',
      options: {
        list: [
          { title: 'Center Left (Standard / Recommended)', value: 'center-left' },
          { title: 'Top Left', value: 'top-left' },
          { title: 'Bottom Left', value: 'bottom-left' },
          { title: 'Center (Centered Headline & Content)', value: 'center' },
          { title: 'Top Center', value: 'top-center' },
          { title: 'Bottom Center', value: 'bottom-center' },
          { title: 'Center Right', value: 'center-right' },
          { title: 'Top Right', value: 'top-right' },
          { title: 'Bottom Right', value: 'bottom-right' },
        ],
      },
      initialValue: 'center-left',
      description: 'Controls where the headline, subtitle, and button sit inside the banner.',
    }),
    defineField({
      name: 'hideText',
      title: 'Hide Text Overlay on Banner',
      type: 'boolean',
      description: 'Turn this ON if your uploaded image already has headlines and text baked into the artwork.',
      initialValue: false,
    }),

    // --- MEDIA: IMAGE OR VIDEO ---
    defineField({
      name: 'mediaType',
      title: 'Media Type',
      type: 'string',
      options: {
        list: [
          { title: 'Image (PNG / WebP / JPG)', value: 'image' },
          { title: 'Video (MP4 / WebM Upload or URL)', value: 'video' },
        ],
        layout: 'radio',
      },
      initialValue: 'image',
    }),
    defineField({
      name: 'image',
      title: 'Desktop Banner Image',
      description: 'Desktop only. Split layout: 1200 × 900 px (4:3). Full image layout: 1920 × 640 px (3:1).',
      type: 'image',
      options: {
        hotspot: true,
      },
      hidden: ({ parent }) => parent?.mediaType === 'video',
    }),
    defineField({
      name: 'mobileImage',
      title: 'Mobile Banner Image',
      type: 'image',
      description: 'Mobile only. Split layout: 800 × 1000 px (4:5). Full image layout: 1080 × 720 px (3:2). Without an upload, mobile uses the built-in fallback rather than the desktop image.',
      options: { hotspot: true },
      hidden: ({ parent }) => parent?.mediaType === 'video',
    }),
    defineField({
      name: 'imageBlendMode',
      title: 'Image Blending & Edge Style',
      type: 'string',
      options: {
        list: [
          { title: 'Seamless Soft Feather (Feathers edges so the photo melts softly into the card)', value: 'feather' },
          { title: 'Ambient Food Glow (Warm blurred food aura behind the dish that radiates colors)', value: 'ambient' },
          { title: 'Screen Blend (Removes dark/black photo backgrounds — great for black slate food photos)', value: 'screen' },
          { title: 'Multiply Blend (Removes white photo backgrounds — great for white background cutouts)', value: 'multiply' },
          { title: 'Glassmorphic Floating Frame (Modern frosted glass border with subtle inner glow)', value: 'framed' },
          { title: 'Standard / Crisp Cutout (Clean rounded edges with shadow)', value: 'none' },
        ],
        layout: 'radio',
      },
      initialValue: 'feather',
      hidden: ({ parent }) => parent?.mediaType === 'video',
      description: 'Controls how the image edges blend with the banner card background.',
    }),
    defineField({
      name: 'videoFile',
      title: 'Desktop Video File (.mp4 / .webm)',
      description: 'Desktop video upload. Recommended aspect ratio: 16:9 or 21:9 landscape.',
      type: 'file',
      options: {
        accept: 'video/*',
      },
      hidden: ({ parent }) => parent?.mediaType !== 'video',
    }),
    defineField({
      name: 'videoUrl',
      title: 'Or Desktop Video URL (direct link)',
      description: 'Direct link to desktop MP4 / WebM video.',
      type: 'url',
      hidden: ({ parent }) => parent?.mediaType !== 'video',
    }),
    defineField({
      name: 'mobileVideoFile',
      title: 'Mobile Video File (.mp4 / .webm)',
      description: 'Dedicated mobile video upload. Recommended aspect ratio: 4:5, 9:16 (vertical) or 1:1 (square). Prevents desktop/mobile size conflicts.',
      type: 'file',
      options: {
        accept: 'video/*',
      },
      hidden: ({ parent }) => parent?.mediaType !== 'video',
    }),
    defineField({
      name: 'mobileVideoUrl',
      title: 'Or Mobile Video URL (direct link)',
      description: 'Direct link to mobile MP4 / WebM video (vertical or square).',
      type: 'url',
      hidden: ({ parent }) => parent?.mediaType !== 'video',
    }),

    // --- STYLING & COLORS ---
    defineField({
      name: 'theme',
      title: 'Background Color / Theme',
      type: 'string',
      options: {
        list: [
          { title: 'Luxury Dark Slate / Black (#0B0C10) — Best for burger photos & dark creatives', value: 'black' },
          { title: 'Signature Golden Yellow (#FDCD09) — Classic FASOO style', value: 'gold' },
          { title: 'Deep Royal Navy (#0A1068)', value: 'navy' },
          { title: 'Fiery Crimson Red (#DC2626)', value: 'crimson' },
          { title: 'Fresh Gourmet Green (#059669)', value: 'emerald' },
          { title: 'Warm Sunset Orange (#EA580C)', value: 'orange' },
          { title: 'Midnight Plum / Purple (#3B0764)', value: 'purple' },
          { title: 'Custom Hex Color (Enter your custom code below)', value: 'custom' },
        ],
      },
      initialValue: 'black',
    }),
    defineField({
      name: 'customBgColor',
      title: 'Custom Hex Background Color',
      type: 'string',
      description: 'Enter any hex code, e.g. "#000000", "#18181B", "#1E1B4B", "#FF5722"',
    }),
    defineField({
      name: 'textColor',
      title: 'Text Color Theme',
      type: 'string',
      options: {
        list: [
          { title: 'White / Light Text (Best for Dark, Black, Navy, Red, Green backgrounds)', value: 'white' },
          { title: 'Dark Indigo Text (Best for Yellow or Light backgrounds)', value: 'dark' },
        ],
        layout: 'radio',
      },
      initialValue: 'white',
    }),

    // --- CLICKABLE ACTION & LINK ---
    defineField({
      name: 'ctaText',
      title: 'Button Label',
      type: 'string',
      initialValue: 'Order Now',
    }),
    defineField({
      name: 'ctaLink',
      title: 'Target Click Link / Action',
      type: 'string',
      description: 'Choose what happens when clicked: "/?dish=burger" (opens dish customizer drawer), "/?category=Burgers" (filters category), "/?restaurant=the-smash-house" (opens kitchen menu), "/?q=burger" (opens search results), "/cart" (opens cart drawer), or "/" (stays on page).',
      initialValue: '/?dish=burger',
    }),
    defineField({
      name: 'btnStyle',
      title: 'Button Shape / Style',
      type: 'string',
      options: {
        list: [
          { title: 'Rounded Pill (Classic Capsule)', value: 'pill' },
          { title: 'Rounded Rectangle (Soft Corners)', value: 'rounded' },
          { title: 'Sharp Rectangle (Crisp Modern)', value: 'square' },
          { title: 'Text Link Only (Minimalist Clickable Text with Arrow)', value: 'textOnly' },
        ],
        layout: 'radio',
      },
      initialValue: 'pill',
    }),
    defineField({
      name: 'btnSize',
      title: 'Button Size',
      type: 'string',
      options: {
        list: [
          { title: 'Small / Compact', value: 'sm' },
          { title: 'Medium / Standard', value: 'md' },
          { title: 'Large / Bold & Prominent', value: 'lg' },
        ],
        layout: 'radio',
      },
      initialValue: 'md',
    }),
    defineField({
      name: 'btnColor',
      title: 'Button Color Theme',
      type: 'string',
      options: {
        list: [
          { title: 'Auto (Matches Banner Theme)', value: 'auto' },
          { title: 'Electric Lime (#CCFF00) - High Energy', value: 'lime' },
          { title: 'Royal Navy (#0A1068)', value: 'navy' },
          { title: 'Pure White (#FFFFFF)', value: 'white' },
          { title: 'Midnight Black (#111827)', value: 'dark' },
          { title: 'Crimson Red (#DC2626)', value: 'red' },
          { title: 'Sunset Orange (#EA580C)', value: 'orange' },
          { title: 'Custom Button Color (Specify below)', value: 'custom' },
        ],
      },
      initialValue: 'auto',
    }),
    defineField({
      name: 'btnCustomBgColor',
      title: 'Custom Button Background Color',
      type: 'string',
      description: 'e.g. "#FF5722"',
      hidden: ({ parent }) => parent?.btnColor !== 'custom',
    }),
    defineField({
      name: 'btnCustomTextColor',
      title: 'Custom Button Text Color',
      type: 'string',
      description: 'e.g. "#FFFFFF"',
      hidden: ({ parent }) => parent?.btnColor !== 'custom',
    }),

    // --- VISIBILITY & ORDER ---
    defineField({
      name: 'isActive',
      title: 'Active on Live Site',
      type: 'boolean',
      initialValue: true,
    }),
    defineField({
      name: 'displayOrder',
      title: 'Slide Order (1 = first, 2 = second, etc.)',
      type: 'number',
      initialValue: 1,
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
