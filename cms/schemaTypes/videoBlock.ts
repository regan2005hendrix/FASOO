import { defineField, defineType } from 'sanity';

export const videoBlockType = defineType({
  name: 'videoBlock',
  title: 'Culinary Videos & Reels',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Video Title',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 2,
    }),
    defineField({
      name: 'videoUrl',
      title: 'Video URL (MP4, Cloudinary, YouTube, or Vimeo)',
      type: 'url',
    }),
    defineField({
      name: 'videoFile',
      title: 'Or Direct Video File Upload',
      type: 'file',
      options: {
        accept: 'video/*',
      },
    }),
    defineField({
      name: 'posterImage',
      title: 'Thumbnail Poster Image',
      type: 'image',
      options: {
        hotspot: true,
      },
    }),
    defineField({
      name: 'dishTag',
      title: 'Featured Dish / Restaurant Tag',
      type: 'string',
    }),
    defineField({
      name: 'isActive',
      title: 'Active on Live Site',
      type: 'boolean',
      initialValue: true,
    }),
  ],
  preview: {
    select: {
      title: 'title',
      subtitle: 'dishTag',
      media: 'posterImage',
    },
  },
});
