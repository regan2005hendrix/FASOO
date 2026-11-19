import { defineField, defineType, defineArrayMember } from 'sanity';

export const homepageLayoutType = defineType({
  name: 'homepageLayout',
  title: 'Homepage Layout & Component Order',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Layout Name',
      type: 'string',
      initialValue: 'Main Storefront Layout',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'sections',
      title: 'Homepage Components Order',
      description: 'Drag and drop rows up or down to reorder the components on the homepage. Toggle visibility ON/OFF per section.',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'homeSection',
          title: 'Homepage Component',
          fields: [
            defineField({
              name: 'sectionId',
              title: 'Component',
              type: 'string',
              options: {
                list: [
                  { title: 'Promotional Banners Carousel (Hero Slider)', value: 'banners' },
                  { title: 'Media Banner — Video or Image (Square on Mobile)', value: 'videoBanner' },
                  { title: 'Food Categories ("What are you hungry for?")', value: 'categories' },
                  { title: 'Cloud Kitchens & Restaurants ("Restaurants near you")', value: 'restaurants' },
                  { title: 'Curated Gourmet Dishes (Chef Specials from CMS)', value: 'curatedDishes' },
                  { title: 'Refer & Earn Banner (Referral Rewards)', value: 'referral' },
                ],
              },
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'enabled',
              title: 'Visible on Live Website',
              type: 'boolean',
              initialValue: true,
            }),
            defineField({
              name: 'mobileOrder', title: 'Mobile Position (Optional)', type: 'number',
              description: 'Leave blank to use the drag-and-drop order. Otherwise set positions for each section (1 = first).',
              validation: rule => rule.integer().min(1),
            }),
            defineField({
              name: 'desktopOrder', title: 'Desktop Position (Optional)', type: 'number',
              description: 'Leave blank to use the drag-and-drop order. Otherwise set positions for each section (1 = first).',
              validation: rule => rule.integer().min(1),
            }),
            defineField({
              name: 'mobileItemLimit', title: 'Number of Items on Mobile', type: 'number',
              description: 'Leave blank to show all available items. Limits this homepage section only; search and full menus stay available.',
              hidden: ({parent}) => !['banners', 'categories', 'restaurants', 'curatedDishes'].includes(parent?.sectionId),
              validation: rule => rule.integer().min(1).max(100),
            }),
            defineField({
              name: 'desktopItemLimit', title: 'Number of Items on Desktop', type: 'number',
              description: 'Leave blank to show all available items. Set a number such as 4, 6, or 8.',
              hidden: ({parent}) => !['banners', 'categories', 'restaurants', 'curatedDishes'].includes(parent?.sectionId),
              validation: rule => rule.integer().min(1).max(100),
            }),
            defineField({
              name: 'showItemCount', title: 'Show Item Count beside Heading', type: 'boolean',
              description: 'Displays the number of items currently shown in this section. Restaurant counts are shown by default.',
              hidden: ({parent}) => !['categories', 'restaurants', 'curatedDishes'].includes(parent?.sectionId),
            }),
            defineField({
              name: 'customTitle',
              title: 'Custom Section Heading (Optional)',
              type: 'string',
              description: 'e.g. "Trending Today" or "Chef Specials"',
            }),
          ],
          preview: {
            select: {
              sectionId: 'sectionId',
              enabled: 'enabled',
              customTitle: 'customTitle',
            },
            prepare({ sectionId, enabled, customTitle }) {
              const labelMap: Record<string, string> = {
                banners: 'Promotional Banners Carousel',
                videoBanner: 'Media Banner — Video or Image',
                categories: 'Food Categories ("What are you hungry for?")',
                restaurants: 'Restaurants & Cloud Kitchens',
                curatedDishes: 'Curated Gourmet Dishes (Chef Specials)',
                referral: 'Refer & Earn Rewards Banner',
              };
              return {
                title: customTitle || labelMap[sectionId] || sectionId || 'Unnamed Section',
                subtitle: enabled !== false ? 'Active on Live Site' : 'Hidden / Disabled',
              };
            },
          },
        }),
      ],
    }),
  ],
  preview: {
    select: {
      title: 'title',
    },
    prepare({ title }) {
      return {
        title: title || 'Homepage Component Layout',
        subtitle: 'Drag and drop components to change homepage order',
      };
    },
  },
});
