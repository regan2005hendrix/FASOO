import { type SchemaTypeDefinition } from 'sanity';
import { bannerType } from './banner';
import { categoryType } from './category';
import { dishHighlightType } from './dishHighlight';
import { homepageLayoutType } from './homepageLayout';

export const schemaTypes: SchemaTypeDefinition[] = [
  homepageLayoutType,
  bannerType,
  categoryType,
  dishHighlightType,
];
