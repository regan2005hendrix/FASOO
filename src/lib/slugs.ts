import type { FoodItem, Category } from "@/components/home/HomePageClient";

export function slugify(text: string): string {
  if (!text) return "";
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // remove accents (e.g. jalapeño -> jalapeno)
    .replace(/['’]/g, "") // remove apostrophes
    .replace(/[^a-z0-9]+/g, "-") // replace non-alphanumeric with hyphen
    .replace(/^-+|-+$/g, ""); // trim hyphens
}

export function getCategorySlug(categoryName: string): string {
  const clean = slugify(categoryName);
  // Normalize plural/singular (e.g. burgers -> burger)
  if (clean === "burgers") return "burger";
  if (clean === "pizzas") return "pizza";
  if (clean === "desserts") return "dessert";
  return clean;
}

export function getRestaurantSlug(restaurant: FoodItem): string {
  return slugify(restaurant.restaurantName || restaurant.name || restaurant.id);
}

export function getDishSlug(dish: FoodItem): string {
  return slugify(dish.dishTitle || dish.name || dish.id);
}

export function matchCategorySlug(slug: string, categoryList: Category[]): Category | undefined {
  const norm = slugify(slug);
  return categoryList.find((c) => {
    const catSlug = slugify(c.label);
    const singularSlug = getCategorySlug(c.label);
    return catSlug === norm || singularSlug === norm || (norm === "burger" && catSlug === "burgers");
  });
}

export function matchRestaurantSlug(slug: string, restaurantList: FoodItem[]): FoodItem | undefined {
  const norm = slugify(slug);
  return restaurantList.find((r) => {
    const idSlug = slugify(r.id);
    const nameSlug = slugify(r.name);
    const restNameSlug = slugify(r.restaurantName || "");
    return idSlug === norm || nameSlug === norm || restNameSlug === norm;
  });
}

export function matchDishSlug(slug: string, dishList: FoodItem[]): FoodItem | undefined {
  const norm = slugify(slug);
  return dishList.find((d) => {
    const idSlug = slugify(d.id);
    const titleSlug = slugify(d.dishTitle || "");
    const nameSlug = slugify(d.name || "");
    return idSlug === norm || titleSlug === norm || nameSlug === norm || titleSlug.includes(norm) || norm.includes(titleSlug);
  });
}
