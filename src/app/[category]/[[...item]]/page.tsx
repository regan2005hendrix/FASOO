import HomePage from "@/app/page";
import { notFound } from "next/navigation";
import { Metadata } from "next";
import { client as sanityClient } from "@/sanity/lib/client";
import { slugify } from "@/lib/slugs";

// Known categories & cuisines (plus navigation root segments 'menu' / 'kitchen')
const VALID_CATEGORIES = new Set([
  "burger", "burgers",
  "pizza", "pizzas",
  "indian",
  "healthy",
  "dessert", "desserts",
  "pasta",
  "biryani",
  "cold-drinks", "drinks",
  "asian", "noodles",
  "rolls", "wraps",
  "menu", "kitchen",
]);

// Known restaurant slugs (short keys, display slugs, and canonical restaurant names)
const VALID_RESTAURANTS = new Set([
  "nori-noodles", "nori-and-noodles",
  "si-nonnas", "si-nonna", "si-nonnas-trattoria",
  "curry-leaf", "curry-leaf-co",
  "smash-patty", "the-smash-house", "smash-house",
  "green-bowl", "green-theory-salads", "green-theory",
  "sweet-treat", "sweet-truth", "sweet-truth-patisserie", "sweet-tooth",
  "dolce-crumb", "dolce-crumb-bakery", "dolce-and-crumb", "dolce-and-crumb-bakery", "dolce-cheesecake",
  "pasta-bar", "pastificio-co", "pastificio-and-co",
  "biryani-kilo", "biryani-by-kilo", "dum-safar", "behrouz-biryani", "royal-biryani-house",
  "sip-chill", "sip-chill-beverages", "cold-bar-beverages", "the-chilled-drink-bar",
]);

// Static dish slugs matching restaurantMenus, heroPromoDish, and curated fallback items
const VALID_DISHES = new Set([
  "hero-pasta-pomodoro",
  "chefs-spaghetti-pomodoro",
  "handcrafted-spaghetti-pomodoro-fresh-basil",
  "si-nonnas-1", "neapolitan-wood-fired-margherita-pizza",
  "si-nonnas-2", "garlic-herb-sourdough-focaccia",
  "si-nonnas-3", "spicy-pepperoni-jalapeno-sourdough",
  "nori-noodles-1", "signature-wok-tossed-asian-noodles",
  "nori-noodles-2", "steamed-edamame-truffle-dim-sum", "steamed-edamame-truffle-dim-sum-6-pcs",
  "nori-noodles-3", "spicy-teriyaki-glazed-chicken-noodles",
  "smash-house-1", "saucy-fries", "peri-peri-loaded-saucy-fries",
  "smash-house-2", "double-truffle-smash-cheeseburger",
  "smash-house-3", "crispy-paneer-jalapeno-burger",
  "curry-leaf-1", "royal-makhani-paneer-butter-naan", "royal-makhani-paneer-butter-garlic-naan",
  "curry-leaf-2", "dal-makhani-charcoal-slow-cooked",
  "curry-leaf-3", "dum-gosht-biryani-with-mirchi-salan",
  "green-bowl-1", "mediterranean-quinoa-crunch-salad-bowl",
  "green-bowl-2", "avocado-roasted-chickpea-power-bowl",
  "dolce-crumb-1", "artisanal-strawberry-glazed-cheesecake",
  "dolce-crumb-2", "warm-belgian-dark-chocolate-lava-cake",
  "pasta-bar-1", "handcrafted-spaghetti-pomodoro-basil",
  "pasta-bar-2", "creamy-truffle-fettuccine-alfredo",
  "pasta-bar-3", "fiery-penne-allarrabbiata",
  "behrouz-biryani-1", "shahi-dum-gosht-biryani",
  "behrouz-biryani-2", "royal-paneer-subz-dum-biryani",
  "cold-bar-thumbs-up", "thums-up-coke", "thums-up-coke-chilled",
  "cold-bar-1", "fresh-alphonso-mango-smoothie",
  "cold-bar-2", "zesty-mint-lime-mojito-cooler",
  "cold-bar-3", "roasted-hazelnut-iced-cold-brew",
]);

interface DynamicSlugPageProps {
  params: Promise<{
    category: string;
    item?: string[];
  }>;
}

interface ResolvedRouteParams {
  valid: boolean;
  finalCategory: string;
  finalBrand?: string;
  finalDish?: string;
}

async function isKnownRestaurantSlug(brandSlug: string): Promise<boolean> {
  const norm = slugify(brandSlug);
  if (VALID_RESTAURANTS.has(norm)) return true;
  try {
    const docs = await sanityClient.fetch<Array<{ _id?: string; name?: string; slug?: { current?: string } }>>(
      `*[_type == "restaurant" && (isActive == true || !defined(isActive))]{ _id, name, slug }`
    );
    return Array.isArray(docs) && docs.some((d) =>
      slugify(d.slug?.current || "") === norm ||
      slugify(d.name || "") === norm ||
      slugify(d._id || "") === norm
    );
  } catch {
    return false;
  }
}

async function isKnownDishSlug(dishSlug: string): Promise<boolean> {
  const norm = slugify(dishSlug);
  if (VALID_DISHES.has(norm)) return true;
  try {
    const docs = await sanityClient.fetch<Array<{ _id?: string; name?: string; dishTitle?: string; dishId?: string }>>(
      `*[_type in ["foodItem", "dishHighlight"] && (isAvailable == true || !defined(isAvailable))]{ _id, name, dishTitle, dishId }`
    );
    return Array.isArray(docs) && docs.some((d) =>
      slugify(d._id || "") === norm ||
      slugify(d.dishId || "") === norm ||
      slugify(d.dishTitle || "") === norm ||
      slugify(d.name || "") === norm
    );
  } catch {
    return false;
  }
}

async function resolveAndValidateSlugParams(
  category: string,
  item?: string[]
): Promise<ResolvedRouteParams> {
  const cleanCat = category ? slugify(category) : "";
  const extraCount = item?.length ?? 0;

  if (VALID_RESTAURANTS.has(cleanCat)) {
    if (extraCount > 1) return { valid: false, finalCategory: "" };
    const dish = item?.[0];
    if (dish && !(await isKnownDishSlug(dish))) {
      return { valid: false, finalCategory: "" };
    }
    return { valid: true, finalCategory: "", finalBrand: cleanCat, finalDish: dish };
  }

  if (VALID_CATEGORIES.has(cleanCat)) {
    if (extraCount > 2) return { valid: false, finalCategory: "" };
    const brand = item?.[0];
    const dish = item?.[1];

    if (brand && !(await isKnownRestaurantSlug(brand))) {
      return { valid: false, finalCategory: cleanCat };
    }
    if (dish && !(await isKnownDishSlug(dish))) {
      return { valid: false, finalCategory: cleanCat };
    }
    return { valid: true, finalCategory: cleanCat, finalBrand: brand, finalDish: dish };
  }

  return { valid: false, finalCategory: "" };
}

export async function generateMetadata({ params }: DynamicSlugPageProps): Promise<Metadata> {
  const { category, item } = await params;
  const resolved = await resolveAndValidateSlugParams(category, item);

  if (!resolved.valid) {
    return {
      title: {
        absolute: "Page Not Found (404) | FASOO",
      },
      description: "The page you are looking for does not exist on FASOO.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const formatText = (str: string) =>
    str
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

  if (resolved.finalDish && resolved.finalBrand) {
    const dishName = formatText(resolved.finalDish);
    const brandName = formatText(resolved.finalBrand);
    return {
      title: `Order ${dishName} from ${brandName} | FASOO Gourmet Kitchens`,
      description: `Delicious ${dishName} freshly prepared by ${brandName}. Express delivery in under 35 minutes on FASOO.`,
    };
  }

  if (resolved.finalBrand) {
    const brandName = formatText(resolved.finalBrand);
    return {
      title: `${brandName} Menu & Online Ordering | FASOO`,
      description: `Explore the chef-curated menu from ${brandName}. Guaranteed hot doorstep delivery.`,
    };
  }

  const categoryName = formatText(category);
  return {
    title: `Best ${categoryName} in Mumbai | Order Online on FASOO`,
    description: `Discover top gourmet ${categoryName} cloud kitchens in Bandra West, Mumbai with instant delivery.`,
  };
}

export default async function DynamicSlugPage({ params }: DynamicSlugPageProps) {
  const { category, item } = await params;
  const resolved = await resolveAndValidateSlugParams(category, item);

  if (!resolved.valid) {
    notFound();
  }

  return (
    <HomePage
      initialCategory={resolved.finalCategory}
      initialRestaurant={resolved.finalBrand}
      initialDish={resolved.finalDish}
    />
  );
}
