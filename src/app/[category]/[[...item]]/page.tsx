import HomePage from "@/app/page";
import { notFound } from "next/navigation";
import { Metadata } from "next";

// Known categories & cuisines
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
]);

// Known restaurant slugs
const VALID_RESTAURANTS = new Set([
  "nori-noodles", "nori-and-noodles",
  "si-nonnas", "si-nonna",
  "curry-leaf", "curry-leaf-co",
  "smash-patty", "the-smash-house", "smash-house",
  "green-bowl", "green-theory-salads", "green-theory",
  "sweet-treat", "sweet-truth", "sweet-truth-patisserie", "sweet-tooth",
  "biryani-kilo", "biryani-by-kilo", "dum-safar",
  "sip-chill", "sip-chill-beverages",
]);

interface DynamicSlugPageProps {
  params: Promise<{
    category: string;
    item?: string[];
  }>;
}

export async function generateMetadata({ params }: DynamicSlugPageProps): Promise<Metadata> {
  const { category, item } = await params;
  const cleanCat = category ? category.toLowerCase().trim() : "";

  // If the first segment is not a category, brand, or dish, return 404 metadata
  if (!VALID_CATEGORIES.has(cleanCat) && !VALID_RESTAURANTS.has(cleanCat)) {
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

  const brandSlug = item?.[0];
  const dishSlug = item?.[1];

  const formatText = (str: string) =>
    str
      .split("-")
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");

  if (dishSlug && brandSlug) {
    const dishName = formatText(dishSlug);
    const brandName = formatText(brandSlug);
    return {
      title: `Order ${dishName} from ${brandName} | FASOO Gourmet Kitchens`,
      description: `Delicious ${dishName} freshly prepared by ${brandName}. Express delivery in under 35 minutes on FASOO.`,
    };
  }

  if (brandSlug) {
    const brandName = formatText(brandSlug);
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
  const cleanCat = category ? category.toLowerCase().trim() : "";

  // If the first segment is not a category, brand, or dish, return 404
  if (!VALID_CATEGORIES.has(cleanCat) && !VALID_RESTAURANTS.has(cleanCat)) {
    notFound();
  }

  let finalCategory = cleanCat;
  let finalBrand = item?.[0];
  let finalDish = item?.[1];

  if (VALID_RESTAURANTS.has(cleanCat)) {
    // Brand was given as the first segment: e.g. /the-smash-house/double-truffle-smash-cheeseburger
    finalBrand = cleanCat;
    finalCategory = "";
    finalDish = item?.[0];
  }

  return (
    <HomePage
      initialCategory={finalCategory}
      initialRestaurant={finalBrand}
      initialDish={finalDish}
    />
  );
}
