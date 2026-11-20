import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './schemaTypes';

export default defineConfig({
  name: 'fasoo_studio',
  title: 'FASOO Culinary CMS',
  projectId: 'u8dyl1k7',
  dataset: 'production',
  schema: {
    types: schemaTypes,
  },
  plugins: [structureTool({structure: S => S.list().title('FASOO Content').items([
    S.listItem().title('Website Pages — Policies, Support & Partners').child(
      S.list().title('Website Pages').items([
        ...[
          ['privacy','Privacy Policy & Data Protection'],['terms','Terms of Service'],
          ['refunds','Refund & Cancellation Policy'],['hygiene','Food Hygiene Charter'],
          ['security','Security & Hygiene Policy'],['support','Live Order Assistance / Customer Support'],
          ['partner','Kitchen & Delivery Partner Program'],
        ].map(([key,title]) => S.listItem().title(title).child(S.document().schemaType('informationPage').documentId(`site-page-${key}`).title(title))),
        S.divider(),
        S.listItem().title('Shared Page Header & Footer').child(S.document().schemaType('informationChrome').documentId('information-page-chrome')),
      ])
    ),
    S.divider(),
    ...S.documentTypeListItems().filter(item=>!['informationPage','informationChrome'].includes(item.getId()||'')),
  ])})],
});
