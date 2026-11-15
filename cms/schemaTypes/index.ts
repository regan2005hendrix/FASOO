import { type SchemaTypeDefinition } from 'sanity';
import { bannerType } from './banner';
import { videoBlockType } from './videoBlock';
import { dishHighlightType } from './dishHighlight';
import { pageSectionType } from './pageSection';

export const schemaTypes: SchemaTypeDefinition[] = [
  bannerType,
  videoBlockType,
  dishHighlightType,
  pageSectionType,
];
