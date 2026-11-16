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
  plugins: [structureTool()],
});
