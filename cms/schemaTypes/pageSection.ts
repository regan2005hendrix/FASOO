import { defineArrayMember, defineField, defineType } from 'sanity';

export const pageSectionType = defineType({
  name: 'pageSection',
  title: 'Homepage Component Builder',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Section Identifier',
      type: 'string',
      description: 'e.g. Homepage Main Layout',
      initialValue: 'Homepage Main Layout',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'sections',
      title: 'Modular Page Components (Drag to reorder)',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'reference',
          to: [{ type: 'banner' }, { type: 'videoBlock' }, { type: 'dishHighlight' }],
        }),
      ],
    }),
  ],
});
