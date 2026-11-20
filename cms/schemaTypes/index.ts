import { type SchemaTypeDefinition } from 'sanity';
import { homepageLayoutType } from './homepageLayout';
import { bannerType } from './banner';
import { videoBannerType } from './videoBanner';
import { categoryType } from './category';
import { dishHighlightType } from './dishHighlight';
import { foodItemType } from './foodItem';
import { restaurantType } from './restaurant';
import { couponType } from './coupon';
import { informationPageType, informationChromeType, pageRichTextType } from './informationPage';

export const schemaTypes: SchemaTypeDefinition[] = [
  informationPageType,
  informationChromeType,
  pageRichTextType,
  homepageLayoutType,
  bannerType,
  videoBannerType,
  categoryType,
  restaurantType,
  couponType,
  foodItemType,
  dishHighlightType,
];
