import { type SchemaTypeDefinition } from 'sanity';
import { bannerType } from './banner';
import { categoryType } from './category';
import { dishHighlightType } from './dishHighlight';

export const schemaTypes: SchemaTypeDefinition[] = [
  bannerType,
  categoryType,
  dishHighlightType,
];
