import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { apiVersion, dataset, projectId } from '../src/sanity/env';
import { schemaTypes } from './schemaTypes';

export default defineConfig({
  basePath: '/studio',
  name: 'fasoo_studio',
  title: 'FASOO Culinary CMS',
  projectId,
  dataset,
  schema: {
    types: schemaTypes,
  },
  plugins: [structureTool()],
});
