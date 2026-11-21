import type { SanityBannerSlide } from '@/app/api/banners/route';
import type { SanityCategoryItem } from '@/app/api/categories/route';
import type { SanityDishItem } from '@/app/api/dishes/route';
import type { HomeSectionConfig } from '@/app/api/layout/route';
import type { FoodItem } from '@/components/home/HomePageClient';
import type { HomepageVideo } from '@/lib/homepageVideo';
import type { SanityCoupon } from '@/app/api/coupons/route';
import type { FoodPriceOverride } from '@/app/api/prices/route';

/** Only public catalog content may cross this server/client boundary. */
export interface HomepageContent {
  banners?: SanityBannerSlide[];
  categories?: SanityCategoryItem[];
  restaurants?: FoodItem[];
  sections?: HomeSectionConfig[];
  dishes?: SanityDishItem[];
  video?: HomepageVideo | null;
  coupons?: SanityCoupon[];
  prices?: Record<string, FoodPriceOverride>;
}
