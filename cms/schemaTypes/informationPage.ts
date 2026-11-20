import { defineType, defineField, defineArrayMember } from 'sanity';

const enabled = defineField({name:'enabled', title:'Show this Component', type:'boolean', initialValue:true});
const editorTitle = defineField({name:'title', title:'Component Name (for the editor)', type:'string'});
const urlValidation = (value: string | undefined) => !value || /^(\/(?!\/)|https?:\/\/|mailto:|tel:|#)/.test(value) ? true : 'Use a website path, https://, mailto:, or tel: link.';
const buttonFields = [
  defineField({name:'buttonLabel', title:'Button Text', type:'string'}),
  defineField({name:'buttonLink', title:'Button Destination', type:'string', validation:rule=>rule.custom(urlValidation)}),
];

export const pageRichTextType = defineType({
  name:'pageRichText', title:'Formatted Content', type:'array',
  of:[defineArrayMember({type:'block', styles:[{title:'Paragraph',value:'normal'},{title:'Subheading',value:'h3'}],
    lists:[{title:'Bullets',value:'bullet'},{title:'Numbered List',value:'number'}],
    marks:{decorators:[{title:'Bold',value:'strong'},{title:'Italic',value:'em'},{title:'Underline',value:'underline'}],
      annotations:[{name:'link',title:'Link',type:'object',fields:[{name:'href',title:'Destination',type:'string',validation:rule=>rule.required().custom(urlValidation)}]}]},
  })],
});

export const informationPageType = defineType({
  name:'informationPage', title:'Website Page', type:'document',
  groups:[{name:'heading',title:'Page Heading',default:true},{name:'content',title:'Page Components'},{name:'seo',title:'Search & Sharing'}],
  fields:[
    defineField({name:'pageKey',title:'Website Address',type:'string',readOnly:true,group:'heading',description:'The existing page URL is fixed so saved links keep working.'}),
    defineField({name:'title',title:'Main Page Heading',type:'string',group:'heading',validation:rule=>rule.required()}),
    defineField({name:'badge',title:'Small Badge above Heading',type:'string',group:'heading'}),
    defineField({name:'subtitle',title:'Subtitle / Last Updated Line',type:'text',rows:2,group:'heading'}),
    defineField({name:'showFooterLinks',title:'Show Footer Navigation Links',type:'boolean',group:'heading',initialValue:true}),
    defineField({name:'components',title:'Page Components',type:'array',group:'content',description:'Drag components to reorder. Open one to edit its text, cards, FAQs, or button. Turn off Show this Component to hide it.',of:[
      defineArrayMember({name:'textSection',title:'Text Section',type:'object',fields:[enabled,defineField({name:'title',title:'Section Heading',type:'string'}),defineField({name:'body',title:'Paragraphs, Lists & Links',type:'pageRichText'})],preview:{select:{title:'title'},prepare:({title})=>({title:title||'Text Section',subtitle:'Formatted text, lists and links'})}}),
      defineArrayMember({name:'featureGrid',title:'Highlight Cards',type:'object',fields:[enabled,editorTitle,defineField({name:'cards',title:'Cards',type:'array',of:[defineArrayMember({type:'object',name:'pageFeatureCard',fields:[
        defineField({name:'title',title:'Card Heading',type:'string',validation:rule=>rule.required()}),
        defineField({name:'description',title:'Card Description',type:'text',rows:3}),
        defineField({name:'tone',title:'Card Colour',type:'string',options:{list:[{title:'Green',value:'green'},{title:'Indigo',value:'indigo'},{title:'Purple',value:'purple'},{title:'Amber',value:'amber'}]},initialValue:'indigo'}),
        defineField({name:'icon',title:'Card Icon',type:'string',options:{list:[{title:'Check',value:'check'},{title:'Shield',value:'shield'},{title:'Clock',value:'clock'},{title:'Email',value:'mail'},{title:'Location',value:'pin'}]},initialValue:'check'}),
      ],preview:{select:{title:'title',subtitle:'description'}}})]})],preview:{select:{title:'title'},prepare:({title})=>({title:title||'Highlight Cards',subtitle:'Reorderable cards'})}}),
      defineArrayMember({name:'faqSection',title:'Frequently Asked Questions',type:'object',fields:[enabled,defineField({name:'title',title:'Section Heading',type:'string'}),defineField({name:'items',title:'Questions & Answers',type:'array',of:[defineArrayMember({name:'pageQuestion',type:'object',fields:[defineField({name:'question',title:'Question',type:'string'}),defineField({name:'answer',title:'Answer',type:'pageRichText'})],preview:{select:{title:'question'}}})]})],preview:{select:{title:'title'}}}),
      defineArrayMember({name:'contactSection',title:'Contact Details / Action Button',type:'object',fields:[enabled,editorTitle,defineField({name:'body',title:'Contact Text & Links',type:'pageRichText'}),...buttonFields],preview:{select:{title:'title',subtitle:'buttonLabel'}}}),
      defineArrayMember({name:'partnerApplication',title:'Partner Application Form',type:'object',fields:[enabled,editorTitle,defineField({name:'copy',title:'Form Text & Labels',type:'array',description:'Edit the text shown on the program cards and application form. Field types and submission rules are managed by the application.',of:[defineArrayMember({name:'formCopy',type:'object',fields:[defineField({name:'key',title:'Text Key',type:'string',readOnly:true,hidden:true}),defineField({name:'label',title:'Text Location',type:'string',readOnly:true}),defineField({name:'value',title:'Text on Website',type:'text',rows:2})],preview:{select:{title:'label',subtitle:'value'}}})]})],preview:{select:{title:'title'},prepare:({title})=>({title:title||'Partner Application Form',subtitle:'Program cards, labels and application text'})}}),
    ]}),
    defineField({name:'seoTitle',title:'Search Result Title',type:'string',group:'seo'}),
    defineField({name:'seoDescription',title:'Search Result Description',type:'text',rows:3,group:'seo'}),
  ],
  preview:{select:{title:'title',pageKey:'pageKey'},prepare:({title,pageKey})=>({title,subtitle:`/${pageKey}`})},
});

export const informationChromeType = defineType({
  name:'informationChrome',title:'Page Header & Footer',type:'document',
  fields:[
    defineField({name:'title',title:'Settings Name',type:'string',initialValue:'Information Page Header & Footer'}),
    defineField({name:'brandName',title:'Header Brand Name',type:'string'}),
    defineField({name:'brandTagline',title:'Header Tagline',type:'string'}),
    defineField({name:'homeLabel',title:'Home Button Text',type:'string'}),
    defineField({name:'copyright',title:'Footer Copyright',type:'string',description:'Use {year} for the current year.'}),
    defineField({name:'footerLinks',title:'Footer Links',type:'array',of:[defineArrayMember({name:'informationFooterLink',type:'object',fields:[defineField({name:'label',title:'Link Text',type:'string'}),defineField({name:'href',title:'Destination',type:'string',validation:rule=>rule.custom(urlValidation)})],preview:{select:{title:'label',subtitle:'href'}}})]}),
  ],
});
