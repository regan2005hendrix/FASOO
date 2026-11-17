import { type SchemaTypeDefinition } from 'sanity';
import { homepageLayoutType } from './homepageLayout';
import { bannerType } from './banner';
import { categoryType } from './category';
import { dishHighlightType } from './dishHighlight';
import { foodItemType } from './foodItem';
import { couponType } from './coupon';

export const schemaTypes: SchemaTypeDefinition[] = [
  homepageLayoutType,
  bannerType,
  categoryType,
  couponType,
  foodItemType,
  dishHighlightType,
];
