import { type SchemaTypeDefinition } from 'sanity';
import { bannerType } from './banner';
import { categoryType } from './category';
import { videoBlockType } from './videoBlock';
import { dishHighlightType } from './dishHighlight';
import { pageSectionType } from './pageSection';

export const schemaTypes: SchemaTypeDefinition[] = [
  bannerType,
  categoryType,
  dishHighlightType,
  videoBlockType,
  pageSectionType,
];
