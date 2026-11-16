import { createClient } from "next-sanity";
import fs from "fs";
import path from "path";

const client = createClient({
  projectId: "u8dyl1k7",
  dataset: "production",
  apiVersion: "2024-01-01",
  token: "sk8kzhDKRqcQRFY9sb7qScko81hwmKHTCkNC9gLLA3mT5Q73nAGyPa0OJoDd9JyehGHbuZjBmTJY8CLXx",
  useCdn: false,
});

const CATEGORIES_DATA = [
  {
    name: "Pizza",
    slug: "pizza",
    placeCount: "42 Places",
    imageFile: "public/assets/food-pizza-clean.png",
    displayOrder: 1,
  },
  {
    name: "Indian",
    slug: "indian",
    placeCount: "89 Places",
    imageFile: "public/assets/food-indian-clean.png",
    displayOrder: 2,
  },
  {
    name: "Burgers",
    slug: "burgers",
    placeCount: "34 Places",
    imageFile: "public/assets/food-burger-clean.png",
    displayOrder: 3,
  },
  {
    name: "Healthy",
    slug: "healthy",
    placeCount: "28 Places",
    imageFile: "public/assets/food-healthy-clean.png",
    displayOrder: 4,
  },
  {
    name: "Dessert",
    slug: "dessert",
    placeCount: "50 Places",
    imageFile: "public/assets/food-dessert-clean.png",
    displayOrder: 5,
  },
  {
    name: "Pasta",
    slug: "pasta",
    placeCount: "36 Places",
    imageFile: "public/assets/hero-dish-clean.png",
    displayOrder: 6,
  },
  {
    name: "Biryani",
    slug: "biryani",
    placeCount: "52 Places",
    imageFile: "public/assets/food-biryani-clean.png",
    displayOrder: 7,
  },
  {
    name: "Cold Drinks",
    slug: "cold-drinks",
    placeCount: "44 Places",
    imageFile: "public/assets/food-colddrinks-clean.png",
    displayOrder: 8,
  },
];

const DISHES_DATA = [
  {
    dishTitle: "Neapolitan Wood-Fired Margherita Pizza",
    restaurantName: "Si Nonna's",
    price: 380,
    originalPrice: 480,
    isVeg: true,
    badgeText: "BESTSELLER",
    description: "48-hour fermented sourdough crust baked in a 450°C stone oven, topped with San Marzano tomato coulis, fresh fior di latte, and basil leaves.",
    imageFile: "public/assets/food-pizza-clean.png",
  },
  {
    dishTitle: "Royal Makhani Paneer & Butter Kulcha",
    restaurantName: "Curry Leaf & Co.",
    price: 320,
    originalPrice: 390,
    isVeg: true,
    badgeText: "CHEF SPECIAL",
    description: "Silky slow-simmered vine-ripened tomato gravy infused with green cardamom, kasuri methi, churned white butter, and tender cottage cheese cubes.",
    imageFile: "public/assets/food-indian-clean.png",
  },
  {
    dishTitle: "Double Truffle Smash Cheeseburger",
    restaurantName: "The Smash House",
    price: 290,
    originalPrice: 350,
    isVeg: false,
    badgeText: "POPULAR",
    description: "Twin smashed patties with molten cheddar, caramelized onions, and black truffle aioli on a toasted brioche bun.",
    imageFile: "public/assets/food-burger-clean.png",
  },
  {
    dishTitle: "Signature Wok Tossed Asian Noodles",
    restaurantName: "Nori & Noodles",
    price: 260,
    originalPrice: 320,
    isVeg: true,
    badgeText: "POPULAR",
    description: "Hand-pulled artisanal ramen tossed in savory umami sesame glaze, charred scallions, crisp bell peppers, and roasted nori flakes.",
    imageFile: "public/assets/dish-nori-clean.png",
  },
  {
    dishTitle: "Mediterranean Quinoa & Avocado Power Bowl",
    restaurantName: "Green Bowl",
    price: 310,
    originalPrice: 380,
    isVeg: true,
    badgeText: "HEALTHY CHOICE",
    description: "Tri-color Peruvian quinoa, Hass avocado, heirloom cherry tomatoes, kalamata olives, and lemon tahini vinaigrette.",
    imageFile: "public/assets/food-healthy-clean.png",
  },
  {
    dishTitle: "Classic New York Blueberry Cheesecake",
    restaurantName: "Sweet Tooth",
    price: 220,
    originalPrice: 260,
    isVeg: true,
    badgeText: "SWEET OBSESSION",
    description: "Dense and velvety Philadelphia cream cheese filling on a buttery Graham cracker crust, crowned with wild blueberry compote.",
    imageFile: "public/assets/food-dessert-clean.png",
  },
  {
    dishTitle: "Awadhi Dum Gosht Biryani",
    restaurantName: "Dum Safar",
    price: 420,
    originalPrice: 520,
    isVeg: false,
    badgeText: "SIGNATURE",
    description: "Fragrant long-grain aged basmati rice layered with slow-cooked marinated lamb and Awadhi spices, sealed with dough in a traditional earthen handi.",
    imageFile: "public/assets/food-biryani-clean.png",
  },
  {
    dishTitle: "Fresh Mint & Lime Mojito",
    restaurantName: "Sip & Chill",
    price: 120,
    originalPrice: 150,
    isVeg: true,
    badgeText: "REFRESHING",
    description: "Crushed spearmint, zesty Mexican lime juice, raw organic cane syrup, topped with effervescent sparkling soda.",
    imageFile: "public/assets/food-colddrinks-clean.png",
  },
];

const DEFAULT_BANNER_DATA = {
  title: "Artisanal Pasta Pomodoro",
  subtitle: "Slow-simmered San Marzano tomatoes, fresh basil, and hand-rolled pasta",
  badgeText: "CHEF'S SPECIAL",
  ratingText: "4.9 Rated Chef's Special Dish",
  ctaText: "Order Now",
  ctaLink: "/?category=Pasta",
  theme: "navy",
  imageFile: "public/assets/hero-dish-clean.png",
  imageBlendMode: "feather",
  textPosition: "center-left",
  btnStyle: "pill",
  btnSize: "md",
  btnColor: "lime",
  displayOrder: 2,
};

async function uploadImage(filePath) {
  const absPath = path.resolve(process.cwd(), filePath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`File not found: ${absPath}`);
  }
  const stream = fs.createReadStream(absPath);
  const asset = await client.assets.upload("image", stream, {
    filename: path.basename(filePath),
  });
  return asset;
}

async function migrate() {
  console.log("=== Starting FASOO Legacy Data Migration to Sanity ===");

  // 1. Migrate Categories
  console.log("\n1. Migrating Categories...");
  for (const cat of CATEGORIES_DATA) {
    const existing = await client.fetch(
      `*[_type == "category" && slug.current == $slug][0]`,
      { slug: cat.slug }
    );
    if (existing) {
      console.log(`- Category "${cat.name}" already exists, skipping.`);
      continue;
    }

    console.log(`- Uploading image for category "${cat.name}"...`);
    const asset = await uploadImage(cat.imageFile);
    const doc = {
      _type: "category",
      name: cat.name,
      slug: { _type: "slug", current: cat.slug },
      placeCount: cat.placeCount,
      image: {
        _type: "image",
        asset: { _type: "reference", _ref: asset._id },
      },
      displayOrder: cat.displayOrder,
      isActive: true,
    };
    const created = await client.create(doc);
    console.log(`  ✓ Created category "${cat.name}" (_id: ${created._id})`);
  }

  // 2. Migrate Classic Banner Slide (Artisanal Pasta Pomodoro)
  console.log("\n2. Migrating Default Hero Banner Slide...");
  const existingBanner = await client.fetch(
    `*[_type == "banner" && title == $title][0]`,
    { title: DEFAULT_BANNER_DATA.title }
  );
  if (existingBanner) {
    console.log(`- Banner "${DEFAULT_BANNER_DATA.title}" already exists, skipping.`);
  } else {
    console.log(`- Uploading image for banner "${DEFAULT_BANNER_DATA.title}"...`);
    const bannerAsset = await uploadImage(DEFAULT_BANNER_DATA.imageFile);
    const bannerDoc = {
      _type: "banner",
      title: DEFAULT_BANNER_DATA.title,
      subtitle: DEFAULT_BANNER_DATA.subtitle,
      badgeText: DEFAULT_BANNER_DATA.badgeText,
      ratingText: DEFAULT_BANNER_DATA.ratingText,
      ctaText: DEFAULT_BANNER_DATA.ctaText,
      ctaLink: DEFAULT_BANNER_DATA.ctaLink,
      theme: DEFAULT_BANNER_DATA.theme,
      image: {
        _type: "image",
        asset: { _type: "reference", _ref: bannerAsset._id },
      },
      imageBlendMode: DEFAULT_BANNER_DATA.imageBlendMode,
      textPosition: DEFAULT_BANNER_DATA.textPosition,
      btnStyle: DEFAULT_BANNER_DATA.btnStyle,
      btnSize: DEFAULT_BANNER_DATA.btnSize,
      btnColor: DEFAULT_BANNER_DATA.btnColor,
      displayOrder: DEFAULT_BANNER_DATA.displayOrder,
      isActive: true,
    };
    const createdBanner = await client.create(bannerDoc);
    console.log(`  ✓ Created banner slide "${DEFAULT_BANNER_DATA.title}" (_id: ${createdBanner._id})`);
  }

  // 3. Migrate Curated Gourmet Dishes
  console.log("\n3. Migrating Curated Gourmet Dishes...");
  for (const dish of DISHES_DATA) {
    const existing = await client.fetch(
      `*[_type == "dishHighlight" && dishTitle == $dishTitle][0]`,
      { dishTitle: dish.dishTitle }
    );
    if (existing) {
      console.log(`- Dish "${dish.dishTitle}" already exists, skipping.`);
      continue;
    }

    console.log(`- Uploading image for dish "${dish.dishTitle}"...`);
    const asset = await uploadImage(dish.imageFile);
    const doc = {
      _type: "dishHighlight",
      dishTitle: dish.dishTitle,
      restaurantName: dish.restaurantName,
      price: dish.price,
      originalPrice: dish.originalPrice,
      isVeg: dish.isVeg,
      badgeText: dish.badgeText,
      description: dish.description,
      image: {
        _type: "image",
        asset: { _type: "reference", _ref: asset._id },
      },
      isAvailable: true,
    };
    const created = await client.create(doc);
    console.log(`  ✓ Created dish "${dish.dishTitle}" (_id: ${created._id})`);
  }

  console.log("\n=== Migration Completed Successfully! ===");
}

migrate().catch(console.error);
